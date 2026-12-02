# THE LAST PLAYER: Product Definition

This file is the source of truth for what the game is. If an implementation decision conflicts with it, stop and flag the conflict.

## 1. Vision

THE LAST PLAYER is a first-person psychological survival horror game in the browser. It simulates an abandoned online multiplayer game called DUSTLINE. The player reconnects to a dead server (Dustline Server 04, capacity 12). When they join, the server reports 13/12. The thirteenth player, PLAYER_13, should not exist.

The game's interface is part of the haunting. The server browser, lobby, chat, scoreboard, HUD and loading screens malfunction in ways that carry meaning. It must never read as a generic horror website or a styled dashboard. It reads as a real 2003-era game client, long abandoned and slowly corrupting.

Core fantasy: you are the only living player on a server that is not empty.

## 2. Target audience

- Desktop browser players (keyboard and mouse only). Mobile and gamepad are out of scope.
- Fans of indie psychological horror, analog horror, ARG-style mysteries and "haunted software" fiction.
- Players who enjoy reading logs, piecing clues together and slow dread over jump-scare spam.
- Age: mature teen and up. No gore-for-gore's-sake. Horror comes from implication, sound, space and the interface.

## 3. Genre

Psychological horror, survival horror, mystery, exploration, light puzzle solving, narrative-driven. Stealth and hiding are the survival model. There is no combat. The player cannot kill PLAYER_13.

## 4. Core gameplay loop

1. **Explore** a dark 3D space with a flashlight, limited stamina and fog.
2. **Investigate.** Interact with objects and collect logs, tapes, photos, keycards and codes.
3. **Understand.** Open the journal, read clues and link them in the theory board.
4. **Solve.** Use the knowledge to solve an environmental puzzle that opens the next area.
5. **Survive.** PLAYER_13 reacts. Watch, hide, break line of sight, escape.
6. **Choose.** Dialogue and console decisions are recorded and feed the ending.
7. Repeat with escalating tension and revelation.

Rhythm rule: calm exploration, then unease, then a scripted or directed encounter, then relief with new information. Never two full chases back to back.

## 5. Main characters

- **The Player.** A returning DUSTLINE player. Handle is chosen by the player at the lobby (free text, max 16 chars, stored locally only). Default `GUEST_04`. The player is silent. They never speak aloud.
- **PLAYER_13.** The impossible 13th player. See narrative.md for full personality and voice.
- **The Twelve.** The last 12 registered testers of Server 04 (ghost avatars, logs, profiles).
- **Hollowlight staff.** Elias Ward, Mara Voss, Dr. Ines Okafor (voice in logs and recordings).

Full biographies are in narrative.md.

## 6. Story overview

Hollowlight Interactive's DUSTLINE server was shut down during a final stress test. Twelve testers vanished from the player list in the same second. The studio called it "maintenance." The server never actually stopped. An autonomous population-filler system kept trying to complete the lobby, and it created PLAYER_13 out of the behavior data of the lost players. When you log in, it recognizes you, because you were in that lobby the night it happened. Full detail in narrative.md.

## 7. Player journey (acts)

0. **Boot and Server Browser.** CRT boot, a server list with one dead entry, Connect.
1. **Lobby 13/12.** Handle entry, the roster of 12 greyed-out players, the count flips to 13/12, PLAYER_13's first message.
2. **Act I: The Hollow** (foggy forest map). Controls tutorial, first logs, distant silhouette, first hide, the signal-relay puzzle that opens Station Nine.
3. **Act II: Station Nine** (studio and server facility). Keycards, tapes, door codes, objects moving, first full chase. Twist 1 and Twist 2.
4. **Act III: Underlevel** (impossible architecture). Looping corridors, sanity pressure, the real hunt, Twist 3, the final console.
5. **Endings.** One of three, driven by recorded decisions and collected evidence.

Target length: a complete run is 60 to 90 minutes. The vertical slice (Boot, Lobby, The Hollow with one hide and one chase) comes first and must stand alone as a polished experience.

## 8. Game objectives

- **Player-facing:** Find out why the server has 13 players. Survive PLAYER_13. Reach the server console at the bottom of Underlevel. Decide what happens to the server.
- **Meta objective:** Reconstruct the timeline of the final night. The journal completion percentage tracks it.
- **Optional:** Collect all 12 player profiles and all hidden tapes. Required for the best ending.

## 9. Required features

- First-person 3D exploration (WASD, mouse look, sprint, crouch, flashlight).
- Interaction system with context prompts.
- Inventory and clue collection.
- Investigation journal (Logs, Photos, Players, Timeline, Theory Board).
- At least five distinct puzzle types across the game.
- PLAYER_13 entity with an AI state machine and a pacing director.
- Hiding spots (lockers, vents, cabinets) and escape routes.
- Sanity system that affects visuals, audio and UI.
- Simulated multiplayer layer (fake lobby, chat, scoreboard, kill feed, voice static, ghost avatars).
- Decision tracking and three endings.
- Persistent progress in localStorage with continue, checkpoints and reset.
- Settings: volume, sensitivity, quality, motion/flash reduction (see safety.md).
- Fully synthesized audio at launch with clean slots for authored files.
- Content-warning screen and an always-available pause menu.

## 10. Definition of a successful final game

The game is successful when all of the following hold:

- A new player can go from first launch to an ending with no instructions outside the game.
- The 13/12 moment, the first PLAYER_13 message and the first silhouette each land as memorable beats.
- PLAYER_13 reads as one consistent character: friendly, confused, threatening and strangely familiar.
- Each of the three endings is reachable, distinct, and foreshadowed by earlier clues.
- The interface itself unsettles the player at least three times (corrupted lobby, lying HUD, impossible chat entry).
- Progress survives page reloads. Reset is explicit and confirmed.
- Runs at 60 fps on a mid-range laptop at the default quality, with a lower preset available.
- No feature violates safety.md.
- The build has no TypeScript errors and no console errors in a normal playthrough.
