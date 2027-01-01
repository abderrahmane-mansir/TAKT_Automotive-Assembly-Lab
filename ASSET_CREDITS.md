# V0.4 assets

- [Studio Small 09](https://polyhaven.com/a/studio_small_09) by Sergej Majboroda, Poly Haven. Local 1K HDR for studio lighting, distributed under [CC0](https://polyhaven.com/license).
- Crew GLB generated locally with workwear.mjs and Three.js GLTFExporter. Original TAKT meshes, no third-party human model or motion data. GLTFLoader and Meshopt decoder support use the Three.js distribution. Meshoptimizer copyright (C) 2016-2026 Arseny Kapoulkine, MIT, see bundled THREE-LICENSE.txt.

## V0.3.1.1

Workers, hand tools, hoists, stock carts, terminal and transit gates are original procedural Three.js geometry. The five owner-supplied automotive images informed the visual layout and handling poses. No source image, stock artwork or downloaded character is embedded. Review WebM files contain silent browser renders encoded using the locally installed Playwright FFmpeg tool. No encoder binary is bundled.

# Asset credits

All vehicle surfaces, equipment, tools, studio floor, signage, SVG controls and effects were authored procedurally for TAKT. The application uses browser system fonts. The studio HDR is the only downloaded art asset.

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
