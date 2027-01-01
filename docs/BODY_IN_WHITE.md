# Body-in-white

The body study uses the same compact car proportions as downstream assembly. It follows one carrier from a floor pan through unpainted dispatch. The rear roller lane serves the press and panel buffers. Lateral shuttles and overhead bridges bring parts to the main lane. Floor joining shares the first fixture. Framing and roof joining share the central fixture.

| Seconds | Operation | Observe |
| --- | --- | --- |
| 0-24 | Three eight-second press cycles | Feed, slide closure, forming behind the die, extraction and transfer of the hood, right front outer skin and roof |
| 18-25 | Door preparation | Turnover, outer and inner alignment, hem tool motion and shell staging |
| 24-36 | Floor fixture | Carrier arrival, locating and clamping, reinforcement delivery, four spots and release |
| 36-50 | Framing | Incoming floor, opposing sides, rocker and pillar connections |
| 47.6-60 | Roof | Bow delivery, vacuum pickup from the rear lane, traverse, alignment and seating |
| 60-68 | Joining | Bridge clearance, four roof spots, opening fixtures |
| 68-80 | Closure fit | Two door banks, hood and liftgate, initial door hinge check |
| 80-92 | Verification | Liftgate and hood hinge checks, moving sensor, operator gap check and terminal |
| 92-96 | Dispatch | Bare shell advances and stops ready for pretreatment |

## Assembly model

The 27 persistent roots belong to eight batches. The floor supports front and rear longitudinal sets, two cross members, firewall and rear body structure. Each side module supplies one rocker, body side, A/B/C pillars and front fender. The roof bows require both sides. The roof follows the bows. Four door shells then hood and tailgate complete the body. Front fenders travel with the side modules as a simplification.

A part has a home transform relative to the vehicle and a support frame before attachment. The same node travels with its mechanism and changes parent at the authored joint time. Rewinding restores the former parent and local pose. Blanks use separate geometry until the closed press conceals the switch at 3.76 s into each cycle. The formed parts remain in the build. The right front outer joins its door assembly in the hemming fixture. The other shells arrive preformed. There is no sheet deformation solver.

## Initial inspection

Use the completed-body camera and scrub from 84 to 92 s. Append `?debug` for targets and results. Rear datum, roof line, B pillar, door aperture, hood gap and front datum have vehicle-local coordinates. Records include vehicle, point, nominal, measured, signed deviation, tolerance and pass flag. Dimensions are synthetic millimetres. The default absolute threshold of 0.65 mm is an example configurable via `lab.cell.check.threshold` in development. Seek again to recalculate. No OEM limits or validated measurements are implied.

The next process must take the unpainted body with its installed closures and IDs. Pretreatment and spatial coating are pending. Use the assembly selector to view the separate later study. Entering the technical explorer never equips this carrier.
