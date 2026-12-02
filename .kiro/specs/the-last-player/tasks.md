# Implementation Plan: THE LAST PLAYER

## How to read this plan

- Tasks are grouped by the 19 systems, preceded by a foundation group (F) that every system needs.
- Every task lists `Depends on` (task IDs that must be finished first) and `Reqs` (requirement IDs from requirements.md).
- Tasks marked with `*` after the checkbox are **optional visual or audio enhancements** ([ENHANCE]). The game is complete without them. All unmarked tasks are **Core**.
- Systems that have no dependency between them can be worked on in parallel (see the build waves at the end).
- Each task ends in code that builds (`npm run typecheck` and `npm run build` pass). Do not leave orphaned code.
- Tests are written alongside the pure logic they cover and collected in System 19.
- Follow all steering files. `safety.md` overrides everything.

---

## Foundation (F)

- [ ] F1. Scaffold the project
  - Create Vite + React + TypeScript (strict) app, install pinned dependencies (react, three, @react-three/fiber, @react-three/drei, zustand, framer-motion, howler, tailwindcss, vitest, zod), configure `@` alias, ESLint, Prettier, `manualChunks`, scripts (`dev`, `build`, `preview`, `typecheck`, `lint`, `test`, `validate:data`).
  - Depends on: none
  - Reqs: X1, 19.4

- [ ] F2. Design tokens, fonts and base styles
  - Tailwind theme with the colour, font and shadow tokens from the steering `design.md`, bundled local fonts, CSS variables, base reset, pixel-art focus style, `image-rendering: pixelated` utilities.
  - Depends on: F1
  - Reqs: X3.1, X3.2

- [ ] F3. Shared types, constants and utilities
  - `src/types/`, `game/core/constants.ts` (all numeric rules from game-rules.md), `game/core/rng.ts` (seeded), `game/core/time.ts`, `lib/corrupt.ts` (seeded text corruption), `lib/handle.ts`, `lib/trigger.ts` (trigger evaluator).
  - Depends on: F1
  - Reqs: 3.2, 4.6, 11.2, 13.8

- [ ] F4. Typed event bus and effects applier
  - `game/core/events.ts` with the full event catalog from design.md, `game/core/applyEffects.ts` with all `Effect` variants (store writes stubbed until stores exist).
  - Depends on: F3
  - Reqs: 8.2, X1

- [ ] F5. Folder structure and app shell
  - Create the folders from tech.md, `app/App.tsx` screen state machine with `AnimatePresence`, placeholder screens, `useGameStore.screen`, error boundary with in-frame error window.
  - Depends on: F1, F2
  - Reqs: design "Screen state machine", Error Handling

- [ ] F6. Shared CRT overlay and transition components
  - `ui/CrtOverlay.tsx` (vignette, scanlines, grain, flicker, CSS-only), named transitions `cut`, `tvOff`, `tvOn`, `glitchCut`, `fadeDark`, `typeIn`, `reduced` as reusable Framer Motion variants and a `useTypeIn` hook. Honour `reduceMotion` and `reduceFlashing` from the settings store (read via a temporary default until System 18 lands).
  - Depends on: F2, F5
  - Reqs: 1.6, 4.8, X2.7

- [ ] F7. Shared DOM UI kit
  - Beveled panel, button, list/table, input with block caret, window with title bar, pixel cursor, focus styles, `[SIMULATION]` frame tag. No native dialogs.
  - Depends on: F2
  - Reqs: 2.7, 2.10, X2.2, X3.1

---

## System 18: Save and Settings (built early because everything persists)

- [ ] 18.1 Storage wrapper and save validation
  - `lib/storage.ts` (try/catch, in-memory fallback, availability flag), `lib/save.ts` (schema validation, quarantine to `thelastplayer:corrupt:<ts>`, migration runner).
  - Depends on: F3
  - Reqs: 18.1, 18.3, 18.4, 18.8, 18.11

- [ ] 18.2 Zustand stores with persistence
  - `useGameStore`, `useInventoryStore`, `useJournalStore`, `useSanityStore`, `useSettingsStore`, `useChatStore`, `useEntityStore` (non-persisted). Use `persist` with versions, `migrate` and `partialize`. Debounced save, plus save on `visibilitychange`. Wire `applyEffects` to the stores.
  - Depends on: 18.1, F4
  - Reqs: 18.1, 18.2, 15.7

- [ ] 18.3 Settings panel
  - Volume sliders, sensitivity, invert-Y, FOV, quality, UI scale, subtitles, reduce motion (defaulting from `prefers-reduced-motion`), reduce flashing, Assist, key hints. Live application, UI scale CSS variable.
  - Depends on: 18.2, F7
  - Reqs: 18.5, 18.6, 18.7, X3.3

- [ ] 18.4 Pause menu
  - Esc-driven menu: Resume, Settings, Save, Return to Title, the fiction footer, and the `progress will not be saved` notice. Reset progress with two confirmations (clears only the `thelastplayer:` namespace).
  - Depends on: 18.3, F5
  - Reqs: 18.9, 18.10, 2.9, X2.6

- [ ] 18.5 Checkpoint service
  - `createCheckpoint(id)` stores zone, position, flags snapshot and emits `checkpoint:saved`. `restoreFromCheckpoint()` for respawn and continue.
  - Depends on: 18.2
  - Reqs: 18.2, 11.10, 15.2

---

## System 14: Audio and Sound Design

- [ ] 14.1 Synth generators and WAV encoder
  - `audio/synth/` pure generators (`hum`, `wind`, `static`, `tick`, `blip`, `whisper`, `pulse`, `rumble`) returning `Float32Array`, `wav.ts` encoder to blob URL.
  - Depends on: F3
  - Reqs: 14.2

- [ ] 14.2 AudioManager, buses and limiter
  - Singleton over Howler with buses `master`, `ambience`, `sfx`, `ui`, `voice`, a compressor and limiter on the master (peak at or below -6 dBFS), 70% default, immediate mute, unlock on first gesture.
  - Depends on: 14.1, 18.2
  - Reqs: 14.1, 14.3, 14.4, 14.13

- [ ] 14.3 Sound registry and UI/system sounds
  - `audio/sounds.ts` with all IDs from the design steering (ui, fx, amb, ent) and swap-in support for authored URLs. Stinger rules (15 ms attack, 20 s suppression).
  - Depends on: 14.2
  - Reqs: 14.2, 14.7, 14.8

- [ ] 14.4 Ambience controller
  - Crossfade ambience by zone and threat level in 1.5 s, subscribed to `act:changed`, `entity:state`, `sanity:tier`.
  - Depends on: 14.3, F4
  - Reqs: 14.5

- [ ] 14.5 Spatial audio and proximity cue
  - Listener publication at 10 Hz, distance-gain and stereo pan model, `ent.near` proximity scaling at 25 m, subtitle bridge for whispers.
  - Depends on: 14.3, 6.1
  - Reqs: 14.6, 14.10, 14.9, 5.11

- [ ]* 14.6 Hidden low-pass, heartbeat and zone reverb
  - Low-pass while hiding, heartbeat following awareness, convolution reverb per zone on medium and high.
  - Depends on: 14.4, 8.5
  - Reqs: 14.11, 14.12

---

## System 1: Game Launcher and Boot Sequence

- [ ] 1.1 Content warning screen
  - First-launch warning with the required themes, accept control that unlocks audio and persists `contentWarningAccepted`.
  - Depends on: F6, F7, 14.2, 18.2
  - Reqs: 1.1, 1.2, 1.5

- [ ] 1.2 Boot sequence
  - `data/boot.ts` and `BootSequence` with typed log, at most 12 s, skippable from the first frame, reduced-motion variant, `tvOn` into the menu.
  - Depends on: 1.1, F6
  - Reqs: 1.3, 1.4, 1.6, 1.7

- [ ] 1.3 Bundle budget and prefetch
  - Lazy-load the 3D canvas, prefetch after the first interactive frame, verify the initial bundle size budget.
  - Depends on: 1.2, F1
  - Reqs: 1.8, 1.9, 19.7

---

## System 2: Main Menu

- [ ] 2.1 Server browser menu
  - Single-entry server list with ping and count, Connect, Continue (act name and completion), Settings, footer line, keyboard navigation.
  - Depends on: 1.2, 18.3, F7
  - Reqs: 2.1, 2.2, 2.3, 2.5, 2.7, 2.8

- [ ] 2.2 New-game confirmation and reset
  - One-click overwrite confirmation, two-step reset.
  - Depends on: 2.1, 18.4
  - Reqs: 2.4, 2.9

- [ ] 2.3 Ending glyphs and menu variants
  - Show `endingsSeen` glyphs and server-list variations from `data/lobbyVariants.ts` (data stub now, filled in System 17).
  - Depends on: 2.1
  - Reqs: 2.6

- [ ] 2.4 Custom pixel cursor
  - Cursor assets with `cursor: default` fallback, PLAYER_13 hover ghost cursor.
  - Depends on: F7
  - Reqs: 2.10

---

## System 4: PLAYER_13 Appearance (interface presence)

- [ ] 4.1 Appearance data model and hook
  - `data/appearances.ts`, `useAppearances()` (subscribes to beats, acts and flags), once-only rule, `repeatable` support.
  - Depends on: F4, 18.2
  - Reqs: 4.1, 4.7

- [ ] 4.2 Surface renderers
  - Lobby roster row, scoreboard row with blood name tag and changing score, HUD lie overlay (at most 4 s), photo overlay support, corrupted chat name.
  - Depends on: 4.1, F7, F3
  - Reqs: 4.3, 4.4, 4.5, 4.6, 4.8

- [ ] 4.3 Model preview silhouette
  - Lobby 2D model preview with the occasional second silhouette (canvas or SVG).
  - Depends on: 4.1, 3.1
  - Reqs: 4.2

---

## System 3: Multiplayer Lobby

- [ ] 3.1 Lobby screen and roster
  - `data/lobby.ts` (the Twelve, last-seen dates), 12 greyed rows, handle input with validation and the storage notice, default `GUEST_04`.
  - Depends on: 2.1, F3, F7, 18.2
  - Reqs: 3.1, 3.2, 3.3, 3.6, 3.9

- [ ] 3.2 Lobby script interpreter
  - `useScript` hook and script steps: `showRoster`, `askHandle`, `setCount`, `showError`, `wardenSay`, `appearSlot13`, `enableJoin`. Skip support, short version on replay.
  - Depends on: 3.1, F6
  - Reqs: 3.4, 3.8

- [ ] 3.3 The 13/12 moment and Warden Voice
  - Count flip, `ERR_SLOT_OVERFLOW (13/12)` in a client-styled window, handle mispronunciation, PLAYER_13's first chat line, `glitchCut` into Act I, prefetch hook.
  - Depends on: 3.2, 4.2, 5.2, 14.3
  - Reqs: 3.4, 3.5, 3.7

---

## System 5: Simulated Multiplayer Chat

- [ ] 5.1 Chat engine
  - Pure `ChatEngine` with a priority queue, one-at-a-time rule, 20 s spacing, delay during Hunting, timed choices and `ignored` result. `MoodResolver` from flags and sanity.
  - Depends on: F3, F4, 18.2
  - Reqs: 5.1, 5.2, 5.4, 5.5, 5.6, 5.7

- [ ] 5.2 Chat panel UI
  - Collapsible bottom-left panel with typing delays, number-key choices, unread count, `ui.ping` and `ui.ping13`, corrupted PLAYER_13 text, subtitles for whispers.
  - Depends on: 5.1, F7, 14.3
  - Reqs: 5.3, 5.8, 5.11

- [ ] 5.3 Chat persistence and decision wiring
  - Store up to 200 lines, restore on load, record choices as decisions via `decision:made`.
  - Depends on: 5.2, 18.2
  - Reqs: 5.3, 5.10

- [ ] 5.4 Chat content, Act I
  - Scripts for the lobby, first sighting, relay puzzle, `D_ANSWER_13`, `D_GIVE_NAME`. Content rules from narrative.md. References only handle and in-game events.
  - Depends on: 5.3
  - Reqs: 5.9

---

## System 6: Player Character Controller

- [ ] 6.1 Input and pointer lock
  - `useInput` module-level state, `usePointerLock` with a `CLICK TO CAPTURE MOUSE` overlay, Esc routes to the pause menu, input ignored while UI is open.
  - Depends on: F5, 18.4
  - Reqs: 6.2, 6.7, 6.8

- [ ] 6.2 Movement, stamina and crouch
  - Pure `movement.ts`, `stamina.ts`, crouch toggle, speeds from constants, no per-frame allocation, `PlayerController` component with `playerRef`.
  - Depends on: 6.1, F3
  - Reqs: 6.1, 6.3, 6.4, 6.10

- [ ] 6.3 Collision
  - Pure capsule vs AABB sliding resolver and step-up.
  - Depends on: 6.2
  - Reqs: 6.6

- [ ] 6.4 Flashlight
  - Spotlight with battery drain, flicker below 20, amber tint, F toggle, battery pickups.
  - Depends on: 6.2, 18.2
  - Reqs: 6.5

- [ ] 6.5 Footstep noise and camera feel
  - Footstep `noise` events by mode, head bob, FOV pinch hooks, `reduceMotion` bypass.
  - Depends on: 6.2, F4
  - Reqs: 6.9, 6.11

---

## System 7: 3D Environment

- [ ] 7.1 Canvas host and quality presets
  - Lazy `GameCanvas`, `quality.ts`, dpr and shadow limits, frameloop pause when paused, WebGL lost/unsupported fallbacks, disposal helpers.
  - Depends on: F5, 1.3, 18.3
  - Reqs: 7.9, 7.7, Error Handling

- [ ] 7.2 Zone framework and procedural textures
  - `ZoneDef` types, `ZoneRenderer`, fog, light budget enforcement (max 4), generated nearest-filtered textures, instanced prop batches.
  - Depends on: 7.1
  - Reqs: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6

- [ ] 7.3 The Hollow (Act I zone)
  - Forest, fence, old mill exterior, relay beacons, gate, spawn, colliders, checkpoints, nav nodes, hiding spots and interactables as data.
  - Depends on: 7.2, 6.3
  - Reqs: 7.1, 7.5

- [ ] 7.4 Station Nine (Act II zone)
  - Offices, corridors, server hall, locker rooms, elevator, posters, cardboard avatars, red emergency strips, flickering tubes.
  - Depends on: 7.3
  - Reqs: 7.1, 7.5

- [ ] 7.5 Underlevel (Act III zone) with portal loops
  - Loop corridors via invisible teleport portals, contradicting rooms, ghost corridor, Console room.
  - Depends on: 7.4
  - Reqs: 7.8, 7.5

- [ ] 7.6 Zone transitions and unmounting
  - Act-card driven zone swap, disposal verification, spawn at checkpoint.
  - Depends on: 7.3, 18.5
  - Reqs: 7.7, 15.2

- [ ]* 7.7 3D post-processing stack
  - Chromatic aberration scaled by threat and sanity, bloom and barrel distortion, gated by quality, CSS fallback.
  - Depends on: 7.2, 13.4
  - Reqs: 7.9, X4.1

- [ ]* 7.8 Vertex-wobble world shader
  - `onBeforeCompile` wobble and affine shimmer on world materials at medium and high.
  - Depends on: 7.2
  - Reqs: 7.10, X4.2

- [ ]* 7.9 Light shafts and extra props
  - High-quality only decorations.
  - Depends on: 7.3, 7.4, 7.5
  - Reqs: 7.11, X4.4, X4.7

---

## System 8: Exploration and Interaction

- [ ] 8.1 Interaction system
  - `InteractableDef` runtime, 10 Hz nearest-target test, HUD prompt and crosshair state, requirement checks, locked hint after 1 s, duration ring, 1.5x slowdown while Hunting.
  - Depends on: 7.2, 6.2, F4
  - Reqs: 8.1, 8.2, 8.3, 8.6, 8.8, 8.10

- [ ] 8.2 Item pickup, inventory HUD and consumed state
  - Pickup effects, one-line notices, persisted `once` handling.
  - Depends on: 8.1, 18.2
  - Reqs: 8.4, 8.7

- [ ] 8.3 Doors
  - Locked, unlocked and jammed doors, noise 8 m, quiet close by holding E, entity door opening hooks.
  - Depends on: 8.1
  - Reqs: 8.5

- [ ] 8.4 Reading overlay
  - Typed text overlay with click-to-skip, used by logs and terminals.
  - Depends on: 8.1, F6
  - Reqs: 8.9

- [ ] 8.5 Hiding system
  - Lockers, cabinets, vents, under desks. Entry noise, peek view with 40 degree arc, hold breath, exit block when the entity has line of sight within 3 m, `player:hidden` events.
  - Depends on: 8.1, 6.4
  - Reqs: 11.9, 11.15 (inputs), game-rules section 4

- [ ] 8.6 HUD
  - Stamina segments, flashlight battery, sanity glyph, crosshair, prompts, notices, `LOG ADDED` lines, HUD lie hook.
  - Depends on: 8.2, 4.2, 18.2
  - Reqs: 9.2, 4.3

---

## System 9: Investigation Journal

- [ ] 9.1 Clue data and journal store logic
  - `data/clues.ts` (initial Act I set), `lib/completion.ts`, evidence tag computation, `clue:collected` handling.
  - Depends on: 18.2, F4
  - Reqs: 9.2, 9.8, 15.8

- [ ] 9.2 Journal shell and Logs/Photos tabs
  - Open with Tab or J, releases pointer lock, new markers, read effects once, captions on photographs.
  - Depends on: 9.1, F7, 6.1
  - Reqs: 9.1, 9.3, 9.10

- [ ] 9.3 Players and Timeline tabs
  - 12 profiles locked/unlocked, timeline with `??:??`.
  - Depends on: 9.2
  - Reqs: 9.4, 9.5

- [ ] 9.4 Theory board and deductions
  - Link two clues, validate against `data/deductions.ts`, set flags, in-fiction rejection message without penalty.
  - Depends on: 9.2
  - Reqs: 9.6, 9.7

- [ ] 9.5 World continues while open, Assist pause
  - Ensure the simulation keeps running with the journal open and pauses only in Assist.
  - Depends on: 9.2, 18.3
  - Reqs: 9.9

- [ ]* 9.6 Dithered photos and jittered strings
  - Canvas dither for photos, jittered red-string rendering.
  - Depends on: 9.4
  - Reqs: 9.11, X4.8

---

## System 10: Puzzle System

- [ ] 10.1 Puzzle framework and host
  - `PuzzleDef`, `PuzzleHost`, lockout, persistence of partial progress, solve flow with `onSolve`, checkpoint and event, Esc to close.
  - Depends on: 8.1, 8.4, 18.5
  - Reqs: 10.1, 10.3, 10.8, 10.9, 10.11

- [ ] 10.2 Code lock puzzle
  - Pure validator, UI, 5-try 20 s lockout with noise.
  - Depends on: 10.1
  - Reqs: 10.2, 10.4

- [ ] 10.3 Frequency tuning puzzle
  - Dial UI with static to voice audio feedback, validator.
  - Depends on: 10.1, 14.3
  - Reqs: 10.2

- [ ] 10.4 Fuse routing puzzle
  - Grid, routing rules, short-circuit on wrong routing with noise and light dip.
  - Depends on: 10.1
  - Reqs: 10.2

- [ ] 10.5 Map and sequence puzzles
  - Floor-plan matching and door-order sequence validators and UIs.
  - Depends on: 10.1
  - Reqs: 10.2

- [ ] 10.6 Terminal puzzle and fake filesystem
  - Whitelisted commands, immutable fictional tree, login with in-game credentials only, password-like input warning per safety.md.
  - Depends on: 10.1
  - Reqs: 10.2, 10.6, X2.1

- [ ] 10.7 Hints
  - Timer-based hint tiers surfaced in the journal.
  - Depends on: 10.1, 9.2
  - Reqs: 10.5

- [ ] 10.8 Puzzle content
  - `data/puzzles.ts` full roster, clue wiring, at least one of each type.
  - Depends on: 10.2, 10.3, 10.4, 10.5, 10.6, 9.1
  - Reqs: 10.7, 10.10

---

## System 11: Enemy Intelligence

- [ ] 11.1 Perception functions
  - Pure `computeSight` (cone and range, shadow crouch), `computeLight`, noise overlap, proximity, awareness integration, analytic ray-box LOS.
  - Depends on: F3, 7.2
  - Reqs: 11.3, 11.4, 11.5

- [ ] 11.2 State machine
  - Pure `nextEntityState` with all 7 states, seeded RNG, thresholds 0.6 and 1.0.
  - Depends on: 11.1
  - Reqs: 11.1, 11.2, 11.6, 11.8

- [ ] 11.3 Navigation graph and movement
  - A* over `NavNode[]`, speed per state, door opening delay, no physics.
  - Depends on: 11.2, 8.3
  - Reqs: 11.7, 11.13

- [ ] 11.4 Search and hiding checks
  - Ordered hiding-spot checks, 0.35 chance, repeat-use penalty, hold-breath halving, stare beat hook.
  - Depends on: 11.3, 8.5
  - Reqs: 11.9

- [ ] 11.5 Catch, respawn and assist
  - Contact at 0.9 m, `fx.static` and `tvOff`, respawn, sanity loss, `LAG COMPENSATION` after 3 catches, Assist reductions, Act I no-lethal rule.
  - Depends on: 11.3, 18.5, 14.3, F6
  - Reqs: 11.10, 11.11, 11.12, 11.15, 11.16

- [ ] 11.6 Brain loop and tick rates
  - `EntityBrain` at 15 Hz with perception at 10 Hz, writes `EntityRuntime`, publishes `entity:state`.
  - Depends on: 11.4, 11.5
  - Reqs: 11.14

---

## System 12: Entity Manifestation

- [ ] 12.1 Procedural PLAYER_13 model
  - `buildHumanoid()`, dark material, blood name tag, 8 to 12 fps stepped animation with skip offsets, culling.
  - Depends on: 7.2
  - Reqs: 12.1, 12.4, 12.8

- [ ] 12.2 Actor and flashlight darkness rule
  - Actor bound to `EntityRuntime`, never fully lit by the flashlight, fade-in/out when `reduceFlashing`.
  - Depends on: 12.1, 11.6, 6.4
  - Reqs: 12.3, 12.11

- [ ] 12.3 Watching behavior
  - Stand at 15 to 30 m, vanish when looked at for 1.5 s or approached within 8 m.
  - Depends on: 12.2
  - Reqs: 12.2

- [ ] 12.4 Manifestation runner
  - The six manifestation types from data with per-zone anchors, `reflection` on designated surfaces.
  - Depends on: 12.2, 7.3
  - Reqs: 12.5, 12.6

- [ ] 12.5 Ghost avatars of the Twelve
  - Wireframe T-pose figures, floating names, lag jitter, `data/ghosts.ts` placements.
  - Depends on: 7.2
  - Reqs: 12.7

- [ ]* 12.6 Entity shader jitter and rim fringe
  - Vertex jitter and chromatic rim via `onBeforeCompile` on medium and high.
  - Depends on: 12.1
  - Reqs: 12.9, X4.3

- [ ]* 12.7 Stare camera pull
  - Two-second close stare during a hiding-spot check, off with `reduceMotion`.
  - Depends on: 11.4, 12.2
  - Reqs: 12.10, X4.10

---

## System 13: Environmental Horror Director

- [ ] 13.1 Director rules (pure)
  - Escalation level, tension budget, calm gaps (60 s and 25 s), hunt caps by act, Assist scaling, safe-event filter.
  - Depends on: F3, 11.2
  - Reqs: 13.1, 13.2, 13.3, 13.5, 13.9

- [ ] 13.2 Event definitions and runner
  - `data/events.ts` for the eight horror event types, `DirectorRunner` at 2 Hz, bus dispatch, puzzle-UI avoidance.
  - Depends on: 13.1, 8.3, 14.3
  - Reqs: 13.4, 13.5

- [ ] 13.3 World reactions
  - Light flicker (irregular, under flash limits), door slam, moved objects, monitor glitch, fog push in the world layer.
  - Depends on: 13.2, 7.3
  - Reqs: 13.4, X2.7

- [ ] 13.4 Sanity system
  - `sanity.ts` tiers 70, 40, 15, sanity loss and recovery rules, hallucination sets, `sanity:tier` event, fx scaling hooks.
  - Depends on: 13.2, 18.2
  - Reqs: 13.7

- [ ] 13.5 Scripted encounters
  - `data/encounters.ts` and override mechanism.
  - Depends on: 13.2, 11.6
  - Reqs: 13.6

- [ ] 13.6 Determinism and debug snapshot
  - Seeded RNG everywhere, dev-only director snapshot.
  - Depends on: 13.2
  - Reqs: 13.8, 13.10

- [ ]* 13.7 Dead-pixel session damage
  - Persistent small dead pixels linked to sanity within a session.
  - Depends on: 13.4, 7.7
  - Reqs: X4.6

---

## System 15: Story Progression

- [ ] 15.1 Story data and engine
  - `data/acts.ts` (acts, beats, gates, revelations R1 to R8), `StoryEngine`, once-only beats, `act:changed`, checkpointing.
  - Depends on: 18.5, F4, 5.1
  - Reqs: 15.1, 15.2, 15.3

- [ ] 15.2 Gates and act cards
  - Four gate checks from game-rules.md, `fadeDark` act cards, zone swap.
  - Depends on: 15.1, 7.6, F6
  - Reqs: 15.4, 15.2

- [ ] 15.3 Evidence, flags and decisions
  - Evidence tag selectors, axes (`trust`, `empathy`, `curiosity`, `fear`), decision recording for the six key decisions.
  - Depends on: 15.1, 9.1
  - Reqs: 15.7, 15.8

- [ ] 15.4 World state persistence
  - Persist picked items, solved puzzles, opened doors across act backtracking and reload.
  - Depends on: 15.1, 8.2, 10.1
  - Reqs: 15.6

- [ ] 15.5 Act I content
  - Hollow clues, chat scripts, relay and gate puzzles, first silhouette beat, first hide encounter, `relay_online` gate.
  - Depends on: 15.2, 10.8, 5.4, 12.4, 13.5, 7.3
  - Reqs: 15.1, 15.4 (Act I)

- [ ] 15.6 Act II content
  - Station Nine clues (Mara tape, FILL.D logs), fuse and map puzzles, keycard, elevator code, first chase, R3 to R5, redundant clue placement.
  - Depends on: 15.5, 7.4, 11.6
  - Reqs: 15.4, 15.5

- [ ] 15.7 Act III content
  - Underlevel clues, loop corridor and ghost choice `D_SPARE_GHOSTS`, terminal, R6 and R7, `console_access`.
  - Depends on: 15.6, 7.5, 12.5
  - Reqs: 15.4

- [ ] 15.8 Revelation order and dev jump tool
  - `requiresBeats` enforcement, dev-only act/beat jump command stripped in production.
  - Depends on: 15.1
  - Reqs: 15.9, 15.10

---

## System 16: Final Encounter

- [ ] 16.1 Finale state machine
  - `FinaleController` states `approach`, `confrontation`, `console`, `resolved`, scripted director mode.
  - Depends on: 15.7, 13.5
  - Reqs: 16.1, 16.2

- [ ] 16.2 Console terminal
  - Commands `help`, `status`, `RELEASE`, `REPLACE`, `DISCONNECT`, vague missing-evidence text, `ACCESS DENIED: INSUFFICIENT KEYS` loop.
  - Depends on: 16.1, 10.6
  - Reqs: 16.3, 16.4, 16.5

- [ ] 16.3 Console catches and fairness
  - Catch counter (max 3), REPLACE rule at `trust >= 2`, no perfect-play requirement, Esc always available, no strobe effects with `reduceFlashing`.
  - Depends on: 16.2, 11.5
  - Reqs: 16.6, 16.8, 16.9, 16.10

- [ ] 16.4 PLAYER_13 final sequence
  - Scripted `familiar` mood chat and manifestations leading to `E_YOU`.
  - Depends on: 16.1, 12.4, 5.3
  - Reqs: 16.2

- [ ] 16.5 Hand-off to endings
  - Record `D_FINAL_COMMAND`, save, emit `ending:resolved`.
  - Depends on: 16.2, 17.1
  - Reqs: 16.7

---

## System 17: Multiple Endings

- [ ] 17.1 Ending resolver (pure)
  - `resolveEnding` for all branches and the denied result, `lib/evidence.ts`.
  - Depends on: 15.3
  - Reqs: 17.1, 17.2, 17.3, 17.4

- [ ] 17.2 Ending sequences
  - `data/endings.ts` timelines for RELEASE, REPLACE, DISCONNECT (60 to 90 s each), non-gory, skippable on replay, Esc always works.
  - Depends on: 17.1, F6, 14.3
  - Reqs: 17.5, 17.9, 17.10

- [ ] 17.3 Credits and stats
  - Credits with play time, clue completion, decisions made, Return to Title in one click.
  - Depends on: 17.2
  - Reqs: 17.5, 17.10

- [ ] 17.4 Ending persistence and New Session
  - `endingsSeen`, glyphs in the menu, run reset that keeps meta, lobby variants from `data/lobbyVariants.ts`.
  - Depends on: 17.3, 2.3, 3.1
  - Reqs: 17.6, 17.7, 2.6

- [ ] 17.5 Foreshadowing audit
  - Ensure each ending's final lines have two earlier clues or chat lines (verified via the data validator tags).
  - Depends on: 17.2, 15.7
  - Reqs: 17.8

---

## System 19: Testing and Optimization

- [ ] 19.1 Pure-logic unit tests
  - Entity FSM and perception, director rules, puzzle validators, ending resolver, save migration and validation, corruption utility, handle validator, trigger evaluator, event bus and effects applier.
  - Depends on: 11.2, 13.1, 10.8, 17.1, 18.1, F4
  - Reqs: 19.1

- [ ] 19.2 Data integrity validator and test
  - `data/validate.ts` plus `npm run validate:data`: unique ids, valid references, reachable clues for every puzzle, revelation ordering, known triggers, foreshadowing rule.
  - Depends on: 15.8, 10.8, 17.5
  - Reqs: 19.2, 10.7, 15.10

- [ ] 19.3 Safety scanner test
  - Test that scans `src/` for forbidden APIs and patterns from safety.md.
  - Depends on: F1
  - Reqs: 19.3, X2

- [ ] 19.4 Component tests for the launcher, menu and lobby
  - Key flows with Testing Library.
  - Depends on: 3.3, 2.2
  - Reqs: 1.1, 2.4, 3.6

- [ ] 19.5 Performance monitor and warning
  - Rolling 5 s FPS average, `CLIENT PERFORMANCE WARNING` window, quality drop suggestion.
  - Depends on: 7.1, 18.3
  - Reqs: 19.8

- [ ] 19.6 Performance pass
  - Measure draw calls, triangles, bundle size and frame time on Medium, optimize instancing, lights, allocations and chunking to meet the targets.
  - Depends on: 15.7, 19.5
  - Reqs: 19.5, 19.6, 19.7

- [ ] 19.7 Debug overlay and playtest checklist
  - Dev-only overlay (backtick) and `docs/playtest.md` for fresh start, reload, each ending, reduced motion, reduced flashing, quality Low and Assist.
  - Depends on: 15.8, 13.6
  - Reqs: 19.9, 19.10

- [ ] 19.8 Final verification
  - Run `typecheck`, `lint`, `test`, `build`, full manual playthrough per ending, confirm no console errors, confirm the steering safety checklist.
  - Depends on: 19.1, 19.2, 19.3, 19.4, 19.6, 19.7, 17.4, 16.5
  - Reqs: 19.4, 19.11, X2

---

## Build waves (parallelizable order)

| Wave | Goal | Tasks |
|---|---|---|
| 0 | Foundation | F1, then F2 to F7 |
| 1 | Persistence and audio base | 18.1 to 18.5, 14.1 to 14.3 |
| 2 | **Vertical slice front end** | 1.1 to 1.3, 2.1 to 2.4, 3.1 to 3.3, 4.1 to 4.3, 5.1 to 5.4 |
| 3 | **Vertical slice 3D** | 6.1 to 6.5, 7.1 to 7.3, 8.1 to 8.6, 10.1 to 10.3, 11.1 to 11.6 (basic), 12.1 to 12.4 |
| 4 | Journal and director | 9.1 to 9.5, 13.1 to 13.6, 14.4, 14.5 |
| 5 | Act I complete | 15.1 to 15.5, 10.4 to 10.8 |
| 6 | Acts II and III | 7.4, 7.5, 7.6, 12.5, 15.6, 15.7, 15.8 |
| 7 | Ending | 16.1 to 16.5, 17.1 to 17.5 |
| 8 | Hardening | 19.1 to 19.8 |
| 9 | Optional enhancements | 7.7, 7.8, 7.9, 9.6, 12.6, 12.7, 13.7, 14.6 |

**Vertical slice checkpoint** (end of Wave 3): boot, menu, lobby with the 13/12 moment, Act I Hollow walkable, one hide, one chase-lite, the relay puzzle and chat working. Review with the user before starting Wave 4.

## Core vs optional summary

- **Core tasks:** every task without `*` (F1 to F7, systems 1 to 19).
- **Optional enhancements (`*`):** 7.7, 7.8, 7.9, 9.6, 12.6, 12.7, 13.7, 14.6. Each has a documented fallback and can be skipped without breaking any requirement marked [CORE].
