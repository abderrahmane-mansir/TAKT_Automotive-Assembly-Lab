import { chromium } from "playwright";
(async () => {
  const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
  try {
    const p = await b.newPage({
      reducedMotion: "reduce",
      viewport: { width: 800, height: 500 },
    });
    await p.addInitScript(
      (quality) => localStorage.setItem("quality", quality),
      process.env.TAKT_QUALITY || "low",
    );
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto("http://localhost:5173/");
    await p.waitForSelector("[data-ready]", { timeout: 120000 });
    const info = await p.evaluate(async () => {
      const { scene, cell, line } = lab;
      const {
        Ray,
        Vector3: V,
        Box3: B,
        Triangle,
        DoubleSide,
      } = await import("/node_modules/three/build/three.module.js");
      function at(t) {
        line.update(t, 0x16487c);
        scene.updateMatrixWorld(true);
      }
      const get = (name) =>
        name === "sling"
          ? line.sling
          : name === "Body skid"
            ? line.skid
            : cell.body.getObjectByName(name) ||
              line.hall.getObjectByName(name);
      function triangles(node, limit, exclude) {
        const out = [];
        node.traverseVisible((m) => {
          if (!m.isMesh || m.isInstancedMesh) return;
          // After handoff the rear glass is a child of the tailgate. Compare
          // against the gate frame only, without testing the pane against itself.
          if (exclude)
            for (let part = m; part; part = part.parent)
              if (part === exclude) return;
          const g = m.geometry,
            a = g.attributes.position;
          function pt(i) {
            return new V()
              .fromBufferAttribute(a, g.index ? g.index.getX(i) : i)
              .applyMatrix4(m.matrixWorld);
          }
          for (let i = 0; i < (g.index?.count ?? a.count); i += 3) {
            const t = new Triangle(pt(i), pt(i + 1), pt(i + 2));
            const bb = new B().setFromPoints([t.a, t.b, t.c]);
            if (limit.intersectsBox(bb)) out.push({ t, bb });
          }
        });
        return out;
      }
      const ray = new Ray(),
        pt = new V();
      function test(t, r) {
        for (const [a, b] of [
          [t.a, t.b],
          [t.b, t.c],
          [t.c, t.a],
        ]) {
          ray.origin.copy(a);
          ray.direction.subVectors(b, a);
          const l = ray.direction.length();
          ray.direction.normalize();
          if (
            ray.intersectTriangle(r.a, r.b, r.c, false, pt) &&
            pt.distanceTo(a) < l - 0.0001 &&
            pt.distanceTo(a) > 0.0001
          )
            return true;
        }
      }
      const bounds = (n) => new B().setFromObject(n, true);
      function collision(a, b) {
        const box = bounds(a).intersect(bounds(b));
        if (box.isEmpty()) return false;
        const aa = triangles(a, box, b),
          bb = triangles(b, box, a);
        for (let x of aa)
          for (let y of bb)
            if (x.bb.intersectsBox(y.bb) && (test(x.t, y.t) || test(y.t, x.t)))
              return true;
        return false;
      }
      at(145);
      const result = {};
      // Assembly windows in simulation seconds. Single timestamps compare parts
      // that stay rigidly registered on one carrier throughout the lift.
      const pairs = [
        ["Selector side arm", "IP", 157, 161],
        ["Selector socket", "IP", 157, 161],
        ["Selector side arm", "RightAPillar", 157, 161],
        ["Selector side arm", "WS", 157, 161],
        ["Seat loader FL", "sling", 146, 152],
        ["sling", "SFL", 146, 152],
        ["CON", "SFL", 146, 149],
        ["Headliner", "IP", 143, 146.5],
        ["Floor trim", "IP", 143, 146.5],
        ["Headliner", "WS", 143, 146.5],
        ["Headliner", "Floor trim", 143, 146.5],
        ["FrontCrossMember", "GB", 155, 157],
        ["FrontLongitudinalMembers", "GB", 155, 157],
        ["FloorPan", "GB", 155, 157],
        ["HD", "GB", 155, 157],
        ["Cockpit loader", "WS vacuum frame", 144, 162],
        ["WS vacuum frame", "RoofPanel", 159, 162],
        ["SFR", "SHIFT", 149, 151.6],
        ["SFR", "Selector socket", 149, 151.6],
        ["Seat loader FR", "Selector socket", 149, 151.6],
        ["WFL", "Body skid", 158, 163],
        ["Trim fork", "WS", 143, 149],
        ["Trim fork", "WS vacuum frame", 143, 149],
        ["Trim fork", "Cockpit loader", 143, 149],
        ["Trim fork", "BF end clamp mast", 143, 149],
        ["AXFL", "Body skid", 155, 156.6],
        ["AXFL", "FloorPan", 155.8, 156.6],
        ["AXFL", "FrontLeftFender", 155.8, 156.6],
        ["AXFL", "FrontLongitudinalMembers", 155.8, 156.6],
        ["AXFL", "Marriage pallet", 156, 156],
        ["AXFL", "WFL", 155.2, 156],
        ["AXFR", "Body skid", 155, 156.6],
        ["AXFR", "FrontLongitudinalMembers", 155.8, 156.6],
        ["AXFR", "FrontRightFender", 155.8, 156.6],
        ["AXFR", "Marriage pallet", 156, 156],
        ["AXRL", "Body skid", 155, 156.6],
        ["AXRL", "FloorPan", 155.8, 156.6],
        ["AXRL", "LeftBodySide", 155.8, 156.6],
        ["AXRL", "Marriage pallet", 156, 156],
        ["AXRL", "RearBodyStructure", 155.8, 156.6],
        ["AXRL", "RearLongitudinalMembers", 155.8, 156.6],
        ["AXRR", "Body skid", 155, 156.6],
        ["AXRR", "FloorPan", 155.8, 156.6],
        ["AXRR", "RearBodyStructure", 155.8, 156.6],
        ["AXRR", "RearLongitudinalMembers", 155.8, 156.6],
        ["BF", "Body skid", 151.47, 154.5],
        ["BF", "FrontCrossMember", 152.5, 153.4],
        ["BF", "FrontLeftFender", 152.5, 153.4],
        ["BF", "FrontLongitudinalMembers", 153.3, 153.55],
        ["BF", "HD", 152.5, 153.4],
        ["BF", "ICE", 151.8, 156.6],
        ["BR", "Body skid", 151.47, 154.5],
        ["BR", "RearBodyStructure", 153.3, 153.55],
        ["BR", "RearCrossMember", 153.3, 153.55],
        ["BR", "RearLongitudinalMembers", 153.3, 153.55],
        ["BR", "TG", 152.5, 153.4],
        ["Cockpit loader", "LeftAPillar", 147.4, 149.6],
        ["Cockpit loader", "RoofPanel", 147.4, 149.6],
        ["Cockpit loader", "SFL", 147.4, 149.6],
        ["Cockpit loader", "WS", 144, 161],
        ["CON", "Floor trim", 147.5, 148.5],
        ["CON", "RoofPanel", 146, 148],
        ["EX", "AXFL", 156, 156],
        ["EX", "AXFR", 156, 156],
        ["EX", "AXRL", 156, 156],
        ["EX", "AXRR", 156, 156],
        ["EX", "BR", 155.8, 156.6],
        ["EX", "FloorPan", 155.8, 156.6],
        ["EX", "FrontCrossMember", 156.1, 156.6],
        ["EX", "FrontLongitudinalMembers", 155.8, 156.6],
        ["EX", "Marriage pallet", 156, 156],
        ["EX", "RearBodyStructure", 155.8, 156.6],
        ["EX", "RearCrossMember", 155.8, 156.6],
        ["EX", "RearLongitudinalMembers", 155.8, 156.6],
        ["EX", "SFL", 155.2, 156],
        ["Headliner", "BF end clamp mast", 143, 146.5],
        ["Floor trim", "BF end clamp mast", 143, 146.5],
        ["Floor trim", "BF", 143, 146.5],
        ["Floor trim", "Firewall", 144, 146.5],
        ["Floor trim", "HD", 144, 146.46],
        ["Floor trim", "RoofCrossMembers", 144, 146.5],
        ["FrontLeftFender", "WFL", 159.9, 161.2],
        ["GB", "AXFR", 156, 156],
        ["GB", "ICE", 155.3, 156.6],
        ["GB", "Marriage pallet", 156, 156],
        ["GB", "WFL", 155.2, 156],
        ["Headliner", "HD", 144, 146],
        ["Headliner", "RoofCrossMembers", 144, 146.46],
        ["Headliner", "RoofPanel", 144, 146.5],
        ["ICE", "AXFL", 156, 156],
        ["ICE", "AXFR", 156, 156],
        ["ICE", "Body skid", 155, 156.6],
        ["ICE", "EX", 156, 156],
        ["ICE", "Firewall", 155.8, 156.6],
        ["ICE", "FloorPan", 155.8, 156.6],
        ["ICE", "FrontCrossMember", 151.9, 156.6],
        ["ICE", "FrontLongitudinalMembers", 155.8, 156.6],
        ["ICE", "HD", 151.8, 156.6],
        ["ICE", "Marriage pallet", 156, 156],
        ["ICE", "Retractable skid rail", 155, 156],
        ["ICE", "RoofPanel", 155, 157.5],
        ["ICE", "WS", 151.8, 160.6],
        ["ICE", "WS vacuum frame", 155, 157],
        ["IP", "Cockpit loader", 147.4, 149.6],
        ["IP", "CON", 144, 151.6],
        ["IP", "Firewall", 148, 150],
        ["IP", "Floor trim", 148, 150],
        ["IP", "HD", 144, 150],
        ["IP", "Headliner", 144, 150],
        ["IP", "LeftAPillar", 147.4, 148.9],
        ["IP", "LeftBPillar", 148, 149.6],
        ["IP", "RightAPillar", 144, 150],
        ["IP", "RoofCrossMembers", 144, 150],
        ["IP", "RoofPanel", 147.4, 148.9],
        ["IP", "SFL", 144, 151.6],
        ["IP", "SFR", 144, 151.6],
        ["IP", "sling", 144, 149.6],
        ["IP", "Trim fork", 144, 149],
        ["IP", "WS", 159, 160.6],
        ["IP", "WS vacuum frame", 144, 161],
        ["LeftBodySide", "WRL", 162, 163.2],
        ["Marriage pallet", "Body skid", 155, 156.6],
        ["Marriage pallet", "FloorPan", 155, 157.5],
        ["Marriage pallet", "Retractable skid rail", 155, 157.5],
        ["Marriage pallet", "Wheel runway", 155, 158.5],
        ["Rear glass", "RoofPanel", 159, 160.65],
        ["Rear glass", "TG", 159, 160.65],
        ["Seat loader FL", "Floor trim", 149, 152],
        ["Seat loader FL", "Headliner", 146, 152],
        ["Seat loader FL", "IP", 149, 152],
        ["Seat loader FL", "LeftAPillar", 149, 152],
        ["Seat loader FL", "LeftBPillar", 149, 152],
        ["Seat loader FL", "RoofPanel", 146, 152],
        ["Seat loader FL", "SFL", 148.9, 152],
        ["Seat loader FR", "Headliner", 146, 152],
        ["Seat loader FR", "RoofPanel", 146, 152],
        ["Seat loader FR", "SFR", 149, 152],
        ["Seat loader FR", "SHIFT", 147, 152],
        ["Seat loader RL", "Floor trim", 146.5, 149.5],
        ["Seat loader RL", "Headliner", 146, 152],
        ["Seat loader RL", "LeftCPillar", 146, 149.45],
        ["Seat loader RL", "RoofPanel", 146, 152],
        ["Seat loader RL", "SRL", 146.4, 149.4],
        ["Seat loader RR", "Headliner", 146, 152],
        ["Seat loader RR", "RoofPanel", 146, 152],
        ["Selector side arm", "RoofPanel", 157, 160.5],
        ["Selector side arm", "SFR", 157.75, 160],
        ["Selector socket", "RoofPanel", 157, 160.5],
        ["Selector socket", "SFR", 157.75, 160],
        ["SFL", "CON", 149.4, 151.6],
        ["SFL", "Floor trim", 149.4, 151.6],
        ["SFL", "FloorPan", 150.6, 151.2],
        ["SFL", "Headliner", 149.4, 151.6],
        ["SFL", "LeftAPillar", 149.4, 151.6],
        ["SFL", "LeftBPillar", 149.4, 151.6],
        ["SFL", "LeftCPillar", 150.6, 151.2],
        ["SFL", "RoofPanel", 146, 152],
        ["SFR", "CON", 149.4, 151.6],
        ["SFR", "RoofPanel", 146, 152],
        ["SHIFT", "IP", 158, 159.15],
        ["SHIFT", "RightAPillar", 157.7, 159.2],
        ["SHIFT", "Selector side arm", 158, 159.15],
        ["SHIFT", "SFR", 158, 159.15],
        ["SHIFT", "WS", 158.9, 159.2],
        ["sling", "RoofPanel", 146, 150],
        ["SRL", "CON", 147.5, 148.5],
        ["SRL", "Floor trim", 148.1, 148.5],
        ["SRL", "FloorPan", 148.1, 148.5],
        ["SRL", "Headliner", 146.4, 148.5],
        ["SRL", "LeftCPillar", 146.4, 148.5],
        ["SRL", "RoofPanel", 146, 152],
        ["SRR", "RoofPanel", 146, 152],
        ["Trim fork", "BF", 144, 148.4],
        ["Trim fork", "HD", 144, 148],
        ["Trim fork", "RoofPanel", 144, 147.6],
        ["WFL", "FloorPan", 160.5, 161.1],
        ["Rear glass", "Headliner", 159, 160.65],
        ["WS", "HD", 159, 160.65],
        ["WS", "Headliner", 159, 160.6],
        ["WS", "RoofPanel", 159, 160.65],
        ["WS", "Selector socket", 159, 160.6],
      ];
      const refs = pairs.map(([a, b, start, end]) => [
        a + " vs " + b,
        get(a),
        get(b),
        start,
        end,
      ]);
      for (let i = 2860; i <= 3270; i++) {
        const t = i / 20;
        at(t);
        for (let [key, a, b, s, e] of refs) {
          if (t < s || t > e || result[key]) continue;
          if (!a || !b) result[key] = "missing";
          else if (collision(a, b))
            result[key] = [
              t,
              ...pt
                .clone()
                .sub(cell.body.position)
                .toArray()
                .map((x) => +x.toFixed(4)),
            ];
        }
      }
      // Verify the pane follows the vacuum loader until it seats in the frame.
      for (let i = 146 * 30; i <= 151 * 30; i++) {
        const t = i / 30;
        at(t);
        for (const { node, pane, loader } of line.stations) {
          if (collision(pane, node)) {
            result[pane.name] ??= [
              t,
              ...pt.clone().sub(cell.body.position).toArray(),
            ];
          }
          const pos = pane.getWorldPosition(new V());
          const grip = loader.getWorldPosition(new V());
          if (t < 149 && pos.distanceTo(grip) > 0.0001)
            result["pad " + node.name] = t;
          if (
            t >= 149 &&
            pos.distanceTo(node.getWorldPosition(new V())) > 0.0001
          )
            result["mount " + node.name] = t;
        }
      }
      // Sample every moving tool around the roof through closure refit.
      const roof = get("RoofPanel");
      for (let i = 1440; i <= 1670; i++) {
        const t = i / 10;
        at(t);
        const bb = bounds(roof);
        line.hall.traverseVisible((n) => {
          if (!n.isMesh || n.isInstancedMesh) return;
          if (!n.geometry.boundingBox) n.geometry.computeBoundingBox();
          if (
            !n.geometry.boundingBox
              .clone()
              .applyMatrix4(n.matrixWorld)
              .intersectsBox(bb)
          )
            return;
          if (collision(roof, n))
            result["Roof vs " + (n.name || n.parent.name || n.id)] ??= t;
        });
      }
      // The carrier, jacks and pallet must remain below or outside the car
      // throughout both departure movements. Validation equipment retracts too.
      const supports = [
        line.skid,
        line.powertrain.deck,
        ...line.powertrain.hoists.flatMap(({ arm, post }) => [arm, post]),
        ...line.powertrain.rails.map(({ bridge }) => bridge),
        get("Trim fork"),
        get("Trim fork carriage"),
        get("Trim feed guide"),
      ];
      for (let i = 3360; i <= 3840; i++) {
        const t = i / 20;
        at(t);

        const hull = new B(
          new V(-2.3, -0.002, -1.15),
          new V(2.3, 1.56, 1.15),
        ).translate(cell.body.position);
        for (const support of supports)
          if (bounds(support).intersectsBox(hull))
            result["Exit vs " + support.name] ??= t;
      }
      at(170);
      const corridor = new B(
        new V(31.69, 0.629, -0.965),
        new V(50.3, 2.18, 0.965),
      );
      const issues = [];
      line.hall.traverseVisible((m) => {
        if (
          !m.isMesh ||
          m.isInstancedMesh ||
          !bounds(m).intersectsBox(corridor)
        )
          return;
        const hits = triangles(m, corridor).filter(({ t }) =>
          corridor.intersectsTriangle(t),
        );
        if (hits.length) {
          const bb = new B();
          for (let h of hits) bb.union(h.bb);
          issues.push([
            m.name || m.parent.name || m.id,
            bb.min.toArray(),
            bb.max.toArray(),
          ]);
        }
      });
      if (issues.length) result.exit = issues;
      // Check the line's own materials rather than the hidden Explorer car.
      const nose = get("BF");
      const finish = nose.children.find(
        (m) => m.material.isMeshPhysicalMaterial && !m.material.transparent,
      );
      const lamp = nose.children.find(
        (m) => m.material.emissive?.getHex() === 0xe5f5ff,
      );
      if (
        !finish ||
        finish.material.side !== DoubleSide ||
        finish.material.color.getHex() !== 0x16487c
      )
        result.finish = "missing exterior colour";
      line.update(173.5, 0x9c3315);
      if (!lamp || lamp.material.emissiveIntensity < 1)
        result.lamp = "failed light test";
      if (finish?.material.color.getHex() !== 0x9c3315)
        result.repaint = "stale bumper colour";
      at(145);
      if (
        cell.body.getObjectByName("SHIFT") ||
        cell.body.getObjectByName("ICE") ||
        cell.body.getObjectByName("WS")
      )
        result.rewind = "premature assembly";
      at(156.55);
      if (
        !cell.body.getObjectByName("GB") ||
        !cell.body.getObjectByName("ICE") ||
        cell.body.getObjectByName("SHIFT")
      )
        result.marriage = "wrong handoff";
      at(161);
      if (
        !cell.body.getObjectByName("WS") ||
        !cell.body.getObjectByName("SHIFT")
      )
        result.final = "missing trim";
      if (Object.keys(result).length) throw Error(JSON.stringify(result));
      return { pairs: refs.length, exitObstructions: issues.length };
    });
    if (errors.length) throw Error(errors.join(", "));
    console.log(info);
  } finally {
    await b.close();
  }
})();
