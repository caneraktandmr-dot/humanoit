# BDO-style creator shell

An optional character-creator presentation layer loaded by `index.html` and
`editor.html` (`src/app/bdo-shell.js`, `src/app/bdo-theme.css`).

## Theme switcher

The floating bar at the bottom switches between **Obsidyen Altın** (default),
**Gümüş Gece** and **Kızıl Şafak**. The choice is stored in `localStorage`
(`humanoit.bdo.theme`).

## Cinematic photo mode

**Fotoğraf Modu** (or <kbd>F9</kbd>) hides the top bar and side panels so the
character fills the viewport. Press again to restore.

## Pose library

**Pozlar** opens a panel modeled on multi-category reference galleries such
as the WaveSpeed AI Pose Gallery:

- Categories: Tümü, Temel, Portre, Moda, Yaşam Tarzı, Aksiyon, Çift
- Camera angle chips: Ön, 3/4, Yan, Arka (mapped to the editor views
  `front`, `threeQuarter`, `left`, `back`)
- Style chips: 3D, Çizgi

Selecting a pose emits `humanoit:pose-select`. The editor bridge in
`src/app/editor.js` listens for it: static poses freeze the built-in Idle
clip at a pose-specific phase (`posePreview()` in
`src/app/bdo-pose-library.js`) and apply the camera angle; the **Dinamik**
row plays real motion clips (Idle, Dance/Sitting when installed) instead.
Preview only — use **Keep this frame** in the Pose panel to save the pose
into the project.

## Portrait Acting Studio

Face → Expression → **Portrait Acting** sends the chosen expression
(Gülümse, Konuş, Şaşır, Kızgın, Nötr) to Companion
`POST /api/portrait-acting`, which calls the configured Hugging Face Space
(`PORTRAIT_ACTING_STUDIO_URL`, optional `PORTRAIT_ACTING_STUDIO_TOKEN`) or
returns a deterministic mock sequence when no URL is configured. The
response is normalized to blendshape frames
(`services/portrait-acting-studio.mjs`), mapped to Humanoit expression keys
(`humanoitExpressionValues()` in `src/face/portrait-acting-adapter.js`), and
applied to the face. The peak (middle) frame is applied as a static
expression.
