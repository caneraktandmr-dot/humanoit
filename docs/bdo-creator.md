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
`POST /api/portrait-acting`. The Space is a static site, so live mode GETs
its acting track JSON (`assets/track2_web/tracks/sample_take_01/track.json`
on the static host, override with `PORTRAIT_ACTING_STUDIO_URL` /
`PORTRAIT_ACTING_STUDIO_API`); OpenXR blendshapes are mapped to the
adapter's names. When the network call fails, Companion falls back to a
deterministic mock expression (`PORTRAIT_ACTING_STUDIO_MOCK=true` forces
mock). Multi-frame sequences play back on the face; short ones apply their
peak frame.

## Language, share link, video and USDZ

- The floating bar has a TR/EN toggle for the shell's own labels (stored in
  `localStorage`); pose names remain as authored.
- **Linki Kopyala** copies a URL carrying the current preset/engine, which
  the editor opens on load.
- Export → **Turntable video** records a 4-second WebM of the current view
  with the camera rotating (`captureVideo()` in `src/app/photo.js`).
- Export → **USDZ model** writes a static USDZ of the current pose (from
  the GLB export) for Blender/Apple AR; rigging stays in GLB.
