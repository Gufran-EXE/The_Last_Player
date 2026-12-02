# Requirements Document: THE LAST PLAYER

## Introduction

THE LAST PLAYER is a frontend-only, first-person psychological horror game that runs in a desktop browser. It simulates a corrupted, abandoned 2003-era multiplayer game client (DUSTLINE, Server 04). A thirteenth player, PLAYER_13, appears on a 12-slot server. The player investigates, solves puzzles, hides from the entity and chooses one of three endings.

This spec covers the complete game, split into 19 independent systems. It must be read together with the steering files (`product.md`, `tech.md`, `design.md`, `game-rules.md`, `narrative.md`, `safety.md`). Where this spec and `safety.md` conflict, `safety.md` wins.

### Scope tiers

- **[CORE]** is required for a shippable game. The full playthrough works with Core alone.
- **[ENHANCE]** is an optional visual or audio improvement. It must never be required for gameplay, must be gated by the quality setting, and must be removable without breaking Core.

### Glossary

- **Client**: the React application in the browser. There is no server.
- **Zone**: a 3D map area. One of `hollow`, `stationNine`, `underlevel`.
- **Clue**: a collectable piece of information (log, tape, photo, profile, item, note).
- **Flag**: a named value in the game store that records progress.
- **Checkpoint**: an auto-saved restore point.
- **Entity**: PLAYER_13 as a 3D actor and AI.
- **Director**: the pacing system that decides when the entity and environment act.
- **Effect**: a data-defined side effect (e.g. `addItem`, `setFlag`, `sanityDelta`) applied by `applyEffects()`.
- **Sanity**: a 0 to 100 value that drives visual, audio and UI distortion.
- **Quality preset**: `low`, `medium` or `high`.

---

## Requirements

### Requirement 1: Game Launcher and Boot Sequence [CORE]

**User Story:** As a player, I want the game to start with a believable old-client boot sequence and a content warning, so that I understand what I'm about to experience and the tone is set immediately.

#### Acceptance Criteria

1.1. WHEN the application loads for the first time THEN the Client SHALL display a content-warning screen listing psychological horror, flickering lights, loud sounds, and themes of loss and replaced identity, before any audio plays.
1.2. WHEN the player clicks the content-warning continue control THEN the Client SHALL unlock audio and advance to the boot sequence.
1.3. WHEN the boot sequence runs THEN the Client SHALL play the opening cinematic: black screen, faint power sound, green cursor, typed terminal log (`INITIALIZING GAME ENGINE...` through `LAST CONNECTION: 2,841 DAYS AGO`), a brief interface freeze, the `WARNING: UNREGISTERED PLAYER DETECTED.` line, a cut to black, and a slow logo reveal. The log and warning SHALL finish within 12 seconds and the whole cinematic SHALL last no more than 20 seconds.
1.3a. The cinematic SHALL use at most five corruption moments and four static bursts, keep static opacity at or below 0.3, and disable glitches, shake and animated static when `reduceMotion` or `reduceFlashing` is on.
1.3b. IF audio is still locked when the cinematic starts (returning player) THEN the Client SHALL stay black with a dim `PRESS ANY KEY` prompt until a gesture unlocks audio.
1.4. WHEN the player presses any key or clicks during the boot sequence THEN the Client SHALL allow skipping to the main menu.
1.5. IF a returning player has already accepted the content warning THEN the Client SHALL skip it and keep the boot sequence skippable from the first frame.
1.6. IF `prefers-reduced-motion` is set or `reduceMotion` is enabled THEN the Client SHALL use the `reduced` transition and no glitch or slice effects during boot.
1.7. WHEN the boot sequence completes THEN the Client SHALL transition to the main menu using the `tvOn` transition.
1.8. WHILE the boot sequence is shown THEN the Client SHALL NOT load the 3D bundle on the critical path (it MAY prefetch it after the first interactive frame).
1.9. The first interactive frame SHALL render with the initial JavaScript bundle under 250 KB gzipped.

---

### Requirement 2: Main Menu [CORE]

**User Story:** As a player, I want a main menu styled as a dead server browser, so that I can start, continue or configure the game in a way that already feels haunted.

#### Acceptance Criteria

2.1. WHEN the main menu is shown THEN the Client SHALL display a server-browser list with the single entry `Dustline Server 04`, a ping value, and a player count.
2.2. WHEN no save exists THEN the Client SHALL enable `[ CONNECT ]` (new game) and disable `[ CONTINUE ]`.
2.3. WHEN a save exists THEN the Client SHALL enable `[ CONTINUE ]` showing the act name and journal completion percentage.
2.4. WHEN the player selects `[ CONNECT ]` with an existing save THEN the Client SHALL require a one-click confirmation that starting a new game replaces the current progress.
2.5. WHEN the player selects Settings THEN the Client SHALL open the settings panel (Requirement 18).
2.6. WHEN endings have been seen THEN the menu SHALL show a glyph per seen ending and SHALL alter the server list subtly according to `endingsSeen` (see narrative.md).
2.7. The menu SHALL be fully keyboard operable with a visible focus style.
2.8. The menu SHALL show the footer `THE LAST PLAYER is a work of fiction. Nothing here accesses your device.`
2.9. WHEN the player selects Reset Progress THEN the Client SHALL require two confirmations and SHALL clear only keys in the `thelastplayer:` namespace.
2.10. WHERE the custom cursor is enabled THEN the Client SHALL use the pixel cursor with a `cursor: default` fallback.

---

### Requirement 3: Multiplayer Lobby [CORE]

**User Story:** As a player, I want a simulated lobby of the last 12 players with an impossible 13th slot, so that the central premise lands before gameplay begins.

#### Acceptance Criteria

3.1. WHEN the lobby opens THEN the Client SHALL list 12 greyed-out legacy players with handle, "last seen" in-fiction date, and a status of `OFFLINE`.
3.2. WHEN the lobby opens THEN the Client SHALL ask for a handle (letters, numbers, `_`, `-`; 1 to 16 characters; default `GUEST_04`) and show the line `HANDLE IS STORED ONLY IN THIS GAME'S SAVE.`
3.3. WHEN a valid handle is confirmed THEN the Client SHALL add the player to slot 12 and show `12/12`.
3.4. WHEN the lobby script reaches the impossible moment THEN the Client SHALL flip the count to `13/12`, show `ERR_SLOT_OVERFLOW (13/12)` inside a client-styled window, and reveal a 13th roster row for PLAYER_13.
3.5. WHEN PLAYER_13 appears THEN the Warden Voice announcer SHALL mispronounce or corrupt the handle at least once.
3.6. IF the handle contains disallowed characters THEN the Client SHALL reject it inline without any native dialog.
3.7. WHEN the lobby script has finished THEN the Client SHALL enable `[ JOIN GAME ]`, which transitions to Act I with the `glitchCut` transition.
3.8. The lobby script SHALL be skippable on replay and SHALL NOT repeat the full sequence once `flags.lobbySeen` is true (a short version is shown instead).
3.9. The lobby SHALL NOT display any real-world date, time, location or device information.

---

### Requirement 4: PLAYER_13 Appearance (Interface and Narrative Presence) [CORE]

**User Story:** As a player, I want PLAYER_13 to appear through the game's interface (roster, scoreboard, HUD, chat, model preview) before and beyond its 3D presence, so that the game itself feels haunted.

#### Acceptance Criteria

4.1. The Client SHALL define PLAYER_13's appearances as data (`data/appearances.ts`): `id`, surface (`lobbyRoster | scoreboard | hud | modelPreview | photo | chatName`), trigger, duration and a `sanityDelta`.
4.2. WHEN the lobby model preview is shown THEN the Client SHALL occasionally render a faint second silhouette behind the selected player model.
4.3. WHEN an HUD-lie event is triggered THEN the HUD SHALL display a scripted false value (e.g. a 14th slot, a wrong player count) for no more than 4 seconds and then revert.
4.4. WHEN a scoreboard is opened after Act I begins THEN the Client SHALL list PLAYER_13 with name tag in `blood`, ping `0`, and a score that changes between views.
4.5. WHEN a photograph is revealed after a flagged deduction THEN the Client SHALL add the figure of PLAYER_13 to the photograph (data-driven overlay).
4.6. WHERE PLAYER_13 is the author of a message THEN the Client SHALL render it in `blood` with corruption proportional to the current mood and threat level.
4.7. Every appearance SHALL be keyed to a flag or story beat and SHALL fire at most once unless flagged `repeatable`.
4.8. WHILE `reduceFlashing` is on THEN appearances SHALL replace flicker and glitch with a slow fade.

---

### Requirement 5: Simulated Multiplayer Chat [CORE]

**User Story:** As a player, I want a chat window with scripted players and PLAYER_13, and choices that matter, so that the abandoned multiplayer world feels alive and eerie.

#### Acceptance Criteria

5.1. The Client SHALL implement chat scripts as typed data: `id`, `trigger`, `lines[]`, `choices?`, `once`, `cooldown`, `priority`, `mood?`.
5.2. WHEN a trigger fires THEN the chat engine SHALL enqueue the script and play it with per-line typing delays, never overlapping another script.
5.3. WHEN a script has choices THEN the Client SHALL show 2 to 3 options selectable by mouse or number key, and SHALL record the result as a decision.
5.4. IF a timed choice expires THEN the Client SHALL record `ignored` as the decision.
5.5. WHILE the entity state is `Hunting` THEN the chat engine SHALL delay (not drop) non-critical scripts.
5.6. The chat engine SHALL start no more than one non-scripted script per 20 seconds.
5.7. WHEN PLAYER_13 speaks THEN its mood (`friendly | confused | threatening | familiar`) SHALL be derived from flags and sanity, not random choice.
5.8. WHEN a message arrives THEN the Client SHALL play `ui.ping` (or `ui.ping13` for PLAYER_13) and increment the unread count if the chat is collapsed.
5.9. PLAYER_13 messages SHALL reference only the typed handle, in-game choices and in-game events (see safety.md).
5.10. The chat log SHALL persist and be restored on load, up to the most recent 200 lines.
5.11. Subtitles SHALL be provided for any whispered or voiced chat line.

---

### Requirement 6: Player Character Controller [CORE]

**User Story:** As a player, I want responsive first-person movement and a flashlight, so that exploration feels tense and controllable.

#### Acceptance Criteria

6.1. WHEN the player presses W, A, S or D THEN the controller SHALL move the player relative to the view direction at the configured speeds (walk 2.4, sprint 4.6, crouch 1.2 m/s).
6.2. WHEN the mouse moves while pointer lock is active THEN the camera SHALL rotate with the configured sensitivity and pitch clamped to plus or minus 85 degrees.
6.3. WHEN the player holds Shift and has stamina above the threshold THEN the controller SHALL sprint and drain stamina at 22 per second, recovering at 14 per second after a 1.0 second delay.
6.4. WHEN the player toggles crouch THEN the camera height SHALL change between 1.7 and 1.0 m and the footstep noise radius SHALL reduce accordingly.
6.5. WHEN the player presses F THEN the flashlight SHALL toggle, drain battery at 0.9 per second, flicker under 20 and go out at 0.
6.6. WHEN the player collides with world colliders THEN the capsule SHALL slide along surfaces and SHALL NOT pass through them at frame rates of 20 fps or higher.
6.7. WHEN pointer lock is released (Esc, focus loss) THEN the Client SHALL open the pause menu and make the cursor visible.
6.8. WHILE a journal, puzzle UI, dialogue or hide transition is open THEN the controller SHALL ignore movement and look input.
6.9. The controller SHALL publish a noise event (radius by movement mode) to the event bus at each footstep.
6.10. The controller SHALL NOT allocate objects per frame in its update loop.
6.11. WHERE `reduceMotion` is on THEN head bob, FOV pinch and camera drift SHALL be disabled.

---

### Requirement 7: 3D Environment [CORE]

**User Story:** As a player, I want three distinct, atmospheric, fog-filled zones built entirely in code, so that the world feels like an abandoned game map without heavy assets.

#### Acceptance Criteria

7.1. The Client SHALL provide three zones (`hollow`, `stationNine`, `underlevel`) as lazily loaded R3F scenes.
7.2. WHEN a zone is mounted THEN it SHALL set exponential fog with the colour and density defined in the design system.
7.3. Every zone SHALL be built from primitives, procedural meshes and small generated textures (64 to 256 px, nearest filtered) with no external model files.
7.4. Repeated props (trees, fence posts, racks, lockers) SHALL use instancing.
7.5. Each zone SHALL declare a collider list (AABB), spawn points, checkpoints, hiding spots, interactables and entity navigation nodes in data.
7.6. WHILE a zone is active THEN no more than 4 real-time lights SHALL be active (flashlight plus at most 3 local lights), with other glow done through emissive materials.
7.7. WHEN a zone unmounts THEN geometries, materials and textures SHALL be disposed.
7.8. The Underlevel zone SHALL support a topology that loops or contradicts its map via teleport portals that are invisible to the player (cut-based, not physically impossible geometry).
7.9. The Client SHALL apply a quality preset that changes pixel ratio, shadow resolution, post-processing and prop density without altering gameplay-relevant geometry.
7.10. [ENHANCE] WHERE quality is Medium or High THEN the Client MAY apply a vertex-wobble / affine-shimmer shader on world materials.
7.11. [ENHANCE] WHERE quality is High THEN the Client MAY add volumetric-style light shafts and extra decorative props.

---

### Requirement 8: Exploration and Interaction [CORE]

**User Story:** As a player, I want to inspect, pick up and use objects through a clear prompt system, so that investigating the world is intuitive.

#### Acceptance Criteria

8.1. WHEN the player looks at an interactable within 2.2 m THEN the HUD SHALL show the prompt `[E] <VERB> > <LABEL>` and change the crosshair to the interactable state.
8.2. WHEN the player presses E on an interactable whose requirements are met THEN the system SHALL run its effects via `applyEffects()` in order.
8.3. IF the requirement is unmet THEN the prompt SHALL show `[E] LOCKED` and, after 1 second, a hint reason.
8.4. WHEN the player picks up an item THEN the inventory store SHALL add it and the HUD SHALL show a one-line notice.
8.5. WHEN a door is opened THEN a noise event of radius 8 m SHALL be emitted, halved when the player holds E to close quietly.
8.6. WHEN the entity is `Hunting` THEN interaction durations SHALL be 1.5 times longer.
8.7. Interactables SHALL be defined as data (`InteractableDef`) with unique ids, and `once` interactables SHALL not trigger twice (persisted).
8.8. The raycast for interaction SHALL run at most 10 times per second.
8.9. WHEN a `read` interactable is used THEN the Client SHALL open a reading overlay with `typeIn` text that is skippable on click.
8.10. The Client SHALL support the interactable kinds `inspect`, `pickup`, `use`, `read`, `hide`, `puzzle` and `talk`.

---

### Requirement 9: Investigation Journal [CORE]

**User Story:** As a player, I want a journal where I can review clues and connect them, so that I can solve the mystery by deduction.

#### Acceptance Criteria

9.1. WHEN the player presses Tab or J THEN the Client SHALL open the journal with tabs: Logs, Photos, Players, Timeline, Theory, and release pointer lock.
9.2. WHEN a clue is collected THEN the journal SHALL mark it `new`, and the HUD SHALL show `LOG ADDED: <title>`.
9.3. WHEN a clue is opened THEN it SHALL be marked read and its read effects SHALL be applied once.
9.4. The Players tab SHALL show 12 profiles, locked until the related clue is found, with their tagline and ghost-avatar status.
9.5. The Timeline tab SHALL list known events in chronological order and `??:??` for unknown events.
9.6. WHEN the player links two clues on the Theory board AND the pair is a valid deduction THEN the Client SHALL record the deduction, set its flag and show a short confirmation.
9.7. IF a link is not a valid deduction THEN the Client SHALL reject it with an in-fiction message and no penalty.
9.8. The journal SHALL show a completion percentage equal to collected important clues divided by the total important clues.
9.9. WHILE the journal is open THEN the entity and world SHALL continue to simulate (the journal does not pause the world, to preserve tension), except when Assist mode pauses it.
9.10. The journal SHALL be fully keyboard navigable and its photographs SHALL have text captions.
9.11. [ENHANCE] The Theory board MAY render jittered red-string lines and dithered photographs.

---

### Requirement 10: Puzzle System [CORE]

**User Story:** As a player, I want solvable environmental puzzles built from clues I find, so that progress is earned by investigation.

#### Acceptance Criteria

10.1. The Client SHALL define puzzles as data (`PuzzleDef`) with `id`, `type`, `zone`, `requires`, `clueIds`, `solution`, `onSolve` and 3 hint tiers.
10.2. The Client SHALL implement the puzzle types `code`, `fuse`, `frequency`, `map`, `sequence` and `terminal`, each with a pure validator.
10.3. WHEN a puzzle is solved THEN the Client SHALL apply `onSolve`, persist the solved state, create a checkpoint and emit `puzzle:solved`.
10.4. WHEN 5 wrong code attempts occur THEN the puzzle SHALL lock for 20 seconds and emit a noise event.
10.5. WHEN the player has been stuck for 3, 6 and 9 minutes THEN hint tiers 1, 2 and 3 SHALL become available in the journal.
10.6. The terminal puzzle SHALL accept only the commands `help`, `ls`, `read`, `login`, `connect` against a fictional in-memory filesystem and SHALL NOT read any real data.
10.7. Every puzzle SHALL be solvable using only clues obtainable in-game, verified by a data validation that checks every `clueIds` entry exists and is reachable.
10.8. WHILE a puzzle UI is open THEN the world SHALL continue to simulate and the director SHALL avoid starting `Hunting` unless the encounter is scripted.
10.9. Partial puzzle progress (attempts, placed fuses, dial position) SHALL persist.
10.10. The game SHALL ship with at least one puzzle of each type across the three zones.
10.11. Puzzle UI SHALL be keyboard operable and Esc SHALL close it without losing progress.

---

### Requirement 11: Enemy Intelligence [CORE]

**User Story:** As a player, I want PLAYER_13 to behave like a predictable but frightening hunter that I can outsmart, so that survival feels fair and tense.

#### Acceptance Criteria

11.1. The entity SHALL implement the states `Dormant`, `Unseen`, `Watching`, `Stalking`, `Hunting`, `Searching` and `Retreating`.
11.2. The transition logic SHALL be a pure function `nextEntityState(state, perception, director)` that is deterministic for identical inputs and seeded RNG.
11.3. WHEN the player is within 18 m, inside the 100 degree view cone, and unobstructed THEN perception SHALL count it as `sight`. Crouching in shadow SHALL reduce range to 9 m.
11.4. WHEN the flashlight is on and the player is within 30 m with line of sight THEN perception SHALL count it as `light`.
11.5. WHEN a noise event overlaps the entity's hearing THEN the entity SHALL be alerted to the noise position, not the player.
11.6. WHEN awareness is above 0.6 while Stalking THEN the entity MAY transition to Hunting, and above 1.0 it SHALL.
11.7. WHILE Hunting THEN the entity SHALL move at 3.6 m/s along a navigation graph toward the last known position, and SHALL NOT pass through closed doors (it opens them, noisily, after 1.0 second).
11.8. WHEN the player breaks line of sight for 4 seconds THEN the entity SHALL transition to Searching.
11.9. WHEN Searching THEN the entity SHALL check hiding spots near the last known position in order with a check chance of 0.35 (plus 0.25 for repeated use within 90 seconds); holding breath SHALL halve the chance.
11.10. WHEN the entity is within 0.9 m while Hunting THEN the player SHALL be caught: the Client SHALL play `fx.static` and `tvOff`, respawn the player at the last checkpoint, set the entity to `Retreating` and apply a sanity loss of 10.
11.11. After 3 catches in one area THEN the Client SHALL reduce entity speed by 10% and surface a hiding-spot hint labelled `LAG COMPENSATION`.
11.12. The entity SHALL NOT be killable, stunnable or blockable except by doors.
11.13. Navigation SHALL use a hand-authored node graph per zone and SHALL NOT require a physics engine.
11.14. The AI SHALL update at no more than 15 Hz and perception at no more than 10 Hz.
11.15. WHERE Assist mode is on THEN the entity speed SHALL be reduced by 20% and check chance by 0.1.
11.16. Act I SHALL contain no lethal catch.

---

### Requirement 12: Entity Manifestation [CORE with ENHANCE]

**User Story:** As a player, I want PLAYER_13 to appear in the 3D world as a distorted, unsettling silhouette in dread-building ways, so that every sighting is memorable.

#### Acceptance Criteria

12.1. [CORE] The entity SHALL be a procedural humanoid with stretched proportions, no face and a `blood` name tag visible only at close range.
12.2. [CORE] WHEN in the `Watching` state THEN the entity SHALL stand still at 15 to 30 m facing the player and SHALL vanish if looked at directly for 1.5 seconds or approached within 8 m.
12.3. [CORE] The entity SHALL never be fully lit by the flashlight. WHERE the flashlight cone hits it THEN its material SHALL stay dark with only a rim.
12.4. [CORE] The entity animation SHALL step at 8 to 12 fps with occasional positional skips of 0.2 to 0.5 m.
12.5. [CORE] The Client SHALL provide manifestation types as data: `silhouetteDistant`, `reflection`, `behindDoor`, `ceilingCorner`, `ghostChairSwap`, `nameTagOnly`.
12.6. [CORE] WHEN a `reflection` manifestation triggers THEN the entity SHALL appear in a designated dark monitor or window surface in the zone.
12.7. [CORE] WHEN ghost avatars of the Twelve are shown THEN they SHALL be translucent wireframe T-pose figures with floating names, lag jitter, and no ability to harm the player.
12.8. [CORE] The entity SHALL be culled when beyond fog visibility and SHALL be rendered by a single draw call group.
12.9. [ENHANCE] The entity MAY use a vertex-shader jitter and a chromatic rim light on Medium or High.
12.10. [ENHANCE] The entity MAY have a close-range 2-second "stare" camera pull during a hiding-spot check (disabled by `reduceMotion`).
12.11. WHERE `reduceFlashing` is on THEN appearance and disappearance SHALL use a 300 ms fade instead of instant pops.

---

### Requirement 13: Environmental Horror Director [CORE]

**User Story:** As a player, I want the environment to react in measured, escalating ways, so that tension builds and releases like in a crafted horror game.

#### Acceptance Criteria

13.1. The director SHALL maintain an escalation level 0 to 4 and a tension budget, both derived from act progress, flags, sanity and recent encounters.
13.2. WHEN the player has just escaped a Hunting encounter THEN the director SHALL enforce a calm gap of at least 60 seconds before any further Hunting and 25 seconds after any sighting.
13.3. The director SHALL cap Hunting encounters at one per 3 minutes in Act I, 2.5 minutes in Act II and 2 minutes in Act III.
13.4. The director SHALL schedule environmental events as data: `lightFlicker`, `doorSlam`, `distantFootsteps`, `radioStatic`, `objectMoved`, `monitorGlitch`, `whisper`, `fogPush`.
13.5. WHEN an event is scheduled THEN the director SHALL verify it respects the calm gaps, the photosensitivity limits (max 3 flashes per second, no large-area flips) and the player not being in a puzzle UI.
13.6. Scripted encounters in `data/encounters.ts` SHALL override director randomness and SHALL be tagged `scripted`.
13.7. WHEN sanity falls below the tier thresholds (70, 40, 15) THEN the director SHALL add the matching hallucination set (false footsteps, whispered handle, HUD lies, dead-pixel damage).
13.8. All director randomness SHALL use the seeded RNG so that behavior is reproducible in tests.
13.9. WHERE Assist mode is on THEN the director SHALL halve event density and extend calm gaps by 50%.
13.10. The director SHALL expose a debug snapshot (level, budget, next event) in the dev overlay only.

---

### Requirement 14: Audio and Sound Design [CORE with ENHANCE]

**User Story:** As a player, I want atmospheric sound that reacts to the world, so that dread comes through sound as much as through visuals.

#### Acceptance Criteria

14.1. [CORE] All audio SHALL go through a single `AudioManager` with buses `master`, `ambience`, `sfx`, `ui` and `voice`.
14.2. [CORE] The Client SHALL synthesize all launch sounds via the Web Audio API and play them through Howler, with a registry that allows replacing a synthesized sound by an authored file URL.
14.3. [CORE] WHEN the content warning is accepted THEN audio SHALL unlock; before that no audio SHALL play.
14.4. [CORE] The master bus SHALL include a limiter such that no sound exceeds -6 dBFS peak, and the default master volume SHALL be 70%.
14.5. [CORE] Ambience SHALL crossfade by zone and by entity threat level within 1.5 seconds.
14.6. [CORE] WHEN the entity is within 25 m THEN `ent.near` SHALL play with gain increasing by proximity.
14.7. [CORE] Interface sounds (`ui.hover`, `ui.click`, `ui.deny`, `ui.type`, `ui.window`, `ui.ping`, `ui.ping13`) SHALL be provided.
14.8. [CORE] Stingers SHALL use at least a 15 ms attack, occur at most once per major beat and SHALL be suppressed for 20 seconds after another stinger.
14.9. [CORE] The Client SHALL provide independent sliders for master, ambience, sfx and voice, and a Subtitles toggle.
14.10. [CORE] Spatial sounds SHALL use a distance-gain and stereo-pan model driven by the listener position published at 10 Hz.
14.11. [ENHANCE] The Client MAY add a low-pass muffling effect when the player is hidden and a heartbeat that follows awareness.
14.12. [ENHANCE] The Client MAY add convolution reverb per zone on Medium or High.
14.13. Muting SHALL take effect immediately and persist.

---

### Requirement 15: Story Progression [CORE]

**User Story:** As a player, I want a coherent act structure in which the mystery unfolds in order, so that revelations land with impact.

#### Acceptance Criteria

15.1. The Client SHALL define acts, beats, gates and revelations as data (`data/acts.ts`) following narrative.md (R1 to R8).
15.2. WHEN a gate's requirements are met THEN the Client SHALL unlock the transition, create a checkpoint and run the corresponding `fadeDark` act card.
15.3. WHEN a beat's trigger fires THEN it SHALL run once, apply its effects and persist that it fired.
15.4. The Client SHALL enforce the gates: Lobby to Act I (handle plus intro), Hollow to Station Nine (`relay_online`), Station Nine to Underlevel (server-room keycard, elevator code, first chase survived), Underlevel to Finale (`console_access`).
15.5. IF the player misses a required clue THEN the game SHALL provide a redundant copy later in the same or next zone.
15.6. WHEN the player returns to a previous area in the same act THEN the world state (picked items, solved puzzles, opened doors) SHALL be preserved.
15.7. The Client SHALL track `flags` and `decisions` in `useGameStore` and SHALL expose helper selectors for evidence tags.
15.8. The Client SHALL track the evidence tags `E_ORIGIN`, `E_SHUTDOWN`, `E_SLOT13`, `E_TESTER`, `E_YOU`, `E_RELEASE_KEY`.
15.9. A debug-only command SHALL allow jumping to any act or beat in dev builds (stripped from production).
15.10. The Client SHALL ensure that no revelation (R-numbered) is shown before its prerequisite revelations.

---

### Requirement 16: Final Encounter [CORE]

**User Story:** As a player, I want a climactic, scripted final sequence at the console, so that the story's decision is dramatic and earned.

#### Acceptance Criteria

16.1. WHEN the player reaches the Console room with `console_access` THEN the Client SHALL start the final encounter and set the director to a scripted mode.
16.2. WHILE the final encounter runs THEN PLAYER_13 SHALL appear in a scripted sequence of chat lines and manifestations, culminating in the `familiar` mood revealing `E_YOU` if the evidence is collected.
16.3. The final console SHALL accept the commands `RELEASE`, `REPLACE`, `DISCONNECT`, plus `help` and `status`.
16.4. WHEN `status` is entered THEN the console SHALL show the evidence categories as present or missing with vague text and no explicit solution.
16.5. IF `RELEASE` is entered and the evidence requirements are not met THEN the console SHALL respond with `ACCESS DENIED: INSUFFICIENT KEYS` and let the player choose again.
16.6. WHILE the final encounter runs THEN the entity SHALL be able to catch the player at the console no more than 3 times, after which the encounter SHALL resolve to `REPLACE` only if `trust >= 2`, otherwise it SHALL let the player continue at the console without further catches.
16.7. WHEN a final command is accepted THEN the Client SHALL record `D_FINAL_COMMAND`, save, and hand over to the ending resolver.
16.8. The Esc pause menu SHALL remain available at all times during the final encounter.
16.9. The final encounter SHALL be completable by every player with no requirement of perfect play.
16.10. WHERE `reduceFlashing` is on THEN the finale SHALL avoid any strobe-style effects and use slow fades.

---

### Requirement 17: Multiple Endings [CORE]

**User Story:** As a player, I want three different endings that reflect my choices and the evidence I gathered, so that my investigation matters.

#### Acceptance Criteria

17.1. The ending resolver SHALL be a pure function of flags, evidence, decisions and axes and SHALL return one of `END_RELEASE`, `END_REPLACE`, `END_DISCONNECT`.
17.2. WHEN `D_FINAL_COMMAND = RELEASE` AND evidence `E_ORIGIN`, `E_SLOT13`, `E_TESTER`, `E_YOU`, `E_RELEASE_KEY` are all collected AND `empathy >= 2` THEN the resolver SHALL return `END_RELEASE`.
17.3. WHEN `D_FINAL_COMMAND = REPLACE`, or the player is caught three times at the console while `trust >= 2` THEN the resolver SHALL return `END_REPLACE`.
17.4. WHEN `D_FINAL_COMMAND = DISCONNECT` or the in-world exit shortcut is taken THEN the resolver SHALL return `END_DISCONNECT`.
17.5. Each ending SHALL play a scripted sequence of 60 to 90 seconds, then a credits screen with stats (play time, clue completion, decisions made).
17.6. WHEN an ending is completed THEN the Client SHALL add it to `endingsSeen` and show its glyph in the main menu.
17.7. WHEN the player chooses `New Session` after an ending THEN flags SHALL reset, `endingsSeen` SHALL persist, and the lobby SHALL change subtly per narrative.md.
17.8. Each ending's final lines SHALL be foreshadowed by at least two earlier clues or chat lines.
17.9. Endings SHALL contain no on-screen gore or harm to any character (see safety.md).
17.10. `Return to Title` SHALL be reachable in one click from the credits and the ending SHALL be skippable after first viewing.

---

### Requirement 18: Save and Settings [CORE]

**User Story:** As a player, I want my progress saved automatically and my settings respected, so that I can play across sessions and tune the experience for comfort.

#### Acceptance Criteria

18.1. The Client SHALL persist game, inventory, journal, sanity, settings and chat stores to localStorage under `thelastplayer:v1:*` with a version number and migrate function per store.
18.2. WHEN a checkpoint is created THEN the Client SHALL save within 500 ms (debounced), and ALSO save on `visibilitychange` to hidden.
18.3. IF localStorage is unavailable or full THEN the Client SHALL continue in memory and show `progress will not be saved` in the pause menu without crashing.
18.4. IF saved data fails validation THEN the Client SHALL move it to `thelastplayer:corrupt:<timestamp>`, start fresh and show an in-fiction notice.
18.5. The Settings SHALL include: master/ambience/sfx/voice volume, mouse sensitivity, invert-Y, FOV (60 to 100), quality preset, UI scale (80% to 150%), subtitles, reduce motion, reduce flashing, Assist mode and key hints.
18.6. WHEN `prefers-reduced-motion` is set and no stored preference exists THEN `reduceMotion` SHALL default to on.
18.7. Settings SHALL apply immediately and SHALL be available from the main menu and the pause menu.
18.8. The save SHALL contain only game data and the player-typed handle, and SHALL NOT include any device or environment information.
18.9. The pause menu SHALL provide Resume, Settings, Save, Return to Title and the fiction footer.
18.10. Reset SHALL require two confirmations and clear only the `thelastplayer:` namespace.
18.11. WHEN a save from an older version is loaded THEN the migration SHALL run without data loss for supported versions.

---

### Requirement 19: Testing and Optimization [CORE]

**User Story:** As the developer, I want automated tests for the logic and measurable performance targets, so that the game is stable and smooth on a mid-range laptop.

#### Acceptance Criteria

19.1. The project SHALL include Vitest unit tests for: the entity state machine, perception, the director's gap and cap rules, puzzle validators, the ending resolver, save migration and validation, the text-corruption utility, the event bus and the effects applier.
19.2. The project SHALL include a data-integrity test that validates all content: unique ids, existing references, reachable clues for every puzzle, no revelation ordering violations, and every chat script's trigger being known.
19.3. The project SHALL include a safety test that scans source files for the forbidden APIs listed in safety.md (`getUserMedia`, `geolocation`, `alert(`, `beforeunload`, `showOpenFilePicker`, `Notification`, `window.open`, etc.) and fails when found.
19.4. `npm run typecheck`, `npm run lint`, `npm test` and `npm run build` SHALL pass with no errors.
19.5. The game SHALL average at least 60 fps at the Medium preset on an integrated-GPU laptop at 1080p, and SHALL not drop below 30 fps during a chase.
19.6. The scene SHALL stay under 1000 draw calls and 150k visible triangles.
19.7. The initial bundle SHALL be under 250 KB gzipped and the 3D chunk SHALL load lazily.
19.8. IF the average FPS stays under 40 for 5 seconds THEN the Client SHALL offer, in fiction (`CLIENT PERFORMANCE WARNING`), to lower the quality preset.
19.9. The project SHALL include a manual playtest checklist (`docs/playtest.md`) that covers a fresh start, a mid-act reload, each ending, reduced motion, reduced flashing, quality Low and Assist mode.
19.10. A dev-only debug overlay (backtick) SHALL show FPS, state, entity state, flags and director data, and SHALL be excluded from production.
19.11. A full playthrough on the Medium preset SHALL produce no console errors or warnings that originate from the game's own code.

---

## Cross-Cutting Requirements

### Requirement X1: Frontend-Only Architecture [CORE]

1. The Client SHALL be a static site and SHALL make no network requests at runtime other than loading its own bundled assets.
2. The Client SHALL include no backend, database, authentication, analytics, telemetry or external AI API.
3. All multiplayer, AI, surveillance and server behavior SHALL be scripted simulation in the Client.
4. Fonts and assets SHALL be bundled locally.

### Requirement X2: Safety and Fiction Boundary [CORE]

1. The Client SHALL NOT use camera, microphone, filesystem, location, sensors, clipboard, notifications or device fingerprinting APIs.
2. The Client SHALL NOT use native `alert`, `confirm` or `prompt`, `beforeunload` traps, popups or navigation hijacking.
3. All simulated system messages SHALL appear inside the game's own UI frame and SHALL NOT imitate the operating system or browser.
4. PLAYER_13 SHALL only reference the typed handle, in-game choices and in-game events.
5. The Client SHALL NOT display the real date, time, location or device information.
6. Esc SHALL always reach the pause menu and its Settings and Return to Title controls.
7. The Client SHALL honour `reduceMotion` and `reduceFlashing`, with no more than 3 flashes per second and no full-screen white or saturated red flashes.

### Requirement X3: Accessibility and Comfort [CORE]

1. All DOM UI SHALL be keyboard operable with visible focus.
2. Body text SHALL meet a 4.5:1 contrast ratio.
3. UI scale SHALL be adjustable from 80% to 150%.
4. Subtitles SHALL cover all voiced or whispered content.
5. Assist mode SHALL be available at any time and SHALL NOT change which endings are reachable.

### Requirement X4: Optional Visual Enhancements [ENHANCE]

The following are optional and SHALL be gated by quality preset and removable without changing gameplay:

1. Post-processing: chromatic aberration, bloom, barrel distortion (3D).
2. Vertex-wobble shader for world materials.
3. Entity shader jitter and rim chromatic fringe.
4. Volumetric-style light shafts.
5. Convolution reverb per zone.
6. Dead-pixel damage persisting across a session.
7. Extra decorative props at High.
8. Jittered theory-board strings and dithered photographs.
9. Heartbeat and hidden low-pass audio effects.
10. A close-range entity "stare" camera pull.
