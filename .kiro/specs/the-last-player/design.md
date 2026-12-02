# Design Document: THE LAST PLAYER

## Overview

THE LAST PLAYER is a static, frontend-only React and R3F application. A thin DOM shell owns the 2D screens (launcher, menu, lobby, journal, pause, endings). One lazily loaded `<Canvas>` owns the 3D game. The two layers communicate only through Zustand stores and a typed event bus. All story, puzzle, chat and encounter content is typed data. All logic that decides outcomes (entity transitions, perception, director rules, puzzle validation, ending resolution, save migration) is pure TypeScript with no React or Three imports, so it can be tested directly.

This document assumes the steering files. It does not repeat their numeric values. It names where they live.

### Design principles

1. **Data over code.** New content never requires engine changes.
2. **Pure core, thin shell.** Decisions are pure functions. Components only render and forward input.
3. **Events, not imports, between systems.** Entity, audio, chat, journal and director talk through the bus.
4. **No per-frame React.** Per-frame data lives in refs and module state. Stores update at about 4 Hz and on meaningful change.
5. **Core first, enhancements gated.** Every enhancement sits behind a quality flag and has a no-op fallback.
6. **Fiction frame.** Every system message is drawn by the game, never by the browser or OS (safety.md).

---

## Architecture

```mermaid
graph TD
  subgraph DOM Shell
    Launcher --> Menu --> Lobby --> GameScreen
    GameScreen --> HUD
    GameScreen --> Journal
    GameScreen --> Pause
    GameScreen --> PuzzleUI
    GameScreen --> ChatPanel
    Endings
  end

  subgraph 3D Layer lazy
    Canvas --> ZoneScene
    ZoneScene --> PlayerController
    ZoneScene --> Interactables
    ZoneScene --> HidingSpots
    ZoneScene --> EntityActor
    ZoneScene --> GhostAvatars
    Canvas --> PostFX
  end

  subgraph Pure Core
    EntityFSM[entity/stateMachine]
    Perception[entity/perception]
    DirectorLogic[director/rules]
    PuzzleValidators
    EndingResolver
    Effects[applyEffects]
    Corrupt[lib/corrupt]
    SaveMigrate[lib/save]
  end

  subgraph State
    GameStore
    InventoryStore
    JournalStore
    SanityStore
    SettingsStore
    ChatStore
    EntityStore
  end

  Bus[(Event Bus)]
  Audio[AudioManager Howler]
  Data[(data/ typed content)]

  GameScreen --> Canvas
  PlayerController --> Bus
  Interactables --> Effects --> State
  EntityActor --> EntityFSM
  EntityActor --> Perception
  DirectorLogic --> Bus
  Bus --> Audio
  Bus --> ChatStore
  Bus --> JournalStore
  State <--> LocalStorage[(localStorage)]
  Data --> Effects
  Data --> DirectorLogic
  Data --> PuzzleValidators
```

### Layers and dependency rules

| Layer | May import | Must not import |
|---|---|---|
| `data/` | types only | React, Three, stores |
| `lib/` and pure logic files | `data/`, types | React, Three |
| `state/` | `lib/`, `data/`, bus | `ui/`, `game/` components |
| `audio/` | `state/`, bus | `ui/`, Three |
| `game/` (3D) | `state/`, `lib/`, `data/`, bus, Three, R3F | `ui/` |
| `ui/` (DOM) | `state/`, `lib/`, `data/`, bus | Three (except the lazy Canvas wrapper) |

### Screen state machine

```mermaid
stateDiagram-v2
  [*] --> ContentWarning
  ContentWarning --> Boot: accept
  Boot --> Menu: done or skip
  Menu --> Lobby: connect or continue
  Lobby --> Game: join
  Game --> Pause: Esc
  Pause --> Game: resume
  Pause --> Menu: return to title
  Game --> Ending: D_FINAL_COMMAND resolved
  Ending --> Menu: return to title
  Ending --> Lobby: new session
```

Implemented as a single `screen` field in `useGameStore` and an `AnimatePresence` router in `app/App.tsx`. Pointer lock is entered only inside `Game` and released on every other screen.

---

## Module map (19 systems to folders)

| # | System | Primary location | Core / Enhance |
|---|---|---|---|
| 1 | Launcher and boot | `ui/launcher/` | Core |
| 2 | Main menu | `ui/menu/` | Core |
| 3 | Multiplayer lobby | `ui/lobby/`, `data/lobby.ts` | Core |
| 4 | PLAYER_13 appearance | `data/appearances.ts`, `ui/appearance/` | Core |
| 5 | Simulated chat | `game/chat/`, `ui/ChatPanel/`, `data/chat/` | Core |
| 6 | Player controller | `game/player/` | Core |
| 7 | 3D environment | `game/world/`, `fx/` | Core + Enhance |
| 8 | Exploration and interaction | `game/interaction/`, `game/hiding/` | Core |
| 9 | Journal | `ui/journal/`, `state/journal` | Core |
| 10 | Puzzle system | `game/puzzles/`, `data/puzzles.ts` | Core |
| 11 | Enemy intelligence | `game/entity/` (pure) | Core |
| 12 | Entity manifestation | `game/entity/Player13Actor.tsx`, `game/ghosts/` | Core + Enhance |
| 13 | Horror director | `game/director/` | Core |
| 14 | Audio | `audio/` | Core + Enhance |
| 15 | Story progression | `game/story/`, `data/acts.ts` | Core |
| 16 | Final encounter | `game/finale/` | Core |
| 17 | Endings | `game/endings/`, `ui/endings/` | Core |
| 18 | Save and settings | `state/`, `lib/save.ts`, `ui/settings/` | Core |
| 19 | Testing and optimization | `src/**/*.test.ts`, `tests/`, `docs/` | Core |

### System dependency graph

```mermaid
graph LR
  S18[18 Save/Settings] --> S1[1 Boot]
  S14[14 Audio] --> S1
  S1 --> S2[2 Menu]
  S2 --> S3[3 Lobby]
  S5[5 Chat] --> S3
  S4[4 P13 Appearance] --> S3
  S6[6 Controller] --> S7[7 3D Env]
  S7 --> S8[8 Interaction]
  S8 --> S9[9 Journal]
  S8 --> S10[10 Puzzles]
  S9 --> S10
  S7 --> S11[11 Enemy AI]
  S8 --> S11
  S11 --> S12[12 Manifestation]
  S11 --> S13[13 Director]
  S13 --> S12
  S15[15 Story] --> S13
  S10 --> S15
  S12 --> S16[16 Finale]
  S15 --> S16
  S16 --> S17[17 Endings]
  S17 --> S19[19 Test/Optimize]
```

Build order falls out of this graph: foundation, save, audio, boot, menu, lobby, chat, controller, world, interaction, journal, puzzles, enemy AI, manifestation, director, story, finale, endings, hardening.

---

## Components and Interfaces

### Shared core types (`src/types/`)

```ts
export type ZoneId = 'hollow' | 'stationNine' | 'underlevel'
export type ActId = 0 | 1 | 2 | 3
export type EvidenceTag =
  | 'E_ORIGIN' | 'E_SHUTDOWN' | 'E_SLOT13' | 'E_TESTER' | 'E_YOU' | 'E_RELEASE_KEY'
export type EndingId = 'END_RELEASE' | 'END_REPLACE' | 'END_DISCONNECT'
export type Mood = 'friendly' | 'confused' | 'threatening' | 'familiar'
export type FlagValue = boolean | number | string

export type Effect =
  | { t: 'addItem'; id: string }
  | { t: 'removeItem'; id: string }
  | { t: 'setFlag'; key: string; value: FlagValue }
  | { t: 'addClue'; id: string }
  | { t: 'unlockDoor'; id: string }
  | { t: 'sanityDelta'; amount: number }
  | { t: 'playSound'; id: SoundId }
  | { t: 'startChat'; id: string }
  | { t: 'emit'; event: GameEventName; payload?: unknown }
  | { t: 'triggerEntity'; manifestation: ManifestationId }
  | { t: 'checkpoint'; id: string }
  | { t: 'decision'; id: string; choice: string }
```

### Event bus (`game/core/events.ts`)

Typed publish/subscribe with no payload mutation and synchronous delivery. Catalog:

| Event | Payload | Emitted by | Consumed by |
|---|---|---|---|
| `noise` | `{ pos, radius, source }` | controller, doors, puzzles | entity, director |
| `clue:collected` | `{ id }` | effects | journal, chat, story, audio |
| `item:added` | `{ id }` | effects | HUD, puzzles |
| `door:unlocked` | `{ id }` | effects | world |
| `puzzle:solved` | `{ id }` | puzzle system | story, chat, save |
| `entity:state` | `{ from, to }` | entity | audio, director, HUD |
| `entity:sighted` | `{ kind, pos }` | entity | director, sanity |
| `player:caught` | `{ zone }` | entity | story, save, sanity |
| `player:hidden` | `{ spotId, hidden }` | hiding | entity |
| `decision:made` | `{ id, choice }` | chat, console | story, ending resolver |
| `beat:fired` | `{ id }` | story | chat, director |
| `act:changed` | `{ act }` | story | world, audio, save |
| `sanity:tier` | `{ tier }` | sanity | director, fx, audio |
| `checkpoint:saved` | `{ id }` | save | HUD |
| `ending:resolved` | `{ id }` | finale | endings |

### Effects applier (`game/core/applyEffects.ts`)

`applyEffects(effects: Effect[], ctx): void` runs each effect in order and is the **only** way data mutates game state from interactables, puzzles, beats and chat. Unknown effect types throw in dev and log and skip in production.

### Seeded RNG (`game/core/rng.ts`)

`createRng(seed: number)` returns `{ next(): number; range(a,b); pick(arr); chance(p) }`. A single run seed is stored in the save. Director, entity and corruption text take an `Rng`, never `Math.random`.

### 1 to 3: Launcher, menu and lobby

- `ContentWarning`, `BootSequence`, `ServerBrowser`, `LobbyScreen` are DOM components under `ui/`.
- `BootSequence` consumes `data/boot.ts` (lines with delays) and a typewriter hook `useTypeIn`.
- `LobbyScreen` is driven by a **lobby script** (`data/lobby.ts`): ordered steps `{ at: ms, action }` where actions are `showRoster`, `askHandle`, `setCount(12|13)`, `showError(code)`, `wardenSay(text)`, `appearSlot13`, `enableJoin`. A small interpreter hook, `useScript`, advances steps and is skippable.
- The handle validator is `lib/handle.ts`: `/^[A-Za-z0-9_-]{1,16}$/`.
- The 3D bundle is prefetched via `import('./game/GameCanvas')` when the lobby appears.

### 4: PLAYER_13 appearance

```ts
interface Appearance {
  id: string
  surface: 'lobbyRoster' | 'scoreboard' | 'hud' | 'modelPreview' | 'photo' | 'chatName'
  trigger: Trigger
  durationMs: number
  payload: Record<string, unknown>   // e.g. { fakeCount: 14 }
  sanityDelta?: number
  repeatable?: boolean
}
```

`useAppearances()` subscribes to `beat:fired`, `act:changed` and flags and exposes the currently active appearances per surface. UI surfaces read from it. Corruption comes from `lib/corrupt.ts`.

### 5: Simulated chat

```ts
interface ChatScript {
  id: string
  trigger: Trigger
  lines: { from: string; text: string; delayMs?: number; mood?: Mood }[]
  choices?: { id: string; label: string; decision?: string; effects?: Effect[] }[]
  choiceTimeoutMs?: number
  once: boolean
  cooldownMs: number
  priority: number
}
```

`ChatEngine` (pure class in `game/chat/ChatEngine.ts`) holds a priority queue, enforces one script at a time, the 20 s non-scripted spacing and the delay-during-Hunting rule. It outputs `ChatLine` records to `useChatStore`. `MoodResolver` (`game/chat/mood.ts`) maps flags and sanity to a `Mood`. Triggers are described by a discriminated union (`onEnterZone`, `onClue`, `onFlag`, `onTimer`, `onEntityState`, `onSanityBelow`, `onPuzzleSolved`, `onIdle`, `onDecision`) evaluated by `lib/trigger.ts`.

### 6: Player controller

- `PlayerController.tsx` (R3F component) reads input from `useInput()` (a module-level key/mouse state, not React state) and integrates motion in `useFrame` using reused vectors.
- `movement.ts` (pure) computes velocity from input, mode and stamina.
- `collision.ts` (pure) resolves a capsule against AABBs by axis-separated sliding.
- `stamina.ts`, `flashlight.ts` are pure update functions returning new values.
- The controller publishes position and facing to a module-level `playerRef` (not a store) and noise events through the bus.
- Pointer lock: `usePointerLock()` requests lock on canvas click and sets `screen = 'pause'` on `pointerlockchange` when it is lost during play.

### 7: 3D environment

```ts
interface ZoneDef {
  id: ZoneId
  fog: { color: string; density: number }
  spawn: Vec3
  colliders: AABB[]
  checkpoints: { id: string; pos: Vec3 }[]
  navNodes: NavNode[]          // entity graph
  hidingSpots: HidingSpotDef[]
  interactables: InteractableDef[]
  lights: LightDef[]           // max 3 local
  portals?: { from: AABB; toPos: Vec3; keepYaw: boolean }[]   // underlevel loops
  props: PropBatch[]           // instanced batches
}
```

- `ZoneRenderer` mounts the right `ZoneScene` component and applies fog, lights and props from `ZoneDef`.
- Zone content builders live in `game/world/hollow/`, `stationNine/`, `underlevel/`. Each exports a `ZoneDef` plus a React component for custom meshes.
- `textures.ts` generates small canvas textures (noise, concrete, bark, tile) with `NearestFilter`.
- **Underlevel illusions** use portal teleports at doorways and corridors with identical looks so the player doesn't see the cut. No non-Euclidean geometry rendering is required.
- `quality.ts` maps preset to `{ dpr, shadowSize, postFx, propDensity }`.

### 8: Exploration and interaction

```ts
interface InteractableDef {
  id: string
  kind: 'inspect' | 'pickup' | 'use' | 'read' | 'hide' | 'puzzle' | 'talk'
  label: string
  verb: string
  pos: Vec3
  radius: number
  requires?: { items?: string[]; flags?: Record<string, FlagValue> }
  lockedHint?: string
  effects: Effect[]
  durationMs?: number
  once?: boolean
  noise?: number
}
```

- `InteractionSystem` runs a 10 Hz raycast (or sphere test against `pos/radius`, cheaper and sufficient) from the camera, picks the nearest eligible interactable and writes `currentTarget` into a small store used by the HUD prompt.
- `HidingSystem` handles enter/exit, the peek view, hold-breath and emits `player:hidden`.
- `ReadingOverlay` (DOM) presents `read` content.

### 9: Journal

- `useJournalStore`: `collected: Record<ClueId, { read: boolean; at: number }>`, `deductions: string[]`, `links: [ClueId, ClueId][]`.
- `data/clues.ts` defines `ClueDef { id, kind, title, body, zone, tags, importance, evidence?, readEffects? }`.
- `data/deductions.ts` defines valid pairs `{ a, b, id, flag, text }`.
- `JournalScreen` has tabs implemented as separate components (`LogsTab`, `PhotosTab`, `PlayersTab`, `TimelineTab`, `TheoryTab`).
- `lib/completion.ts` computes percentage and evidence tags from `collected`.
- The journal opens as a DOM overlay without pausing the world (Assist mode pauses via `useGameStore.paused`).

### 10: Puzzle system

```ts
interface PuzzleDef<S = unknown> {
  id: string
  type: PuzzleType
  zone: ZoneId
  requires?: string[]
  clueIds: string[]
  solution: S
  onSolve: Effect[]
  hints: [string, string, string]
}
interface PuzzleValidator<S, I> {
  validate(input: I, solution: S): boolean
}
```

- One validator file per type in `game/puzzles/validators/` (pure).
- One UI component per type in `game/puzzles/ui/` (`CodeLock`, `FuseBoard`, `FrequencyDial`, `MapMatch`, `SequencePanel`, `TerminalPuzzle`).
- `PuzzleHost` mounts the correct UI for the active puzzle, handles lockout, hints (timer in `usePuzzleTimer`), persistence and `onSolve`.
- The terminal uses `lib/fakeFs.ts`, an immutable in-memory tree defined in data. Input handling is whitelist-based.
- Planned puzzle roster (one of each type minimum): Relay frequency (hollow), gate code (hollow), fuse board (stationNine), floor-plan map (stationNine), door sequence (underlevel), elevator code (stationNine), admin terminal (underlevel), console (finale, see 16).

### 11: Enemy intelligence (pure)

```ts
type EntityState =
  | 'Dormant' | 'Unseen' | 'Watching' | 'Stalking' | 'Hunting' | 'Searching' | 'Retreating'

interface Perception {
  sight: boolean
  light: boolean
  noise: { pos: Vec3; strength: number } | null
  proximity: boolean
  awareness: number            // 0..1, integrated by caller
  playerHidden: boolean
  lostFor: number              // seconds since last contact
  lastKnown: Vec3 | null
}
interface DirectorOrders {
  allowed: EntityState[]       // what director permits now
  forceState?: EntityState     // scripted
  escalation: number
}
function nextEntityState(
  s: EntityState, p: Perception, d: DirectorOrders, t: number, rng: Rng
): EntityState
```

Files: `stateMachine.ts`, `perception.ts` (functions `computeSight`, `computeLight`, `integrateAwareness`), `navigation.ts` (A* over `NavNode[]`), `search.ts` (ordered hiding spot checks), `catch.ts`. `EntityBrain` (class) runs at 15 Hz, composes these and writes a `EntityRuntime` struct (position, state, target) read by the actor. Line-of-sight raycasts use the zone AABB list (analytic ray-box tests), not Three raycasting, so they are testable.

### 12: Entity manifestation

- `Player13Actor.tsx` renders the procedural humanoid from `buildHumanoid()` (stretched box and capsule parts in one grouped mesh), stepping animation by time quantization, a name tag plane (billboard) visible under 4 m, and a darkness material.
- `ManifestationRunner` executes `ManifestationDef` items (`silhouetteDistant`, `reflection`, `behindDoor`, `ceilingCorner`, `ghostChairSwap`, `nameTagOnly`) given a zone-authored `anchor` list.
- `GhostAvatars.tsx` renders the Twelve with wireframe materials, name tags and a lag-jitter hook. They are positioned by `data/ghosts.ts` per zone.
- `[ENHANCE]` `jitterMaterial.ts` adds a vertex jitter and rim via `onBeforeCompile`, enabled only at medium and high.

### 13: Environmental horror director

```ts
interface DirectorState {
  level: 0 | 1 | 2 | 3 | 4
  budget: number
  lastHuntEnd: number
  lastSighting: number
  huntsThisAct: number[]
  nextEventAt: number
}
interface HorrorEventDef {
  id: HorrorEventType
  minLevel: number
  cost: number
  weight: number
  cooldownMs: number
  safe: { flashes: number; area: number }   // declared flash/area, validated
}
function directorTick(
  st: DirectorState, ctx: DirectorCtx, rng: Rng, now: number
): { state: DirectorState; orders: DirectorOrders; events: HorrorEventDef[] }
```

- `rules.ts` implements gaps, caps, budget regeneration, Assist scaling and the safe-event check.
- `DirectorRunner` (hook) ticks at 2 Hz and dispatches events through the bus to `world/` (`LightFlicker`, `DoorSlam`) and `audio`.
- `sanity.ts` maps sanity to tiers (70, 40, 15) and returns the active hallucination set.
- `data/encounters.ts` holds scripted encounters with `scripted: true`.

### 14: Audio

- `AudioManager` singleton: `unlock()`, `play(id, opts)`, `loop(id, opts)`, `stop(id)`, `setBusVolume(bus, v)`, `setListener(pos, yaw)`, `setThreat(level)`.
- A master `DynamicsCompressor` plus a gain limiter is created on the Howler context (`Howler.ctx`, `Howler.masterGain`) to cap peaks.
- `synth/` contains pure buffer generators returning `Float32Array` plus sample rate: `hum`, `wind`, `static`, `tick`, `blip`, `whisper`, `pulse`. `wav.ts` encodes to a blob URL passed to `Howl`.
- `sounds.ts`: `Record<SoundId, { src: SynthSpec | string; bus: Bus; loop?: boolean; vol: number }>`.
- `AmbienceController` subscribes to `act:changed`, `entity:state`, and `sanity:tier` to crossfade layers.
- `[ENHANCE]` convolution reverb, hidden low-pass and heartbeat plug in through the `bus` effect chain and are no-ops when quality is low.

### 15: Story progression

- `data/acts.ts`:

```ts
interface BeatDef {
  id: string
  act: ActId
  trigger: Trigger
  effects: Effect[]
  requiresBeats?: string[]     // enforces revelation order
  revelation?: 'R1'|'R2'|'R3'|'R4'|'R5'|'R6'|'R7'|'R8'
}
interface GateDef {
  id: string
  from: ActId
  to: ActId
  requires: { flags?: string[]; items?: string[]; puzzles?: string[] }
  card: { title: string; subtitle: string }
}
```

- `StoryEngine` subscribes to bus events and flag changes, evaluates beats and gates (pure `lib/story.ts`), fires `beat:fired` and `act:changed`.
- `data/validate.ts` checks the revelation ordering and redundancy rule (15.5) at test time.
- Act cards use `fadeDark` with a `typeIn` title.

### 16: Final encounter

- `FinaleController` is a small state machine: `approach → confrontation → console → resolved`.
- `ConsoleTerminal.tsx` is a terminal UI with commands `help`, `status`, `RELEASE`, `REPLACE`, `DISCONNECT`.
- Evidence check calls `lib/evidence.ts`. `status` renders vague text strings from `data/finale.ts` per missing tag.
- Catch counter at the console is tracked in `useGameStore.flags.finaleCatches` and enforces requirement 16.6.
- The scripted PLAYER_13 sequence is a chat script with manifestations, set to `scripted: true`.

### 17: Endings

```ts
function resolveEnding(i: {
  command: 'RELEASE' | 'REPLACE' | 'DISCONNECT' | null
  evidence: Set<EvidenceTag>
  axes: { trust: number; empathy: number; curiosity: number }
  finaleCatches: number
  exitShortcut: boolean
}): EndingId | { denied: 'INSUFFICIENT_KEYS'; missing: EvidenceTag[] }
```

- `EndingSequence` plays a scripted timeline from `data/endings.ts` (card list with durations, lines, sound ids) then `Credits`.
- `endingsSeen` persists in `useGameStore`. `NewSession` resets run state and keeps meta.
- `data/lobbyVariants.ts` returns lobby modifications per `endingsSeen`.

### 18: Save and settings

- `lib/storage.ts` wraps localStorage in try/catch, tracks `available`, and exposes `getItem/setItem/removeItem` with in-memory fallback.
- Each store uses `persist` with the storage wrapper, a `version`, `migrate` and a `partialize` that excludes transient data.
- `lib/save.ts` has `validateSave(raw)` (zod or guards) returning `{ ok, data } | { ok: false }` plus `quarantine(raw)`.
- `SettingsStore` shape:

```ts
interface Settings {
  volume: { master: number; ambience: number; sfx: number; voice: number }
  sensitivity: number
  invertY: boolean
  fov: number
  quality: 'low' | 'medium' | 'high'
  uiScale: number
  subtitles: boolean
  reduceMotion: boolean
  reduceFlashing: boolean
  assist: boolean
  keyHints: boolean
}
```

- Settings apply live through selectors. `useUiScale` sets a CSS variable on the root.

### 19: Testing and optimization

- Vitest config in `vite.config.ts`, `environment: 'node'` for logic tests and `jsdom` for the few UI tests.
- Content validator `data/validate.ts` is invoked from a test and from a `npm run validate:data` script.
- The forbidden API scanner `tests/safety.test.ts` reads source files with `fs` (test-time only, not in the app bundle) and fails on forbidden patterns.
- `PerfMonitor` (`game/perf/`) tracks a rolling 5 s FPS average and prompts a lower preset through `ClientPerformanceWarning`.
- Dev overlay `DebugOverlay.tsx` under `import.meta.env.DEV`.

---

## Data Models

### Persisted save (per store key)

```ts
// thelastplayer:v1:game
interface GameSave {
  version: number
  seed: number
  handle: string
  act: ActId
  zone: ZoneId
  checkpoint: { id: string; zone: ZoneId; pos: Vec3 } | null
  flags: Record<string, FlagValue>
  decisions: Record<string, { choice: string; act: ActId; at: number }>
  axes: { trust: number; empathy: number; curiosity: number; fear: number }
  firedBeats: string[]
  consumedInteractables: string[]
  solvedPuzzles: string[]
  puzzleProgress: Record<string, unknown>
  stats: { playMs: number; catches: number; deaths: number }
  endingsSeen: EndingId[]
  contentWarningAccepted: boolean
}
// thelastplayer:v1:inventory   { items: string[]; batteries: number }
// thelastplayer:v1:journal     { collected; deductions; links }
// thelastplayer:v1:sanity      { value: number }
// thelastplayer:v1:settings    Settings
// thelastplayer:v1:chat        { lines: ChatLine[] (<=200); firedScripts: string[] }
```

Everything else (positions, entity runtime, director internals) is recomputed from the checkpoint on load.

### Key content files

| File | Content |
|---|---|
| `data/boot.ts` | Boot log lines and delays |
| `data/lobby.ts` | Roster of the Twelve, lobby script |
| `data/clues.ts` | All clues (about 45 total, about 25 important) |
| `data/deductions.ts` | Valid Theory-board links |
| `data/puzzles.ts` | Puzzle definitions |
| `data/chat/*.ts` | Chat scripts per act |
| `data/appearances.ts` | PLAYER_13 interface appearances |
| `data/encounters.ts` | Scripted entity encounters |
| `data/events.ts` | Horror event definitions |
| `data/acts.ts` | Acts, beats, gates |
| `data/ghosts.ts` | Ghost avatar placements |
| `data/finale.ts` | Console text, status hints |
| `data/endings.ts` | Ending timelines, credits |
| `data/zones/*.ts` | `ZoneDef` per zone |

---

## Error Handling

| Failure | Behavior |
|---|---|
| localStorage unavailable or quota exceeded | Run in memory, show `progress will not be saved` in the pause menu |
| Corrupt save | Quarantine under `thelastplayer:corrupt:<ts>`, start fresh, show in-fiction notice |
| Old save version | Run migrations. If an unsupported version, quarantine |
| Audio context blocked | Defer until the first gesture, game remains playable silently |
| WebGL context lost | Show an in-frame `RENDERER LOST` window with a Reload Game button (no native dialogs) and restore on `webglcontextrestored` |
| WebGL unsupported | Show an in-frame message in the launcher explaining a WebGL-capable browser is needed |
| Missing content reference | Throw in dev via the data validator, log and skip in production |
| Pointer lock refused | Show `CLICK TO CAPTURE MOUSE` overlay, never block the pause menu |
| Low FPS | `CLIENT PERFORMANCE WARNING` suggests a lower preset |
| Unknown effect type | Throw in dev, skip in production |

An `ErrorBoundary` wraps the 3D layer and shows an in-frame error window with `[ RETURN TO TITLE ]`.

---

## Performance strategy

- Lazy 3D chunk, `manualChunks` split, prefetch at lobby.
- Reused vectors in all `useFrame` code. Instancing for repeated props. Max 4 lights. One shadow caster (flashlight).
- Entity brain 15 Hz, perception 10 Hz, interaction test 10 Hz, director 2 Hz, store sync 4 Hz.
- Analytic ray tests against zone AABBs (small lists, spatially bucketed per zone cell).
- Quality presets scale dpr, shadow, post-FX and prop density.
- Zone dispose on unmount. Textures are small and cached.
- Audio buffers are synthesized once at unlock, lazily per zone, and cached.

---

## Testing Strategy

| Area | Test type | Notes |
|---|---|---|
| Entity FSM, perception, search | Unit | Table-driven transitions with seeded RNG |
| Director rules | Unit | Gap, cap, Assist scaling, safety filter |
| Puzzle validators | Unit | One suite per type, plus lockout |
| Ending resolver | Unit | Every branch and the denied path |
| Save migrate/validate | Unit | Old version fixtures, corrupt data |
| Corruption utility, handle validator, triggers | Unit | Determinism |
| Event bus, effects applier | Unit | Order, unknown effect behavior |
| Data integrity | Unit | Reachability, ids, ordering of revelations |
| Safety scanner | Unit | Forbidden APIs absent |
| Launcher, menu, lobby script | Component | Testing Library, key flows |
| Full playthrough | Manual | `docs/playtest.md` checklist |
| Performance | Manual plus `PerfMonitor` | Targets in requirement 19 |

Tests are written in the final system (19) and as each pure module is built. The user must request additional ad-hoc tests during other tasks.

---

## Scope tiers

### Core (ships the full game)

Systems 1 to 19 as described, using procedural geometry, CSS CRT overlay (scanlines, grain, vignette, flicker), synthesized audio, simple lighting, the three zones, all puzzle types, the AI and director, the finale and three endings.

### Optional enhancements (gated by quality, deferrable)

| Enhancement | Quality gate | Fallback |
|---|---|---|
| 3D post-processing (aberration, bloom, barrel) | medium and high | CSS-only overlay |
| Vertex-wobble world shader | medium and high | Standard material |
| Entity jitter shader and rim fringe | medium and high | Dark material with simple rim |
| Light shafts, extra props | high | None |
| Convolution reverb | medium and high | Dry audio |
| Hidden low-pass, heartbeat | any | Omitted |
| Dead-pixel session damage | any | Omitted |
| Dithered photos, jittered strings | any | Plain images and lines |
| Stare camera pull | any (off with reduce motion) | Omitted |

---

## Vertical slice

The first shippable milestone is: Systems 18 (storage only), 14 (UI sounds, one ambience), 1, 2, 3, 4 (lobby parts), 5, 6, 7 (hollow), 8, 11 (Watching, Stalking, Hunting basics), 12 (silhouette and reflection) and one puzzle from 10. It ends at the first hide and relay puzzle. It is a playable demonstration that locks the look and feel before building Acts II and III.

## Risks and mitigations

| Risk | Mitigation |
|---|---|
| Scope too large | Vertical slice first, data-driven content, enhancement tiers deferrable |
| 3D performance on integrated GPUs | Quality presets, instancing, light cap, FPS guard |
| Entity feels unfair or boring | Pure state machine with tunable constants, Assist, catch assist, seeded replays |
| Procedural art looks cheap | Strong fog, limited palette, low-res textures and restraint, as in design steering |
| Pointer lock edge cases | Explicit overlay and Esc routing tests in the manual checklist |
| Synth audio quality | Registry allows authored-file replacement per sound |
| Flash safety regressions | Director's safe-event filter plus the safety test and the manual checklist |
| Save breakage across versions | Versioned stores, migrate functions and fixtures |
