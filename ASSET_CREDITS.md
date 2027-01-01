# TAKT 2.0 asset credits

All runtime art is local. These assets are free to redistribute under the linked terms. The original engineering visualization is independent and uses no vehicle brand logos.

| Source and license | Author | Local use |
| --- | --- | --- |
| [Concrete Floor 02](https://polyhaven.com/a/concrete_floor_02) / [CC0](https://polyhaven.com/license) | Rob Tuytel, Poly Haven | Converted the 2K diffuse to a neutral luminance texture and the 1K GL normal and packed ambient occlusion, roughness and metalness channels to WebP. Files are `public/assets/textures/floor.webp`, `floor_n.webp` and `floor_arm.webp`. |
| [MakeHuman base.obj](https://github.com/makehumancommunity/makehuman/blob/master/makehuman/data/3dobjs/base.obj) / [CC0](https://github.com/makehumancommunity/makehuman/blob/master/LICENSE.md) | Data Collection AB, Joel Palmius and Jonas Hauquier, as credited in the OBJ header | Extracted, scaled and reoriented head and hand geometry for the crew. Included in `assets-source/blender/modules.blend` and `public/assets/vehicles/modules-full.glb` and `modules-lite.glb`. No external motion recordings. |
| [Studio Small 09](https://polyhaven.com/a/studio_small_09) / [CC0](https://polyhaven.com/license) | Sergej Majboroda, Poly Haven | Existing 1K environment at `public/assets/environment/studio.hdr` used in factory lighting. The inspection environment uses original softbox lighting. |

The two compressed GLBs also contain original upholstery, wheel, brake and worker components produced by [model.py](assets-source/scripts/model.py). The remaining WebP pairs are generated with [surfaces.py](assets-source/scripts/surfaces.py) for machined surfaces, coatings, grain, perforations, diamond plate and woven fabric. [workwear.mjs](workwear.mjs) supplies the original boot mesh in `public/assets/characters/crew.glb`. The shell, closures, studio, equipment, tooling, fixtures and animation are project code.

## Rebuilding the modules

The committed assets suffice for playback. To rebuild, run from the project root with a separate Python 3.11 environment. [sources.py](assets-source/scripts/sources.py) retrieves only the four CC0 inputs into the ignored `.qa/source` directory.

```sh
python -m pip install bpy==4.3.0 "numpy<2" pillow
python assets-source/scripts/sources.py
python assets-source/scripts/surfaces.py
python assets-source/scripts/model.py
npx --yes --package=@gltf-transform/cli@4.2.1 gltf-transform meshopt .qa/modules-full.glb public/assets/vehicles/modules-full.glb --level medium
npx --yes --package=@gltf-transform/cli@4.2.1 gltf-transform meshopt .qa/modules-lite.glb public/assets/vehicles/modules-lite.glb --level medium
```

## Historical assets

### V0.4 assets

- [Studio Small 09](https://polyhaven.com/a/studio_small_09) by Sergej Majboroda, Poly Haven. Local 1K HDR for studio lighting, distributed under [CC0](https://polyhaven.com/license).
- Crew GLB generated locally with workwear.mjs and Three.js GLTFExporter. Original TAKT meshes, no third-party human model or motion data. GLTFLoader and Meshopt decoder support use the Three.js distribution. Meshoptimizer copyright (C) 2016-2026 Arseny Kapoulkine, MIT, see bundled THREE-LICENSE.txt.

### V0.3.1.1

Workers, hand tools, hoists, stock carts, terminal and transit gates are original procedural Three.js geometry. The five owner-supplied automotive images informed the visual layout and handling poses. No source image, stock artwork or downloaded character is embedded. Review WebM files contain silent browser renders encoded using the locally installed Playwright FFmpeg tool. No encoder binary is bundled.


## Three.js r187 and addons

- **Authors** — Three.js authors, copyright 2010–2026.
- **Source** — [release source](https://github.com/mrdoob/three.js/tree/r187) and [MIT license](https://github.com/mrdoob/three.js/blob/r187/LICENSE).
- **Use** — Three.js renderer, OrbitControls, RoundedBoxGeometry, BufferGeometryUtils and the procedurally generated [RoomEnvironment](https://github.com/mrdoob/three.js/blob/r187/examples/jsm/environments/RoomEnvironment.js) used to generate reflections.
- **Modifications** — Library source unchanged. The scene adds light cards to the room instance before PMREM generation. Material shaders are customized at runtime. Vite bundles and minifies the imports.
- **Paths** — `node_modules/three/`, consumed by `src/` and bundled into `dist/assets/`.
- **Attribution** — Retain the copyright and MIT permission notice. The notice is in [THREE-LICENSE.txt](THREE-LICENSE.txt) and copied from `public/THREE-LICENSE.txt` into each build.

Development dependencies are pinned in the npm lockfile. They supply build, formatting and test tooling.

## V0.3.1

The warehouse geometry, trusses, utilities, conveyors, fixtures, modular body panels, engine, seats, tire tread, brake parts and service stands were created for this repository in TypeScript. No third-party artwork, CAD, reference images or commercial assets were imported. The screenshots in docs/shots are local Playwright captures of this application. Three.js r187 remains the only runtime package, under the MIT license documented above.
