# THE LAST PLAYER: Technical Standards

## 1. Stack (fixed)

Vite, React, TypeScript (strict), Tailwind CSS, Framer Motion, Zustand, Three.js, @react-three/fiber, @react-three/drei, Howler.js. Do not add other frameworks or state libraries. Adding any dependency requires a stated reason, an exact pinned version (no `^` or `~`), and a check that it is well maintained.

Allowed small additions with justification: `@react-three/postprocessing` (post FX), `vitest` and `@testing-library/react` (tests), `zod` (save validation).

## 2. No-backend architecture

- Static site only. No server, database, auth, analytics or external API calls. No external AI API.
- No runtime `fetch` to third-party hosts. Fonts and assets are bundled locally.
- All "multiplayer," "AI," "surveillance" and "server" behavior is scripted client-side fiction.
- Deterministic content: story content is typed data in `src/data/`.
- Randomness goes through a seeded RNG utility (`src/utils/rng.ts`) so behavior is testable and replayable.

## 3. Architecture overview

```
src/
  main.tsx
  app/              App shell, SceneManager (screen state machine), SceneRouter, ErrorBoundary
  components/
    ui/             Reusable client widgets: Button, Window, Modal, Panel, Retro* controls
    launcher/       Content warning, boot cinematic, main menu, credits
    lobby/          Lobby screen, player slots, notifications, PLAYER_13 arrival UI
    game/           Game screen, HUD, chat, reader, journal, puzzles, final console, endings
    horror/         CRT overlay, static, distortion and slice-glitch filters, dead pixels
  features/         Self-contained features (settings panel, dev diagnostics)
  game/
    core/           Constants, effects applier, checkpoints, hiding, ending resolver
    events/         Typed event bus
    player/         Controller, movement rules, input, pointer lock, flashlight
    world/          Zone renderer, geometry/collision, props, lights, ghosts
    entity/         PLAYER_13 model, state machine, perception, path grid, director
    interaction/    Interaction scanner and rules
    puzzles/        Pure puzzle validators
    systems/        Pure schedules and models (boot, lobby, arrival, save summary, templates)
  store/            Zustand stores (see section 5)
  hooks/            React hooks (lobby session, arrival event, chat runner, game keys)
  data/             Typed story content: zones, clues, chat scripts, puzzles, endings, roster
  narrative/        Fiction constants (studio, server, notices)
  audio/            AudioManager, synthesized sound generators, sound registry
  styles/           Tailwind v4 theme tokens (@theme), CRT and effect CSS
  types/            Shared types
  utils/            Pure utilities (rng, corruption text, storage, handle, errors)
  tests/            Vitest unit and component tests (e2e/ holds Playwright tests)
```

Rules:
- `game/` and `state/` must not import from `ui/` except through stores or the event bus.
- `data/` has no imports from React or Three.
- Pure logic (AI decisions, puzzle validation, ending resolution, corruption text) lives in plain `.ts` files so it can be unit tested without rendering.

## 4. Vite configuration

- `vite.config.ts` uses `@vitejs/plugin-react`. Path alias `@` maps to `src`. Mirror it in `tsconfig.json` `paths`.
- `build.target: 'es2022'`. Set `build.sourcemap: false` for production.
- Split chunks with `manualChunks`: `three`, `r3f` (fiber and drei), `react`, so the boot screen loads before the 3D bundle.
- Lazy-load the 3D scene (`React.lazy`) so Boot, Browser and Lobby are interactive before Three.js loads.
- Scripts: `dev`, `build` (`tsc -b && vite build`), `preview`, `test`, `lint`, `typecheck`.
- Never commit generated `dist/`.

TypeScript: `strict: true`, `noUncheckedIndexedAccess: true`, `noImplicitOverride: true`. No `any` without a comment justifying it. Prefer discriminated unions for states and events.

## 5. Zustand state

One store per concern. Never put per-frame data in a store that React subscribes to.

| Store | Responsibility | Persisted |
|---|---|---|
| `useGameStore` | screen, act, checkpoint, flags, decisions, elapsed play time | yes |
| `useInventoryStore` | items held, items used | yes |
| `useJournalStore` | collected clues, read state, theory board links | yes |
| `useEntityStore` | coarse entity state exposed to UI (state name, threat level) | no |
| `useSanityStore` | sanity value (0 to 100) and derived effects tier | yes |
| `useSettingsStore` | volume, sensitivity, quality, accessibility options | yes |
| `useChatStore` | simulated chat log and unread count | yes |

Rules:
- Use selectors (`useStore(s => s.x)`) and `useShallow` for multiple fields. Never subscribe to the whole store.
- High-frequency values (player position, entity position, stamina ticks) live in refs, module-level mutable objects or `useFrame`. Publish to stores at most about 4 Hz and only on meaningful change.
- Actions are defined inside the store. Components never `set` state directly.
- Cross-system communication uses the typed event bus (`game/events/EventManager.ts`), e.g. `clue:collected`, `entity:stateChanged`, `door:unlocked`, `decision:made`. Systems emit events. Stores and audio subscribe.

## 6. LocalStorage persistence

- Key namespace: `thelastplayer:v1:*`. One persisted key per store, using zustand `persist` with a custom `storage` wrapper.
- Every persisted store has `version` and a `migrate` function. Bump the version when shape changes. Never silently discard a save.
- Validate loaded data with a schema (zod or a hand-written guard). On corrupt data, quarantine it under `thelastplayer:corrupt:<timestamp>`, then start fresh and show an in-fiction notice.
- Wrap all storage access in try/catch (private mode, quota full). If storage is unavailable, the game runs in memory and shows a "progress will not be saved" line in the pause menu.
- Save at checkpoints (act transitions, puzzle completion, major clue) and on `visibilitychange` hidden. Debounce writes.
- Store only game data: progress, flags, handle (player-typed), settings. Never store anything derived from the real device or environment.
- Reset requires a two-step confirmation and clears only the `thelastplayer:` namespace.

## 7. Three.js and React Three Fiber

- One `<Canvas>` for the game. Overlay HUD is DOM (React), not 3D.
- `frameloop="always"` during play. Pause the loop (`demand`) when the pause menu is open.
- `dpr` is capped by quality preset: Low `[1, 1]`, Medium `[1, 1.5]`, High `[1, 2]`.
- Fog is mandatory in every zone (`THREE.FogExp2`). Zone fog color and density come from `design.md`.
- Geometry is built from primitives and procedural meshes. No heavy external models. Textures are small (64 to 256 px), nearest-filtered for the early-2000s look, and generated in code via canvas where possible.
- Use instancing (`<instances>` or `InstancedMesh`) for repeated props (trees, rocks, fence posts, server racks).
- Lighting budget: at most 4 real-time lights active (flashlight spotlight plus up to 3 local). Everything else is emissive materials or baked-look fake glow. Shadows are on for the flashlight only, shadow map 1024 max.
- Collision uses simple AABB and capsule checks against a hand-authored collider list per zone. Do not add a full physics engine.
- Raycasts for interaction run at 10 Hz or on input, not every frame.
- Dispose geometries, materials and textures on zone unmount.
- Mouse look uses the Pointer Lock API through drei's `PointerLockControls` or a small custom hook. Esc releases pointer lock and opens the pause menu.

Entity rendering: procedural humanoid with stretched proportions, jitter in a vertex shader (or `onBeforeCompile`), no face. It is rendered at most once per frame and culled when far away or behind fog.

## 8. Framer Motion

- Use for DOM UI only: screen transitions, journal open and close, chat messages, HUD flicker, glitch reveals. Do not animate 3D objects with it.
- Wrap route-level screens in `AnimatePresence` using the transitions defined in `design.md`.
- Honor `prefers-reduced-motion` and the in-game `reduceMotion` setting. When enabled, replace glitch transitions with short opacity fades.
- Prefer `transform` and `opacity` animations only.
- Glitch effects that need frame-level jitter use CSS (`steps()` keyframes) rather than Framer, to keep React renders low.

## 9. Howler.js audio

- All audio goes through `audio/AudioManager.ts`, a singleton. Components never create `Howl` instances directly.
- Sound registry (`audio/sounds.ts`) maps typed IDs to a source definition: either an authored file URL or a synthesized generator.
- At launch there are no authored files. Synthesize via the Web Audio API (render to an `AudioBuffer`, encode to a WAV blob, then hand to Howl) for ambience, hums, stingers, UI blips and static. Keep generators in `audio/synth/`.
- Buses: `master`, `music/ambience`, `sfx`, `ui`, `voice (static and whispers)`. Volumes come from `useSettingsStore`.
- Audio unlocks on the first user gesture (the Connect button). Never autoplay before that.
- Spatial sounds use Howler stereo/pos or a simple distance-gain model keyed to the listener position published at about 10 Hz.
- Ambience layers crossfade by zone and by entity threat level.
- Provide a master mute and per-bus sliders. Respect the mute immediately.

## 10. Performance requirements

- Target 60 fps at Medium on an integrated-GPU laptop, 1080p. Never drop below 30 fps in a chase.
- Frame budget: under 16 ms. Under 1000 draw calls, under 150k triangles on screen.
- Initial JS (boot screen) under 250 KB gzipped. The 3D chunk loads lazily.
- No React re-renders per frame. Verify with the React profiler on the HUD.
- Avoid allocating in `useFrame`. Reuse `Vector3`, `Quaternion` and `Color` instances.
- Post-processing stack is quality-gated: Low disables chromatic aberration and bloom and uses CSS grain and scanlines only.
- Provide a quality preset and a visible FPS-safe fallback: if average FPS stays under 40 for 5 seconds, offer to lower quality (in fiction: "CLIENT PERFORMANCE WARNING").

## 11. Component organization

- One component per file. Name the file after the component (`PascalCase.tsx`). Hooks `useThing.ts`. Pure modules `camelCase.ts`.
- Colocate a component's types. Shared types live in `src/types/` or beside their store or data.
- Props are typed with `interface`. No default exports for components (named exports only). The exception is lazy-loaded routes.
- Tailwind for layout and spacing. Design tokens (colors, fonts, shadows) come from the Tailwind theme extension configured per `design.md`. No hard-coded hex values in components.
- 3D components end in the object they represent (`Locker.tsx`, `FuseBox.tsx`). Every interactable declares an `InteractableDef` from `data/`.
- Keep components under about 200 lines. Extract hooks and pure helpers beyond that.
- Accessibility: all DOM UI is keyboard operable, has focus styles and uses semantic elements. The 3D view gets an `aria-label` and a text alternative in the settings help.

## 12. Testing approach

Test the logic, not the pixels. Do not add tests unless the task asks for them, but code must be structured to be testable.

- Runner: Vitest. React components with Testing Library only where needed.
- Priority unit tests (when requested): entity state-machine transitions, perception (line of sight, noise), puzzle validators, ending resolver, save migration and validation, corruption text utility, event bus.
- Manual playtest checklist is kept in `docs/playtest.md` once the project exists, covering: fresh start, reload mid-act, each ending, reduced-motion on, quality Low.
- Before reporting any task done, run `npm run typecheck` and `npm run build`. Run `npm test` if tests exist.
- Dev-only debug overlay (toggle with backtick) to show state, entity state, flags and FPS. Strip it from production with `import.meta.env.DEV`.

## 13. Code conventions

- ESLint and Prettier. Single quotes, no semicolons-on-every-line debates: follow the generated config.
- No `console.log` in committed code. Use a `debug()` helper gated by `import.meta.env.DEV`.
- Never use `alert`, `confirm`, `prompt`, `window.open` or `beforeunload` handlers (see safety.md).
- Commit only when the user asks.
