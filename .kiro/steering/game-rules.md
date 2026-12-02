# THE LAST PLAYER: Game Rules

All numbers are defaults. Put them in `src/game/core/constants.ts` as named constants. Never hard-code them in components. Units are meters and seconds.

## 1. Player movement

- First person, eye height 1.7 m standing, 1.0 m crouched. Capsule radius 0.3 m.
- Controls: `W A S D` move, mouse look (pointer lock), `Shift` sprint, `C` or `Ctrl` crouch (toggle), `F` flashlight, `E` interact, `Tab` or `J` journal, `Esc` pause. Keys are remappable later but defaults are fixed.
- Speeds: walk 2.4, sprint 4.6, crouch 1.2, backwards multiplier 0.8.
- Stamina: 100 max. Sprint drains 22 per second. Recovery 14 per second after a 1.0 s delay. Cannot sprint below 10 until it recovers above 30. Breathing audio rises as stamina falls.
- Mouse sensitivity setting, invert-Y option. Pitch clamped to plus or minus 85 degrees. Base FOV 75.
- Flashlight: toggle with `F`. Battery 100, drains 0.9 per second while on, found batteries restore 40. Under 20 it flickers and tints amber. At 0 it goes out. The player can still move in the dark and it is not a fail state.
- Collision: capsule vs AABB colliders. No jumping. Small step-up of 0.3 m. No fall damage because there is no falling.
- Footstep noise radius (used by detection): crouch 2 m, walk 7 m, sprint 14 m, standing still 0 m.
- Movement is disabled during journal, puzzle UIs, dialogue and hide transitions. Looking is also frozen in puzzle UIs, and the cursor is released.

## 2. Interaction mechanics

- A ray from the camera center, range 2.2 m, tests against interactables. The nearest hit wins. Run at 10 Hz.
- Every interactable has an `InteractableDef` in `data/`: `id`, `kind`, `label`, `prompt`, `requires?` (item or flag), `onInteract` (list of effects), `once?`, `oneShotLine?`.
- Kinds: `inspect` (shows text or an object), `pickup`, `use` (door, switch, fuse), `read` (log, terminal), `hide` (hiding spot), `puzzle` (opens a puzzle UI), `talk` (ghost avatar or chat terminal).
- Prompt format: `[E] INSPECT  >  <LABEL>`. If requirements are unmet, show `[E] LOCKED` with a reason hint after 1 s.
- Effects are data, not code: `addItem`, `removeItem`, `setFlag`, `addClue`, `unlockDoor`, `emit`, `sanityDelta`, `playSound`, `startChat`, `triggerEntity`. Process them through one `applyEffects()` function.
- Interactions take 0.2 s (inspect) to 1.5 s (pickup with progress ring when the entity is near). While the entity is Hunting, interactions are slower by 1.5x.
- Doors: locked, unlocked or jammed. Opening makes noise (radius 8 m). Closing quietly (hold `E`) halves it.

## 3. Entity: PLAYER_13

It cannot be killed or stunned. It can be avoided, blocked briefly by doors and tricked by noise. It never kills with a gore sequence: a catch triggers a `tvOff` fail and a respawn at the last checkpoint with the sanity penalty below.

### 3.1 States

| State | Behavior | Enters when | Exits when |
|---|---|---|---|
| `Dormant` | Not in the world. Chat only. | Default in the lobby and before scripted activation | Director activates it |
| `Unseen` | Exists but is far, positions itself out of sight, creates small signs (door closes, lights flicker, distant footsteps) | Director picks it after a calm period | Player gets within 25 m with line of sight, or director escalates |
| `Watching` | Stands still at 15 to 30 m, faces the player, vanishes when looked at directly for 1.5 s or when the player approaches within 8 m | Director places a sighting | Seen, approached, or timer 8 to 20 s |
| `Stalking` | Moves slowly (1.2 m/s) at 10 to 20 m, stays out of the flashlight cone, tries to remain behind the player | Escalation level 2 or higher | Player hides, noise is made, or the director raises it to Hunting |
| `Hunting` | Pursues the player's last known position at 3.6 m/s (sprint speed is 4.6, so the player can outrun it for about 4 s of stamina). Teleport-skips 0.3 m now and then | Player is detected within 10 m, or a scripted trigger | Player breaks line of sight for 4 s, then `Searching` |
| `Searching` | Walks to the last known position, checks nearby hiding spots, scans for 8 to 15 s | Lost the player | Player found (`Hunting`), or timer expires (`Retreating`) |
| `Retreating` | Moves away or vanishes. Cooldown of 45 to 120 s before the next `Unseen` | Search expired, a scripted retreat, or a puzzle solved | Cooldown ends |

Transitions live in one pure function, `nextEntityState(state, perception, director)`, in `game/entity/stateMachine.ts`. They must be deterministic given inputs and the seeded RNG.

### 3.2 Director (pacing)

- The director holds an **escalation level** 0 to 4 and a **tension budget**. It, not random chance, decides when PLAYER_13 acts.
- Level rises with act progress and key flags, and falls after a successful escape.
- Minimum calm gaps: 60 s after any `Hunting` ends, 25 s after any sighting.
- At most one `Hunting` encounter per 3 minutes in Act I, per 2.5 minutes in Act II and per 2 minutes in Act III.
- Scripted encounters override the director and are flagged in `data/encounters.ts`.
- Act I has no lethal catch. The first chase is Act II.

### 3.3 Catching

- Contact within 0.9 m while Hunting means caught. Play `fx.static` and `tvOff`, respawn at the last checkpoint, reset the entity to `Retreating`, and apply a sanity loss of 10. Count `deaths` in the stats (used in ending flavor, never gating).
- After 3 catches in one area, the director lowers entity speed by 10% and gives an extra hiding spot hint (assist, in-fiction as `LAG COMPENSATION`).

## 4. Detection and hiding

### Perception (pure function, `game/entity/perception.ts`)

The entity detects the player if any of the following is true:
- **Sight:** within 18 m, inside a 100 degree view cone, with an unobstructed ray. Fog does not reduce detection. Crouching in shadow reduces the range to 9 m.
- **Light:** the flashlight is on and the player is within 30 m with a direct line. It is an exaggerated cue.
- **Noise:** footstep, door, item and puzzle noises create noise events with a radius. Any event overlapping the entity's hearing (equal to the radius times 1.0) alerts it to the position, not the player.
- **Proximity:** within 2 m, always detected unless hiding.

Detection builds an **awareness meter** 0 to 1 (HUD hint: a subtle edge vignette and rising heartbeat). Awareness above 0.6 means Stalking can become Hunting. Above 1.0 means Hunting begins at the last seen position.

### Hiding

- Hiding spots: lockers, cabinets, vents, under desks. Each has `id`, `capacity 1`, `noise` on entry, `peekSlot` (a narrow view out), `checkChance` (0 to 1).
- Enter with `E`. Entry takes 0.6 s and makes noise 3 m (crouch) or 7 m (walk). Entering while the entity is Hunting and has line of sight to the spot makes it known: it will go straight to it (a fail unless you leave).
- While hidden: the player is invisible to sight, noise is 0, and the HUD shows a peek view with a limited look arc of 40 degrees. Hold breath with `Space`: lowers the check chance by half for up to 5 s, then a 4 s recovery.
- When Searching, the entity checks spots near the last known position in order. Check chance default 0.35. If it opens your spot, a **stare** beat plays (3 s). If you held your breath and the roll passes, it leaves. Otherwise you are caught.
- Leaving: `E`. Do not allow leaving while the entity is within 3 m with line of sight to the exit (the door is held shut: `NO_ESCAPE`).
- Hiding in the same spot twice in a row increases its check chance by 0.25 (the entity learns). Resets after 90 s.

## 5. Puzzle mechanics

A puzzle is data (`data/puzzles.ts`) plus a validator (pure `.ts`) plus a UI component.

```ts
interface PuzzleDef {
  id: string
  type: 'code' | 'fuse' | 'frequency' | 'map' | 'sequence' | 'terminal'
  zone: ZoneId
  requires?: string[]      // items/flags
  clueIds: string[]        // clues that make it solvable
  solution: unknown        // validator-specific
  onSolve: Effect[]
  hints: string[]          // 3 tiers, unlocked by time or journal
}
```

Required puzzle types:
- **Code lock:** a 4 to 6 digit code. The answer is derived from logs and photos (e.g. a date or a sum). Never guessable by brute force: 5 wrong tries cause a 20 s lockout and a noise event.
- **Fuse routing:** a grid of fuses and wires. Route power to the target. Wrong routing shorts a light and makes noise.
- **Frequency tuning:** a dial on a radio to find a hidden transmission at a specific band. Audio feedback (static to voice).
- **Map/orientation:** match an in-world layout to a floor plan from a document. The correct order of doors or rooms.
- **Terminal:** a text console puzzle. Commands: `help`, `ls`, `read <file>`, `login <user>`, `connect <id>`. Fictional filesystem defined in data, never real.

Rules:
- Every puzzle must be solvable from clues found in-game, with no outside knowledge.
- Puzzle UIs pause player movement but not the entity (it may still approach). The director avoids Hunting during puzzles unless scripted.
- Hints: tier 1 appears in the journal after 3 minutes stuck, tier 2 after 6, tier 3 shows the answer path (never the raw answer unless on Assist mode).
- Puzzle state persists (solved, attempts, partial progress).

## 6. Clue collection

- Clue kinds: `log` (text), `tape` (audio-transcript with subtitles), `photo`, `profile` (one per Missing Player), `item` (keycard, fuse), `note` (scrap).
- Each has `id`, `kind`, `title`, `body`, `zone`, `tags`, `unlocks?` (puzzle or flag), `revealsEnding?` (ending evidence tag), `importance` 1 to 3.
- Collection adds the clue to the journal as **new**, plays `ui.window` and shows a short on-screen line (`LOG ADDED: ...`). Reading marks it as read and may apply effects (flag, sanity).
- Journal tabs: **Logs, Photos, Players, Timeline, Theory.** The timeline slots known events; unknown events show as `??:??`. The Theory board lets the player link two clues. Valid links (defined in data) reveal a **deduction**, which sets a flag and may unlock hints or dialogue.
- Evidence tags used for endings (see narrative.md): `E_ORIGIN`, `E_SHUTDOWN`, `E_SLOT13`, `E_TESTER`, `E_YOU`, `E_RELEASE_KEY`.
- Missable content is allowed only in optional logs. Required clues must be unmissable or recoverable. If the player skips a required one, a later zone includes a redundant copy.
- Journal completion percentage = collected important clues divided by total.

## 7. Dialogue triggers

- Dialogue is the simulated chat and terminal text, not voiced speech. It has no spoken lines from the player. The player replies by choosing from 2 to 3 options.
- Data: `data/chat/*.ts` as scripts: `{ id, trigger, lines[], choices?, once, cooldown, priority }`.
- Trigger types: `onEnterZone`, `onClue`, `onFlag`, `onTimer(sinceX)`, `onEntityState`, `onSanityBelow`, `onPuzzleSolved`, `onIdle(seconds)`, `onDecision`.
- A global queue prevents overlap: one script at a time, max one new script per 20 s outside scripted beats, and a script is delayed (not dropped) during Hunting.
- PLAYER_13 messages tag a `mood`: `friendly | confused | threatening | familiar`. The mood is chosen from flags and sanity, not at random (see narrative.md).
- Choices record decisions (section 9). Choices have a visible timeout of 12 s only where the story requires pressure. Silence is also recorded (`ignored`).
- Chat never says anything that depends on real user data (see safety.md).

## 8. Story progression

Linear acts with open zones inside each act. State is in `useGameStore`: `act`, `checkpoint`, `flags: Record<string, boolean | number | string>`.

| Gate | Requirement | Result |
|---|---|---|
| Boot to Lobby | Press Connect | Lobby, audio unlocked |
| Lobby to Act I | Handle confirmed, PLAYER_13 intro seen | The Hollow |
| Hollow to Station Nine | Signal-relay puzzle solved, `relay_online` | Gate opens, Act II |
| Station Nine to Underlevel | Server-room keycard plus the elevator code, first chase survived | Act III |
| Underlevel to Finale | Reach the Console room (needs `console_access`) | Final console |
| Finale to Ending | A console decision is made | Ending sequence |

- Checkpoints: auto-saved at each gate, after each puzzle, and on a major clue. Respawns use the last checkpoint.
- Backtracking is allowed within an act. Gates behind the player stay open until the act changes.
- Each act has a named **beat list** in `data/acts.ts`: ordered key beats with triggers. Beats fire once.

## 9. Decision tracking

Decisions are first-class data: `{ id, choice, actId, timestamp, weight }` stored in `useGameStore.decisions`.

Tracked axes (integers, can be negative):
- `trust` (do you cooperate with PLAYER_13 or follow its lead): plus or minus.
- `curiosity` (read and collect optional content): plus.
- `empathy` (your treatment of the Twelve's data and ghosts): plus or minus.
- `fear` (hiding versus confronting choices): informational flavor only.

Key decisions (named, for the ending resolver):
- `D_ANSWER_13` (Act I, answer or ignore its first question)
- `D_GIVE_NAME` (Act I, tell it your real handle or a fake one)
- `D_FOLLOW_LIGHT` (Act II, follow its instructions to the lift or find your own way)
- `D_TAPE_HEARD` (Act II, listen to Mara's final tape entirely, or stop)
- `D_SPARE_GHOSTS` (Act III, free or ignore the ghost players in the loop corridor)
- `D_FINAL_COMMAND` (Act III, the console choice)

Decisions are recorded once. They are never shown as "good or bad" labels in-game.

## 10. Ending conditions

Exactly three endings. Resolution runs once, on `D_FINAL_COMMAND`, in `game/core/resolveEnding.ts` (a pure function of flags, evidence, decisions and axes, covered by tests when tests are requested).

Console commands at the final console: `RELEASE`, `REPLACE`, `DISCONNECT`.

| Ending | ID | Condition |
|---|---|---|
| **RELEASE** (true ending) | `END_RELEASE` | `D_FINAL_COMMAND = RELEASE` **and** evidence `E_ORIGIN`, `E_SLOT13`, `E_TESTER`, `E_YOU`, `E_RELEASE_KEY` all collected **and** `empathy >= 2`. If the evidence is missing, `RELEASE` fails with `ACCESS DENIED: INSUFFICIENT KEYS` and the player must pick again (the console shows which categories are missing, with vague text). |
| **REPLACE** | `END_REPLACE` | `D_FINAL_COMMAND = REPLACE`, or the player is caught at the console too many times (3) while `trust >= 2` |
| **DISCONNECT** (bad/shallow) | `END_DISCONNECT` | `D_FINAL_COMMAND = DISCONNECT`, or the player quits through the in-world exit shortcut. This ending closes with a post-credits lobby that now shows 14/12 as a hint of replayability |

- Ending screens: title card, 60 to 90 seconds of scripted sequence, credits with stats (time, clues %, decisions made), then `Return to Title`. A save marker `endingsSeen` persists for the title screen (a visible per-ending glyph).
- Continuing after an ending starts a **New Session**: flags reset, `endingsSeen` and journal completion for unlocked achievements persist. New Session subtly alters the lobby (see narrative.md).
- Never gate RELEASE behind a mechanic requiring perfect play (no no-death requirement).
