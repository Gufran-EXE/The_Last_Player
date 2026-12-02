# THE LAST PLAYER: Safety and Fiction Boundary

This file overrides every other steering file. If a feature, scare or effect conflicts with it, drop the feature.

**Principle:** The horror is a story inside a sealed fictional game. The player must always be able to tell, on reflection, that nothing the game does reaches outside the game. The game must never trick a person into believing something real is happening on their device, to their data or to them.

## 1. Forbidden: real-world access

Never write code that does any of the following:

- **Camera and microphone.** No `getUserMedia`, `MediaRecorder`, `enumerateDevices`, `ImageCapture`, `WebRTC`, `SpeechRecognition` or any equivalent. Audio is output only.
- **Filesystem.** No File System Access API (`showOpenFilePicker`, `showSaveFilePicker`, `showDirectoryPicker`), no `<input type="file">`, no drag-drop file reading, no reading of clipboard (`navigator.clipboard.read*`), no writing to disk except the browser's own localStorage for game saves.
- **Location and sensors.** No `geolocation`, no IP lookup, no timezone or locale based personalization, no `DeviceOrientation`/`DeviceMotion`, no battery API, no Bluetooth, USB, MIDI or Gamepad-based identification.
- **Device and browser fingerprinting.** Do not read or display `navigator.userAgent`, `platform`, `hardwareConcurrency`, `deviceMemory`, screen resolution as personal data, installed fonts, GPU renderer strings (other than internal quality heuristics that are never shown), or browser history.
- **Real clock as a scare.** Do not show the player's real date, real time of day or real local time as part of the fiction (for example "it is 3:07 AM, you should be asleep"). Fiction uses in-world dates only (see narrative.md). Internal timers use elapsed game time.
- **Network.** No outbound requests (see tech.md). No analytics, telemetry, error reporters or remote fonts.
- **Notifications and permissions.** Never call `Notification.requestPermission`, never prompt for any browser permission, never use the Vibration API or the Web Share API.
- **Page and browser control.** Do not hijack navigation: no `beforeunload` or `unload` traps, no history manipulation to block Back, no `window.open`, popups, redirects, forced fullscreen without a user click, and no cursor trapping outside pointer lock. Do not change the favicon or tab title to imitate other sites or system software (a title like `DUSTLINE - Server 04` is allowed).
- **Native dialogs.** Never use `alert`, `confirm` or `prompt`. They look like real system messages.
- **Clipboard writes, downloads, print, `localStorage` of anything not game data.** Not allowed.

If a future idea needs one of these, do not implement it. Propose a fully simulated version instead.

## 2. Simulated data is always fictional

- The "surveillance-like" feel (cameras, tracking, "I can see you") uses **fictional in-game CCTV feeds, ghost avatars and logs** rendered by the game, never real input.
- PLAYER_13 may refer only to: the handle the player typed into the game, choices made in the game, game events, in-game time, and the fictional world. It must never say or imply knowledge of: the real name, the real location, the device, the browser, the OS, the hardware, the player's real-world time, the player's files, accounts, other tabs or anything outside the game.
- The handle field is **free text, max 16 characters, local only.** Show a one-time in-fiction line: `HANDLE IS STORED ONLY IN THIS GAME'S SAVE.` Do not suggest the player enter a real name. The default is `GUEST_04`. Filter the field to letters, numbers, `_` and `-`.
- No deceptive data collection. Never ask for emails, real names, passwords, phone numbers or social accounts, even as a "joke." Fake terminal login prompts accept only in-game fictional credentials that the player finds as clues, and must never accept or store free-form real passwords. The terminal must show a hint if the player starts typing something that looks like a real password: the prompt label is always `SERVER-04 ADMIN` and the placeholder text is a fictional example.
- Fake IP addresses, hostnames and MAC addresses use reserved or obviously fictional ranges only (e.g. `10.0.4.13`, `.invalid`, `.example`). Never show a real-looking public IP and never read the player's.
- Save data contains only game state (see tech.md section 6).

## 3. Fake system messages: rules

Corrupted-software drama is core to the game, but it must be clearly **inside the game frame**.

Allowed:
- In-game dialogs rendered in the game's own style (beveled client windows) with titles like `DUSTLINE CLIENT`, `SERVER 04`, `WARDEN VOICE`.
- Fake errors about the *game's* world: `ERR_SLOT_OVERFLOW (13/12)`, `ASSERT FAILED: player_count <= max_players`, `PACKET LOSS 100%`.
- Fake crash and freeze **effects** that last at most 2 seconds, and then recover automatically.

Forbidden:
- Imitating the real OS, the real browser, the real GPU driver, antivirus, banks, support scams or operating-system update dialogs.
- Messages that claim the player's computer is infected, hacked, damaged, being recorded or being watched.
- Fake blue screens, kernel panics, "format disk," "deleting files," "uploading your data," or fake file explorers listing real-looking folders such as `Documents` or `Downloads`.
- Faking a browser crash, a closed tab, a frozen page that does not recover, or fake "tab not responding" overlays.
- Any glitch that obstructs the Pause, Settings or Quit controls.

Every simulated system window must carry a small frame marker that remains visible: the DUSTLINE client title bar or a `[SIMULATION]` tag in the game's HUD style. The pause menu footer always reads: `THE LAST PLAYER is a work of fiction. Nothing here accesses your device.`

## 4. Player control and well-being

- **Content warning screen** (first launch, before audio): states psychological horror, flashing/flickering lights, loud sounds, themes of loss, disappearance, and a replaced identity. Requires a click to continue.
- **Always-available exit:** `Esc` opens the pause menu at any time, including during chases, puzzles, cutscenes (cutscenes pause on `Esc`) and endings. The pause menu has Resume, Settings, Save and Return to Title. Return to Title never requires a confirmation longer than one click (progress is auto-saved).
- **Photosensitivity safety:**
  - No more than 3 flashes per second, anywhere, ever.
  - No full-screen white or saturated red flashes. No large-area (over 25% of screen) high-contrast luminance flips.
  - Flicker effects must stay in the low-contrast range (brightness dips of 20% or less over large areas, stronger only in small areas of under 10% of the screen).
  - Strobing patterns, high-frequency checker, spiral and stripe patterns are forbidden.
  - The `Reduce Flashing` setting disables lightning, strobing lights, RGB-split bursts, slice glitches and frozen-frame effects, replacing them with a slow fade.
- **Motion safety:** `Reduce Motion` disables head bob, camera drift, FOV pinch, screen shake, vertex wobble and glitch transitions (use the `reduced` transition). The setting defaults to **on** if `prefers-reduced-motion` is set.
- **Audio safety:** Master volume defaults to 70%. No sound may exceed -6 dBFS peak. Use limiter/compressor on the master bus. Stingers ramp (minimum 15 ms attack) and never jump straight to peak. The first launch shows a volume check line before any scare. Provide independent sliders (master, ambience, sfx, voice) and a `Subtitles` toggle (on by default) for whispers, tapes and PLAYER_13.
- **Difficulty and assists:** An `Assist` mode (slower entity, longer hints, more hiding spots visible) is available at any time without penalty. It never affects which ending is available.
- **Chase fairness:** No instant-death surprises. Every lethal encounter has a prior audio or visual cue. After 3 failures, assists lower pressure (game-rules.md).
- **Short-session friendliness:** Auto-save at checkpoints. Resume returns to a safe point.

## 5. Content boundaries

- No gore, no on-screen death of characters, no real violence, no sexual content, no self-harm methods or depictions, no real-world tragedies or hate content.
- Themes allowed: loss, disappearance, abandonment, identity, being replaced, a lonely server. Treat the missing players with respect, and never depict harm to the child character KILOBYTE (narrative.md).
- No references to real people, brands or places that could be defamatory or misleading. All names and organizations are fictional (narrative.md).
- No real phone numbers, URLs or helplines inside the fiction (it would confuse fiction with reality). If a support link is desired, it lives in the pause menu's `About / Safety` screen outside the fiction, clearly labeled.

## 6. Implementation checks (for every task)

Before finishing any task, Kiro must check:

1. Does the change call any API from section 1? If so, remove it.
2. Does any text mention the real world, real time, real device or real location of the player? If so, rewrite it.
3. Does any new fake system message sit inside the game's UI frame, with no OS imitation?
4. Can the player still press `Esc` and reach Pause and Settings during this feature?
5. Do effects respect `Reduce Flashing`, `Reduce Motion` and the 3-flashes-per-second cap?
6. Does the audio route through the master bus with its limiter?
7. Does the save contain only game data?

A dependency scan is part of review: reject any package that requests camera, microphone, filesystem or network permission or that includes telemetry.

If a request from the user would break this file, say so briefly, explain the issue and propose the closest safe fictional alternative before writing code.
