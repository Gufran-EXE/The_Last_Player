# THE LAST PLAYER: Visual and Audio Design System

## 0. Core principle

The game is a **forgotten multiplayer client from about 2003, now corrupted.** Everything the player sees should feel like software that was made by people, left running without them, and slowly rotting. It should feel like Half-Life 1 era menus, Quake console, early Counter-Strike server browsers, dial-up era launchers and VHS or CRT capture.

Forbidden: rounded SaaS cards, soft drop shadows, pastel gradients, glassmorphism, pill buttons, emoji, Material or Heroicons-style icons, modern dashboard layouts, smooth friendly easing, sans-serif "clean" typography, bright white backgrounds.

Every UI element must answer: "Could this have shipped in a 2003 game client?" If not, redesign it.

## 1. Color tokens

Define these in the Tailwind v4 `@theme` block in `src/styles/index.css` (which also exposes them as CSS variables). Never hard-code hex values in components.

| Token | Hex | Use |
|---|---|---|
| `void` | `#050605` | Deepest background, letterbox, screen off |
| `charcoal` | `#0e100e` | Primary panel background |
| `soot` | `#171a17` | Raised panel, input fields |
| `ash` | `#262a26` | Borders, dividers, disabled fill |
| `grey` | `#6b706a` | Desaturated secondary text, inactive |
| `fog` | `#9aa096` | Mid text, fog color light |
| `bone` | `#d6d3c4` | Dirty white primary text and titles |
| `term` | `#5fae6e` | Muted terminal green: main system text |
| `term-dim` | `#2f5c3a` | Dim green: timestamps, hints, shadows of text |
| `term-hot` | `#8fd69a` | Highlight green: selection, focus |
| `blood` | `#8a1018` | Deep crimson: warnings, danger, PLAYER_13 |
| `blood-hot` | `#c01a26` | Crimson peak (use sparingly, flashes only) |
| `amber` | `#b88a2a` | Sodium amber: in-world lamps, caution |

Rules:
- Backgrounds are `void` or `charcoal`. Never pure `#000` for large areas (use `void`). Never pure `#fff`.
- Max two accent colors on screen at once. Default: `term` plus `bone`. Danger adds `blood`.
- PLAYER_13 is the only author allowed to use `blood` text in chat. Its messages are `blood` on `void`, with random character corruption.
- Saturation stays low. If a color looks "nice," desaturate it.

## 2. Typography

Bundle fonts locally (no Google Fonts requests). Use free-license fonts with `font-display: swap`.

- **Terminal and body:** a monospace with a bitmap/CRT feel (e.g. VT323 or Share Tech Mono). Token: `font-term`. This is the default for all UI.
- **Cinematic titles:** a high-contrast condensed serif or distressed display (e.g. Cormorant SC or a similar condensed face). Token: `font-title`. Used for the title card, act cards and endings. Wide letter-spacing (`0.3em` to `0.5em`), uppercase.
- **Old-game UI labels:** a blocky pixel face (e.g. Press Start 2P, used sparingly at small counts) or fall back to `font-term` uppercase. Token: `font-ui`.

Rules:
- All UI text is uppercase or lowercase terminal style. No title case marketing copy.
- Sizes are chunky and integer-ish: 14, 16, 20, 28, 48, 96 px. No fractional font sizes.
- `font-smooth: never` and `-webkit-font-smoothing: none` for terminal text where supported, to keep pixel edges.
- Title cards fade in letter-by-letter with 1 to 2 letters occasionally substituted (see corruption in section 8).
- Text shadow for glow: `0 0 4px term-dim`, plus a second 1px offset red/cyan ghost for chromatic split on headings.
- Never center long paragraphs. Logs are left-aligned, ragged, fixed-width.

## 3. Global screen treatment (CRT stack)

Rendered as a persistent overlay component `components/horror/CrtOverlay.tsx` above everything except the pause menu's safety controls. Layers, bottom to top:

1. **Vignette.** Radial gradient from transparent at 55% to `void` at 100%, opacity 0.55 base, rises with low sanity.
2. **Scanlines.** Repeating linear gradient: 1px dark line every 3px, `rgba(0,0,0,0.25)`. Slow vertical roll band (a soft 120px lighter bar) crossing the screen every 9 s.
3. **Film grain.** Animated noise tile (128px) shifted with `steps(6)` at about 12 fps, `mix-blend-mode: overlay`, opacity 0.08 base, up to 0.22 at low sanity.
4. **Screen curvature.** Subtle barrel distortion on DOM screens (menus, lobby) via CSS `perspective` plus border radius illusions or an SVG displacement filter. Keep text legible. In 3D, use a post-processing barrel pass at Medium or High quality only.
5. **Chromatic aberration.** DOM: duplicate text layers offset by 1 to 2 px in `blood` and cyan-green at low opacity (headings only). 3D: post-processing RGB split, base 0.0006, up to 0.004 during threat or low sanity.
6. **Phosphor bloom.** Soft `term` glow on bright terminal text only.
7. **Flicker.** Whole-screen brightness oscillation between 0.96 and 1.0, random every 2 to 7 s, plus a rare 80 ms dip to 0.8.

Quality gating: Low quality keeps layers 1 to 3 and 7 (CSS only). Medium adds 5 (3D). High adds 4 and 6.

Reduce-motion and reduce-flash settings override per safety.md section 4.

## 4. Layout and UI components

Layout feel: fixed-resolution game client scaled to the viewport, 4:3-leaning panels on a letterboxed black stage. Panels have 1px beveled borders (`ash` top-left light, `void` bottom-right dark), square corners, no radius. Inner padding 8 or 16 px.

- **Buttons:** rectangular, beveled, `soot` fill, `bone` text, uppercase, `[ CONNECT ]` bracket style. Hover: `term-hot` text, 1px inverted bevel, soft click tick. Active: pressed bevel. Disabled: `grey` text, no bevel, strikethrough on special corrupted entries.
- **Lists and tables** (server browser, scoreboard): fixed-width columns, alternating `charcoal` and `soot` rows, header row in `term-dim`, selected row inverted (`term` background, `void` text).
- **Inputs:** `soot` field, 1px inset border, blinking block caret in `term`. Max length visible as `_ _ _ _`.
- **Scrollbars:** custom 12px, `ash` track, `grey` square thumb.
- **Modals and tooltips:** a small window with a title bar (`ash` fill, `bone` text, `[X]` button). No fade-in scale. They appear instantly or with a 2-frame jitter.
- **HUD:** minimal, bottom and corner anchored. Stamina as a segmented bar (10 segments), flashlight battery as `[||||    ]`, sanity as a small distorted eye-less glyph that degrades. Interaction prompt: `[E] INSPECT` in the lower center, with a 1px crosshair dot at the center of the screen. The HUD must lie once or twice (e.g. shows a 14th player slot, shows a wrong time) but only as scripted events.
- **Journal:** looks like an in-game client "Notes" window crossed with a corkboard. Tabs are square. Photos are low-resolution, dithered, with tape corners. The theory board uses red string drawn as straight 1px lines with slight jitter.
- **Chat panel:** bottom-left, translucent `void` at 70%, timestamps in `term-dim`, usernames in `fog`, system lines in `term`, PLAYER_13 in `blood`.

## 5. Custom cursor treatments

- **Menus:** replace with a custom pixel arrow (16x16, `bone` fill, 1px `void` outline) shipped as a data-URI or local `cursor` asset. Hotspot at the tip. Always provide `cursor: default` fallback.
- **On hover over PLAYER_13-related UI** (its chat lines, its lobby slot): cursor degrades into a distorted double image (offset ghost arrow in `blood`), purely visual via CSS.
- **Loading:** a pixel hourglass that sometimes advances out of order.
- **In 3D:** pointer is locked. Use a 1 px center dot (`bone`, 60% opacity). On interactable it becomes a 5 px ring with four ticks. No cursor-following effects that move the real cursor.
- **Never** hide the cursor permanently outside pointer lock. When pointer lock is released, the cursor must be visible.

## 6. Atmospheric fog and 3D look

- Low-resolution, nearest-filtered textures (64 to 128 px). Faceted shading, no smooth normal maps.
- Optional vertex wobble and affine-style shimmer in a shader to mimic PS1/early-PC rendering. Keep it subtle.
- Fog is the main design tool. Fog hides draw distance, hides the entity's face and creates dread.

| Zone | Fog color | Density (FogExp2) | Key light |
|---|---|---|---|
| The Hollow | `#0c120d` (green-black) | 0.055 | Cold moon `#7f9486`, flashlight `#d9d6b8` |
| Station Nine | `#0b0c0b` | 0.04 | Sodium amber lamps, red emergency strips |
| Underlevel | `#070707` | 0.07 | Almost no light, monitor glow, flickering white tubes |

- Light flicker: tube lights toggle between 1.0, 0.6 and 0 intensity using irregular step timing (30 to 400 ms). Flicker rate increases when PLAYER_13 is near.
- The flashlight: cone, warm off-white, slight random wobble, battery drain makes it dim and tint toward amber. Never fully illuminates the entity.
- Skybox: none. Use a gradient and fog. In The Hollow, a faint low moon disc.

## 7. Character and entity silhouettes

- PLAYER_13 is a distorted humanoid. Proportions: head 0.8x too small, neck stretched, arms reaching past the knees, legs slightly digitigrade. No face: the head is a smooth void with, at close range, a faint rectangular "name tag" glitching `PLAYER_13` in `blood`.
- Rendering: near-black silhouette with a rim of `blood` or cold green backlight. Texture detail is minimal. Motion: jittery, skipping frames (animate on 8 to 12 fps steps), occasional teleport offsets of 0.2 to 0.5 m.
- It is never fully lit and never shown in full detail in the first act. First sightings: distance, edge of the flashlight cone, reflected in a dark monitor.
- Ghost avatars of the Twelve: faint, translucent, wireframe-like T-pose models with name tags floating above and desynced packet "lag" jitter. They never attack and are mostly stationary or looping.
- Silhouettes also appear in 2D: in the lobby, a "player model" preview that sometimes shows a thirteenth figure behind the selected one, and in photographs, a figure standing behind people that wasn't there before.

## 8. Glitch language

Define one shared utility vocabulary (`fx/glitch.ts`, `lib/corrupt.ts`) and reuse it:

- **Text corruption:** replace 5 to 15% of characters with `█ ▓ ░ ▒ # / \ 0 1`, or swap adjacent letters. Deterministic seeded by string and time bucket. PLAYER_13 text corrupts more as threat rises.
- **Slice glitch:** horizontal bands of the screen shift 4 to 24 px for 60 to 160 ms.
- **RGB split:** channels offset, 2 to 8 px for 100 ms.
- **Frozen frame:** screen holds one frame for 200 to 600 ms while audio loops a fragment (a fake lag spike).
- **Packet loss HUD:** `PING 9999`, `LOSS 100%` flicker. This is a safe, fictional indicator.
- **Dead pixels / sectors:** small fixed black or crimson squares that persist on the screen across a session as "damage" (sanity-linked).
- **Fake errors:** in-frame only (see safety.md): `ERR_SLOT_OVERFLOW (13/12)`, `ASSERT FAILED: player_count <= max_players`.

Cadence rule: glitches are **events**, not wallpaper. At rest the interface shows at most one micro-glitch per 20 to 40 s. Bursts are tied to story beats and sanity thresholds.

## 9. Flickering lights and flashes

- All light and screen flicker uses irregular patterns, not sine waves.
- Hard cap: no more than 3 flashes per second, and no large-area (over 25% of screen) high-contrast flash. Full-screen white flashes are forbidden. Use crimson or dark dips instead. See safety.md.
- Emergency strips pulse slowly (1.2 s period) and desync from audio.

## 10. Transition rules

Every screen change uses one of these named transitions. Do not invent new ones without adding them here.

| Name | Where | Spec |
|---|---|---|
| `cut` | Boot lines, hard story beats | Instant, 1 frame of black between |
| `tvOff` | Leaving the game to the menu, deaths | Image collapses to a horizontal line over 200 ms, line shrinks to a dot, then 400 ms black |
| `tvOn` | Entering a screen | Dot expands to a line, then opens vertically over 250 ms with brightness overshoot (capped per safety.md) |
| `glitchCut` | Between lobby and game, scares | 3 to 6 frames of slice glitch plus RGB split, then new screen. 220 ms total |
| `fadeDark` | Act changes, endings | Fade through `void` over 1.2 s with a faint hum swell |
| `typeIn` | Logs and journal text | Character-by-character at 30 to 60 cps with a tick sound, skippable on click |
| `reduced` | When reduce-motion is on | 150 ms opacity crossfade only. No slice or shake |

Rules:
- Never use bounce, spring overshoot, slide-in from edge or scale-pop. Motion is stepped or cut.
- Easing is `linear` or `steps(n)`. The only smooth easing allowed is for fade-to-dark.
- Max transition duration 1.2 s. Anything longer must be skippable.
- Loading screens show fake client progress (`Verifying map... Syncing players 12/12... 13/12`) and never fake real device data.

## 11. Interface sounds

All synthesized at launch (see tech.md), registered in `audio/sounds.ts`. Keep them dry, short and slightly lo-fi (8 to 22 kHz band, light bit-crush).

| ID | Description |
|---|---|
| `ui.hover` | Short 2 ms-ish tick, 1.2 kHz, very low volume |
| `ui.click` | Dull relay clunk, 80 ms |
| `ui.deny` | Two low buzzes |
| `ui.type` | Soft mechanical key tick, pitch jittered |
| `ui.window` | Brief floppy-drive-like chirp |
| `ui.ping` | Chat message beep, a tone bleeping upward |
| `ui.ping13` | The same ping, detuned, pitched down, with reverse tail |
| `fx.crtOn` | Rising whine plus thump |
| `fx.crtOff` | Falling whine and pop |
| `fx.static` | Filtered noise burst, 100 to 600 ms |
| `fx.glitch` | Stuttered granular chirp |
| `amb.hollow` | Wind, distant low drone, rare branch creak |
| `amb.station` | 50 Hz mains hum, fan whir, fluorescent buzz |
| `amb.underlevel` | Sub-bass pulse, reversed room tone, ticking |
| `ent.near` | Rising low pulse as the entity approaches, mixes by distance |
| `ent.voice` | Time-stretched, formant-shifted whisper of a chat line |

Rules: no musical score during exploration. Silence is a design tool. Stingers are allowed at most once per major beat. Chat sounds only play when new messages arrive. Never play a loud stinger over 85% of master volume. Master volume default is 70%.

## 12. Motion for the 3D camera

- Head bob: low amplitude, only when moving. Sprint adds slight lateral sway.
- Fear effects: slight FOV pinch (75 to 68) during close threat, camera drift when sanity is low. Fully disabled by the reduce-motion setting.
- No screen shake larger than 4 px in DOM or 0.01 rad in 3D.

## 13. Asset rules

- No stock icons. Draw icons as tiny pixel-art SVG or canvas sprites (max 16x16 grid, 1-bit or 3-color).
- Photographs: generated by canvas dither (Bayer/ordered) from drawn scenes, or hand-built SVG, 160x120 resolution scaled up with `image-rendering: pixelated`.
- All pixelated images use `image-rendering: pixelated`.

## 14. Accessibility floor

Style must never override: sufficient text contrast (`bone` and `term-hot` on `void` meet 4.5:1 for body text), visible keyboard focus (inverted `term` block), reduce-motion and reduce-flash settings, scalable UI text (80% to 150% setting), and subtitles for any voiced or whispered line. Legibility beats aesthetics when they conflict.
