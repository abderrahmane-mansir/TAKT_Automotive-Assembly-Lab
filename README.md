# TAKT — Assembly Lab
An independent 3D study by Abderrahmane MANSIR. All geometry is generated in main.js. No external models, API keys or server needed.

Open index.html in a WebGL 2 browser. For static hosting, upload index.html and app.js together. To edit, run npm ci and npm run build after changes to main.js. Change vehicle() for the body and trim, robot() for link lengths and target paths, frame() for station sequencing and camera motion. The arm solver uses a rotating base and two planar links. Adjust the inverse kinematics constants together with the physical link lengths.

The tour moves from an overview through welding, paint, fit-out and inspection. Drag to take control. Station buttons frame the selected workstation. The slider seeks within the repeating eight-second cycle. Inject defect jumps to inspection, holds the simulated line, and requires rework. CSV includes completed cycles only. Reload to clear the session.

The cars are staged illustrations. The shell, paint and wheel installation are simplified. The line omits stamping, powertrain marriage, interior installation, curing and many tests. Tool paths are illustrative, with no collision or reach validation. Torque readings and thresholds are fictional. The gate represents a check against stored tool data. No model infers torque from images. Counts reflect simulated releases, including after manual seeking. No Renault data or affiliation.

## Review with a production manager
Ask which handoff looks least credible, where a failed fastening result should hold the unit, and how the operator would verify release. Revise that step before adding more machinery.

## LinkedIn draft
My dad works in automotive production. I wanted to build something he could pick apart in 30 seconds.

So I built TAKT, a little 3D assembly line that runs in a browser. I made the car and every yellow robot arm from geometry in code.

My favorite part is what happens when a wheel fastening misses its target. The line holds, you request rework, and the event shows up in a CSV. All the readings are simulated.

For the people who work on real lines, where would you catch that fault?
