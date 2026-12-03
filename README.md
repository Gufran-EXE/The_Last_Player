# THE LAST PLAYER

A first-person psychological horror game that runs entirely in the browser.

You reconnect to **Dustline Server 04**, the last community server of a dead 2001 co-op game. It holds 12 players. When you join, it says **13/12**.

The thirteenth player, PLAYER_13, should not exist.

> THE LAST PLAYER is a work of fiction. Nothing here accesses your device. No camera, no microphone, no files, no location, no network. Every "server", "player" and "message" is scripted inside the game.

**Play online:** https://the-last-player-silk.vercel.app/

Kiroween 2026 entry (Costume Contest). The submission write-up, including how Kiro was used, is in [SUBMISSION.md](SUBMISSION.md). Licensed under [MIT](LICENSE).

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
```

Desktop browser with keyboard and mouse. WebGL required.

## Controls

| Key | Action |
| --- | --- |
| Click | Capture the mouse |
| W A S D | Move |
| Mouse | Look |
| Shift | Sprint |
| C or Ctrl | Crouch |
| F | Flashlight |
| E | Use, read, hide, leave a hiding spot |
| Space | Hold breath while hidden |
| J or Tab | Journal (logs, players, evidence, hints) |
| 1 2 3 | Answer chat |
| Esc | Pause (always) |

## What's in it

- **Opening.** A CRT boot cinematic, then a launcher that looks like a forgotten 2003 game client.
- **The lobby.** Twelve empty slots. Then the room goes quiet, the count breaks, and PLAYER_13 joins. You can't kick it, because it's the host.
- **Act I, The Hollow.** A foggy access road and a dead radio relay. The first silhouette, and the first time you hide.
- **Act II, Station Nine.** The studio's server annex. A keycard, a researcher's log, Mara's final tape, the server log and a real chase. The lift code is hidden in the story.
- **Act III, Underlevel.** A cut map whose corridor loops, four ghosts of the missing players, and a terminal that already logged every choice you made.
- **Three endings.** RELEASE, REPLACE and DISCONNECT. Which ones you can reach depends on the evidence you found and how you treated the twelve.

## Comfort and safety

These are in Settings, available from the title screen and the pause menu:
- **Reduce motion.** Turns off shake, distortion and glitch transitions.
- **Reduce flashing.** Turns off flicker and static bursts. Flicker never goes above 3 flashes a second either way.
- **Assist mode.** PLAYER_13 is slower and acts less often. All three endings stay available.
- **Field of view, sensitivity, invert Y and text size.**
- **Volume sliders.** Master volume starts at 70%, and a limiter sits on the output.

There's also a content warning before anything plays.

## How it is built

- **Stack.** Vite, React, TypeScript (strict), Tailwind CSS, Framer Motion, Zustand, Three.js, React Three Fiber and Howler.js. There's no backend.
- **Almost no assets.** Every sound effect is synthesized at launch and every 3D model is built from code. The one exception is the in-game music loop: "Haunted House Ambience" by placidplace, from Pixabay, used under the Pixabay Content License.
- **Story as data.** The story lives in `src/data/`: clues, chat scripts, puzzles, zones and endings.
- **Pure game logic.** The rules are plain TypeScript functions, so they're unit-tested without rendering. That covers the enemy state machine, perception, pathfinding, pacing, puzzle validators and the ending resolver.
- **Spec-driven.** The design came from Kiro steering files and a spec in `.kiro/`.

```bash
npm run typecheck
npm run lint
npm test           # unit tests, including a scan for forbidden browser APIs
npm run build
npm run e2e        # real-browser tests, including a full playthrough to the true ending
```

## Spoiler-free hints

- Read everything. The answers to every lock are written down somewhere in the game.
- PLAYER_13 sees a lit flashlight from far away.
- If it is hunting you, break its line of sight, then hide.
