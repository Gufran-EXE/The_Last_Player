# THE LAST PLAYER: Kiroween 2026 submission

**Tagline:** The server holds 12. Tonight it says 13.

**Category:** Costume Contest (a haunting, polished user interface)

**Repository:** https://github.com/Gufran-EXE/The_Last_Player
**Play it:** https://the-last-player-silk.vercel.app/ (desktop browser, keyboard and mouse)

---

## What it is

THE LAST PLAYER is a first-person psychological horror game that runs entirely in the browser. It pretends to be a dead 2003-era multiplayer game client.

You reconnect to Dustline Server 04, the last community server of a fictional co-op game called DUSTLINE. The server holds twelve players. Every slot is empty. Then the room goes quiet, the player count breaks, and the header reads **13/12**.

PLAYER_13 has joined. You can't kick it, because it's the host.

The interface is the costume. The launcher, server browser, lobby, chat, HUD, logs and terminals all look like abandoned 2003 software that is slowly rotting:
- CRT scanlines, grain, phosphor glow and a slight screen warp;
- beveled grey panels and green terminal text;
- crimson reserved for PLAYER_13 alone;
- corrupted text, slice glitches and a two-second freeze that only fire at story beats.

## Features

- **Opening.** A one-time content warning, then a launcher styled like a forgotten game client.
  - It has a server browser, the version and studio name, a connection status and an in-fiction "last played" time.
  - Start or Continue (Continue only appears for a valid save), Settings, Credits and Exit Simulation.
- **The lobby.** Twelve empty slots, each remembering who sat there last. Server info, ping and a connection-quality graph, a server log and chat.
- **The PLAYER_13 arrival.** A scripted scene in nine beats:
  1. the ambience fades;
  2. the status flickers;
  3. `INCOMING CONNECTION`;
  4. the count jumps to impossible numbers;
  5. a thirteenth slot appears;
  6. 13/12;
  7. a two-second freeze;
  8. a low distorted sound;
  9. `PLAYER_13 HAS JOINED THE SERVER.`

  Its profile reveals impossible details one by one. Kicking it fails in three steps.
- **Act I, The Hollow.** A foggy forest road. The first log, the first silhouette, hiding in a cabinet, and a radio-tuning puzzle.
- **Act II, Station Nine.** The studio's server annex.
  - A keycard, a researcher's log and Mara's final tape.
  - The server log, then a real chase with being caught and respawning (never gore).
  - A lift code hidden in the story.
- **Act III, Underlevel.** A corridor that loops, four ghosts of the missing players you can release, and a terminal that has already logged every choice you made.
- **Three endings.** RELEASE (the true ending), REPLACE and DISCONNECT. Which you can reach depends on the evidence you collected and how you treated the twelve. Credits show your run's stats.
- **The enemy.**
  - A seven-state brain: Dormant, Unseen, Watching, Stalking, Hunting, Searching, Retreating.
  - Perception through sight cone, line of sight, a lit flashlight, footstep noise and proximity.
  - Grid pathfinding around walls.
  - A pacing director with calm gaps between scares.
- **Survival.** Sprint and stamina, crouch, a flashlight with a draining battery, hiding with held breath, and checkpoints.
- **Investigation.** A journal with Logs, Players, Evidence and timer-free Hints tabs. Chat choices are recorded and feed the ending.
- **Comfort and safety.**
  - Reduce motion and reduce flashing. Flicker is capped at 3 flashes a second either way.
  - Assist mode, which never locks an ending.
  - Field of view, sensitivity, invert Y, text size and volume sliders.
  - A master limiter, and Esc to pause at any time.
- **Honest fiction.** The game never touches the camera, microphone, files, location, clock or network. Every "server" and "player" is scripted. An automated test scans the source for forbidden browser APIs.

**Built with:** Vite, React 19, TypeScript (strict), Tailwind CSS v4, Framer Motion, Zustand, Three.js, React Three Fiber, Drei and Howler.js.
- **Almost no assets.** Every sound effect is synthesized in code at launch and every 3D model is built from primitives. The only audio file is the in-game music loop: "Haunted House Ambience" by placidplace (Pixabay Content License, free to use).
- **No backend.**
- **Tests.** 242 unit tests (Vitest) and 4 real-browser tests (Playwright), one of which plays from boot to the true ending.

---

## How Kiro was used

### Kiro IDE

The whole project was built in the Kiro IDE in Autopilot mode, as one long conversation with the agent. I acted as director. The agent planned, wrote the code, ran the checks and reported back. I didn't try the CLI, Web or Crew versions.

### Steering docs: the biggest difference

Before any code existed, I had Kiro write six steering files in `.kiro/steering/`. Every later request built on them:

| File | What it fixed in place |
| --- | --- |
| `product.md` | The vision, core loop, act structure and a definition of "done" |
| `tech.md` | The stack, store rules (no per-frame data in React state), performance budgets and the testing approach |
| `design.md` | Colour tokens, the CRT layer stack, transition names, glitch cadence ("events, not wallpaper") and sound IDs |
| `game-rules.md` | Every gameplay number: speeds, stamina, sight range, hide chance, catch rules, ending conditions |
| `narrative.md` | The studio, the timeline, the twelve missing players and their taglines, PLAYER_13's voice rules, revelation order, the three endings |
| `safety.md` | The fiction boundary: forbidden APIs, photosensitivity limits, audio limits, and a checklist for every task |

The strategy that mattered most was making `safety.md` override everything else, and writing it as a checklist the agent re-runs after each task. Because of it:
- the "last played" date and every log timestamp use an in-fiction clock (2004-11-13 02:46) instead of the player's real time;
- fake hostnames use the reserved `.invalid` domain;
- the fake terminal warns the player not to type real passwords;
- every flicker in the game stays under three flashes a second;
- the lobby freeze becomes a slow dim when Reduce Flashing is on.

None of these were in my prompts. The steering docs produced them.

The second most useful choice was putting real numbers in `game-rules.md`. The agent turned them directly into `src/game/core/constants.ts` and into tests, so tuning the game means editing one file.

### Spec-driven development

I asked Kiro for a full spec in `.kiro/specs/the-last-player/`:
- **`requirements.md`.** 19 systems, each with numbered acceptance criteria, tagged as either core or optional enhancement.
- **`design.md`.** Architecture, layer rules, a system dependency graph, TypeScript interfaces, the save schema and error handling.
- **`tasks.md`.** Around 100 tasks. Each names its dependencies and the requirements it satisfies, grouped into build waves.

**Compared with vibe coding.** The spec made "what next?" mechanical, and every system had a clear boundary. The best result was the pure-logic split the design required. The enemy state machine, perception, pathfinding, pacing director, puzzle validators, ending resolver and every scripted scene (boot cinematic, PLAYER_13 arrival, kick refusal) are plain TypeScript functions or timelines, with React only playing them back. That's why most of the game is unit-tested without rendering anything.

Vibe coding still had its place: quick requests like "skip the intro and open on the menu" or "give me a tagline" were faster as plain conversation.

**Where the spec and reality diverged.** I made the final build a compact three-act version rather than the full 60 to 90 minute game, and I updated the steering files to match what was actually built. The spec still lists features that aren't built: fuse and map puzzles, the theory board, and sanity hallucinations.

### Agent hooks

Three hooks live in `.kiro/hooks/`:
- **`safety-review-on-write`.** A PostToolUse agent hook. After every file edit, the agent re-checks the change against the `safety.md` checklist. It turns the safety rules from a one-time review into a check on every edit.
- **`typecheck-on-save`.** A PostFileSave command hook. Runs the strict TypeScript check whenever a `.ts` or `.tsx` file is saved.
- **`tests-before-stop`.** A Stop command hook. If the unit tests fail when the agent tries to finish a turn, it keeps the agent working until they pass.

These were added near the end of the project. Before that, the same discipline came from instructions in `tech.md`: run typecheck, lint, tests and build before reporting a task done.

### Testing: what the tests caught

- **Unit tests** caught a click sound that peaked above the audio safety ceiling, a ping simulation that stayed high too long after spikes, and a pathfinding grid so coarse it sealed every doorway. That last one would have trapped PLAYER_13 inside rooms.
- **A story-data integrity test** checks that every interactable is reachable from the spawn, that every clue the true ending needs can be collected, and that every referenced clue, chat and puzzle exists.
- **The Playwright playthrough** caught a bug where the game wiped PLAYER_13's first chat message at startup. No unit test could see it, because it depended on React effect order.

### Kiro features not used

- **Custom agents.** I used Kiro's built-in agent and didn't create my own.
- **MCP servers.** None. The game deliberately needs no network or external tools.
- **Property-based testing.** None. Determinism came from seeded randomness and table-driven tests.
- **Kiro powers.** None.

---

## Running it locally

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests
npm run e2e        # browser tests (first time: npx playwright install chromium)
```

No login or credentials are needed.

## Licence

MIT. See [LICENSE](LICENSE). The fonts (VT323, Cormorant SC) are bundled from npm under the SIL Open Font License. Sound effects are generated by code. The in-game music is "Haunted House Ambience" by placidplace from Pixabay, used under the Pixabay Content License. All names, studios and events in the game are fictional.
