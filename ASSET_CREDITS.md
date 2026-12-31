# Asset credits

All vehicle surfaces, equipment, tools, studio floor, signage, SVG controls and effects were authored procedurally for TAKT. The application uses browser system fonts. There are no downloaded models, image textures, HDR files, industrial CAD files, audio recordings or brand marks.

## Three.js r187 and addons

- **Authors** — Three.js authors, copyright 2010–2026.
- **Source** — [release source](https://github.com/mrdoob/three.js/tree/r187) and [MIT license](https://github.com/mrdoob/three.js/blob/r187/LICENSE).
- **Use** — Three.js renderer, OrbitControls, RoundedBoxGeometry, BufferGeometryUtils and the procedurally generated [RoomEnvironment](https://github.com/mrdoob/three.js/blob/r187/examples/jsm/environments/RoomEnvironment.js) used to generate reflections.
- **Modifications** — Library source unchanged. The scene adds light cards to the room instance before PMREM generation. Material shaders are customized at runtime. Vite bundles and minifies the imports.
- **Paths** — `node_modules/three/`, consumed by `src/` and bundled into `dist/assets/`.
- **Attribution** — Retain the copyright and MIT permission notice. The notice is in [THREE-LICENSE.txt](THREE-LICENSE.txt) and copied from `public/THREE-LICENSE.txt` into each build.

Development dependencies are pinned in the npm lockfile. They supply build, formatting and test tooling.
