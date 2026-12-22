# Integrations

Optional external engines and reference projects. Each one is a git submodule
under `integrations/`, or, for the Blender add-on, an outside tool. Nothing here
is bundled into the web build, and no model weights or restricted assets are
committed. Humanoit keeps working when an integration is missing.

| Integration | Source | License | What it adds | Where it belongs in Humanoit | Wired |
| --- | --- | --- | --- | --- | --- |
| [GNM](gnm) | [google/gnm](https://github.com/google/gnm) fork | Apache-2.0 | Parametric statistical head model with identity, expression and pose controls | Head and face shaping, expression mapping (`src/head`, `src/app/face-panel.js`) | Reference only |
| [mesh-2-hair](mesh-2-hair) | [vibegameengine/mesh-2-hair](https://github.com/vibegameengine/mesh-2-hair) | MIT | Turns a single-mesh GLB portrait into hair and facial-hair grooms | Hair Studio groom creation and import (`src/hair-studio`) | Reference only |
| [rig-net](rig-net) | [zhan-xu/RigNet](https://github.com/zhan-xu/RigNet) | GPL-3.0 | Predicts a skeleton from a 3D mesh | Rig creation (`src/rig`, Companion `character-rig`) | Reference only |
| [avatar-forcing](avatar-forcing) | [TaekyungKi/AvatarForcing](https://github.com/TaekyungKi/AvatarForcing) | CC BY-NC 4.0 | Interactive talking head from audio and user video | Motion and portrait animation (`src/motion`, `src/portrait`) | Reference only |
| [blender-kiln](blender-kiln) | [elithril/blender-kiln](https://github.com/elithril/blender-kiln) @ v3.0.0 | MIT | Builds clean 3D models in Blender from text or a photo, and animates characters | Blender pre-processing and asset creation before import | Reference only |
| [video-into-blender](video-into-blender) | [s0ck3t/VideoIntoBlenderModel](https://github.com/s0ck3t/VideoIntoBlenderModel) @ c1f1fa8 | Apache-2.0 | Human motion retargeting from monocular video or still photos onto Humanoid-rigged characters (.glb) | Motion capture and retargeting (`src/motion`) | Reference only |
| [svad](svad) | [yc4ny/SVAD](https://github.com/yc4ny/SVAD) @ bb05634 | Apache-2.0 | Single image to 3D avatar via synthetic data generation with video diffusion | Portrait and head creation (`src/head`, `src/portrait`) | Reference only |
| [digs-avatar](digs-avatar) | [KLMAV-CUC/DiGS-Avatar](https://github.com/KLMAV-CUC/DiGS-Avatar) @ 99779a9 | MIT | Single-image animatable 3D human reconstruction with UV-space diffusion | Body shaping and rig creation (`src/head`, `src/rig`) | Reference only |
| [supra-tex](supra-tex) | [Supra-3D/SUPRA-Tex](https://github.com/Supra-3D/SUPRA-Tex) @ 8d5f93f | MIT | Super-aligned texture generation for 3D meshes | Texture and material stages | Reference only |
| [capa](capa) | [ncsoft/CaPa](https://github.com/ncsoft/CaPa) @ 9700104 | BSD-3-Clause | Carve-n-Paint synthesis for efficient 4K textured mesh generation | Texture and mesh generation | Reference only |
| [charbaby](charbaby) | [directed-games/charbaby](https://github.com/directed-games/charbaby) @ cc93f62 | MIT | Turns reference photos into a rigged, textured, realistic 3D character (headless, local) | Character creation from photos, body/head shaping and texture stages; outputs Three.js/WebGPU, Blender and Unreal (`src/head`, `src/rig`, `src/hair-studio`) | Reference only |
| [tela](tela) | [sfumato-ai/tela](https://github.com/sfumato-ai/tela) | BUSL-1.1 | Fast C++/CUDA image, video and upscaling inference with an OpenAI-compatible server | Local generation backend through the Tela bridge | Local server bridge |
| AutoWrap | [cgbox.jp article](https://cgbox.jp/2026/12/18/news-addon-autowrap/), [SuperHive](https://superhivemarket.com/products/autowrap) | Paid, 14.99 USD | Fits a mesh with existing topology and UVs to a sculpt or scan and bakes textures | Blender pre-processing before importing a character; not a Humanoit dependency | Outside tool |

## Tela bridge

`services/tela.mjs` proxies the local Tela server at `http://127.0.0.1:8765`
for the editor and the Companion. `src/app/tela-client.js` is the browser
client. Settings, Integrations, Tela stores the optional API key and the
on/off switch; the key never reaches the page.

1. Install Tela from `integrations/tela` (the README has the Windows installer).
2. Start it: `tela serve` (add `--api-key-file` if you use a key).
3. Open Settings, Integrations, Tela, and choose **Test Tela connection**.

## Rules

- Read the license before adding an integration to a product. Non-commercial
  and copyleft licenses apply to distribution, not only to the submodule.
- Keep weights, rigs, textures and datasets out of the repository. Users fetch
  or import them locally through Companion packages.
- A submodule is a pinned reference, not an installed feature. The "Wired"
  column says whether Humanoit code actually depends on it.
