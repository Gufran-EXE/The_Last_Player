import { audioManager } from '@/audio/AudioManager'
import { CLUES, ITEM_NAMES, KIND_LABEL } from '@/data/clues'
import { PUZZLES, type PuzzleId } from '@/data/puzzles'
import { GHOST_FLAGS, ZONES } from '@/data/zones'
import { commandEntity, reportNoise } from '@/game/entity/entityRuntime'
import { player } from '@/game/player/playerState'
import type { Effect, InteractableDef } from '@/game/world/types'
import { useChatStore } from '@/store/chatStore'
import { useGameStore } from '@/store/gameStore'
import { useInventoryStore } from '@/store/inventoryStore'
import { useJournalStore } from '@/store/journalStore'
import { usePlayStore } from '@/store/playStore'
import { useSanityStore } from '@/store/sanityStore'
import type { ZoneId } from '@/types/game'
import { reportError } from '@/utils/errors'
import { FLASHLIGHT } from './constants'
import { enterHide } from './hiding'
import { saveCheckpoint } from './checkpoint'

/**
 * The single place where data-defined effects change the game (game-rules.md section 2).
 * Interactables, chat choices, puzzles and triggers all go through here.
 */

export interface EffectContext {
  source?: InteractableDef
}

export function applyEffects(effects: readonly Effect[], ctx: EffectContext = {}): void {
  for (const effect of effects) {
    try {
      applyOne(effect, ctx)
    } catch (error) {
      reportError(`applyEffects:${effect.t}`, error)
    }
  }
}

function isPuzzleId(id: string): id is PuzzleId {
  return id in PUZZLES
}

/** Add a clue to the journal. `open` shows it in the reader straight away. */
export function collectClue(id: string, open: boolean): void {
  const clue = CLUES[id]
  if (!clue) throw new Error(`Unknown clue ${id}`)
  const journal = useJournalStore.getState()
  const play = usePlayStore.getState()
  const isNew = !journal.hasClue(id)
  journal.collectClue(id)
  journal.markRead(id)
  useGameStore.getState().setFlag(`clue_${id}`, true)
  if (isNew) {
    play.notify(`${KIND_LABEL[clue.kind]} ADDED: ${clue.title.toUpperCase()}`)
    audioManager.play('ui.window')
  }
  if (open) play.openOverlay({ type: 'read', clueId: id })
}

function applyOne(e: Effect, ctx: EffectContext): void {
  const game = useGameStore.getState()
  const play = usePlayStore.getState()
  switch (e.t) {
    case 'clue':
      collectClue(e.id, true)
      return
    case 'item':
      useInventoryStore.getState().addItem(e.id)
      play.notify(`ITEM: ${ITEM_NAMES[e.id] ?? e.id.toUpperCase()}`)
      audioManager.play('ui.click')
      return
    case 'battery':
      player.battery = Math.min(FLASHLIGHT.max, player.battery + FLASHLIGHT.batteryRestore)
      play.notify('BATTERY +40')
      audioManager.play('ui.click')
      return
    case 'flag':
      game.setFlag(e.key, e.value ?? true)
      afterFlag(e.key)
      return
    case 'puzzle':
      if (!isPuzzleId(e.id)) throw new Error(`Unknown puzzle ${e.id}`)
      if (game.solvedPuzzles.includes(e.id)) {
        play.notify('NOTHING MORE TO DO HERE.')
        return
      }
      play.openOverlay({ type: 'puzzle', id: e.id })
      return
    case 'chat':
      if (game.flags[`chat_${e.id}`]) return
      useChatStore.getState().enqueue(e.id)
      return
    case 'sanity':
      useSanityStore.getState().adjust(e.amount)
      return
    case 'zone':
      changeZone(e.zone)
      return
    case 'sound':
      audioManager.play(e.id, e.volume !== undefined ? { volume: e.volume } : {})
      return
    case 'axis':
      game.adjustAxis(e.axis, e.delta)
      return
    case 'entity':
      commandEntity(e.command)
      return
    case 'notice':
      play.notify(e.text)
      return
    case 'checkpoint':
      saveCheckpoint()
      return
    case 'hide':
      if (ctx.source) enterHide(ctx.source)
      return
    case 'console':
      play.openOverlay({ type: 'console' })
      return
    case 'noise':
      reportNoise(player.x, player.z, e.radius)
      return
  }
}

/** Story rules that follow from flags. */
function afterFlag(key: string): void {
  const game = useGameStore.getState()
  if (GHOST_FLAGS.includes(key) && GHOST_FLAGS.every((flag) => game.flags[flag]) && !game.flags['all_ghosts_free']) {
    game.setFlag('all_ghosts_free', true)
    game.adjustAxis('empathy', 1)
    applyEffects([{ t: 'chat', id: 'a3_freed' }])
  }
}

/** Move to another zone (an act change). Saves a checkpoint at the new zone's start. */
export function changeZone(zone: ZoneId): void {
  const def = ZONES[zone]
  const game = useGameStore.getState()
  game.setFlag(`act${def.act}`, true)
  game.setAct(def.act)
  game.setZone(zone)
  game.setFlag('checkpointYaw', def.spawn.yaw)
  game.setCheckpoint({ id: `zone_${zone}`, zone, position: [def.spawn.pos[0], 0, def.spawn.pos[1]] })
  usePlayStore.getState().closeOverlay()
}
