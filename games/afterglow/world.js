import * as T from "./three.js";
import { center, slope, distance } from "./physics.js?infinite=1";
import { random } from "../shared/art.js";
const cube = new T.BoxGeometry(),
  flat = new T.PlaneGeometry();
function mat(color) {
  return new T.MeshBasicMaterial({ color });
}
function metal(color) {
  return new T.MeshStandardMaterial({
    color,
    metalness: 0.26,
    roughness: 0.33,
  });
}
function put(g, geo, m, x, y, z) {
  let obj = new T.Mesh(geo, m);
  obj.position.set(x, y, z);
  g.add(obj);
  return obj;
}
function box(g, m, x, y, z, w, h, l) {
  let b = put(g, cube, m, x, y, z);
  b.scale.set(w, h, l);
  return b;
}
function texture(w, h, fn) {
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  fn(el.getContext("2d"), w, h);
  const tex = new T.CanvasTexture(el);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapT = tex.wrapS = T.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}
const soft = texture(128, 128, (c) => {
  let g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "#fff");
  g.addColorStop(0.35, "#ffffff77");
  g.addColorStop(1, "#ffffff00");
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
});
function bloom(g, x, y, z, w, h, color, opacity = 0.8) {
  let light = put(
    g,
    flat,
    new T.MeshBasicMaterial({
      color,
      map: soft,
      transparent: true,
      opacity,
      blending: T.AdditiveBlending,
      depthWrite: false,
      side: T.DoubleSide,
    }),
    x,
    y,
    z,
  );
  light.scale.set(w, h, 1);
  return light;
}
function pool(g, x, z, w, l, color, amount) {
  const p = bloom(g, x, 0.032, z, w, l, color, amount);
  p.rotation.x = -Math.PI / 2;
  return p;
}
// Extrude bodywork through successive cross-sections along the chassis.
function shell(g, m, rows) {
  let vertices = [],
    last;
  for (let [z, w, base, top, taper] of rows) {
    const ring = [
      [-w, base, z],
      [-w, (base + top) * 0.5, z],
      [-w * taper, top, z],
      [w * taper, top, z],
      [w, (base + top) * 0.5, z],
      [w, base, z],
    ];
    if (last)
      for (let i = 0; i < 6; i++) {
        let j = (i + 1) % 6;
        vertices.push(
          ...last[i],
          ...ring[i],
          ...ring[j],
          ...last[i],
          ...ring[j],
          ...last[j],
        );
      }
    if (!last || z === rows.at(-1)[0])
      for (let i = 1; i < 5; i++)
        vertices.push(...ring[0], ...ring[i], ...ring[i + 1]);
    last = ring;
  }
  let geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geo.computeVertexNormals();
  m.side = T.DoubleSide;
  put(g, geo, m, 0, 0, 0);
}
function car(player = false) {
  const g = new T.Group(),
    paint = metal(0x008aff),
    carbon = metal(0x090c19),
    glass = metal(0x101733),
    light = mat(0xff2244),
    chrome = metal(0xa6bfd2);
  g.userData.paint = paint;
  shell(g, paint, [
    [-2.24, 0.87, 0.24, 0.61, 0.94],
    [-1.68, 1.05, 0.19, 0.84, 0.88],
    [-0.9, 1.01, 0.18, 0.79, 0.9],
    [0.86, 1.07, 0.18, 0.88, 0.88],
    [1.56, 1.09, 0.2, 0.96, 0.89],
    [2.16, 1.01, 0.24, 0.86, 0.94],
  ]);
  shell(g, glass, [
    [-1.08, 0.91, 0.73, 0.82, 0.88],
    [-0.41, 0.86, 0.78, 1.32, 0.79],
    [0.51, 0.86, 0.8, 1.34, 0.8],
    [1.5, 0.92, 0.82, 0.94, 0.93],
  ]);
  box(g, paint, 0, 1.34, 0.05, 1.4, 0.055, 1.04);
  box(g, carbon, 0, 0.63, 2.17, 1.96, 0.32, 0.055);
  box(g, carbon, 0, 0.23, 2.16, 2.06, 0.19, 0.14);
  box(g, light, 0, 0.7, 2.205, 1.91, 0.035, 0.01);
  for (let side of [-1, 1]) {
    box(g, mat(0xf4feff), side * 0.67, 0.55, -2.25, 0.4, 0.065, 0.02);
    box(g, light, side * 0.68, 0.63, 2.208, 0.49, 0.085, 0.01);
    box(g, carbon, side * 1.04, 0.23, 0, 0.08, 0.15, 2.3);
    for (let z of [-1.41, 1.41]) {
      const tire = put(
        g,
        new T.CylinderGeometry(0.375, 0.375, 0.29, 20),
        carbon,
        side * 0.98,
        0.385,
        z,
      );
      tire.rotation.z = Math.PI / 2;
      if (!player) continue;
      for (let [r, col, x] of [
        [0.278, chrome, 1.132],
        [0.252, carbon, 1.14],
        [0.088, chrome, 1.151],
      ]) {
        const hub = put(
          g,
          new T.CylinderGeometry(r, r, 0.015, 18),
          col,
          side * x,
          0.385,
          z,
        );
        hub.rotation.z = Math.PI / 2;
      }
      for (let j = 0; j < 5; j++)
        box(g, chrome, side * 1.15, 0.385, z, 0.016, 0.032, 0.49).rotation.x =
          (j * Math.PI) / 5;
    }
    if (!player) continue;
    box(g, paint, 0.79 * side, 1.08, 0.99, 0.09, 0.11, 1.28).rotation.x = 0.39;
    box(g, paint, side * 1.05, 1, -0.59, 0.23, 0.12, 0.19);
    box(g, chrome, side * 0.72, 0.24, 2.25, 0.32, 0.105, 0.02);
    box(g, carbon, side * 0.72, 0.24, 2.27, 0.25, 0.074, 0.02);
    for (let j = 0; j < 4; j++)
      box(
        g,
        mat(0xff8899),
        side * (0.49 + j * 0.13),
        0.68,
        2.22,
        0.056,
        0.135,
        0.012,
      );
    bloom(g, side * 0.68, 0.68, 2.24, 1.6, 0.55, 0xff153c);
    pool(g, side * 0.71, 3.2, 0.98, 5, 0xff1255, 0.78);
  }
  pool(g, 0, -4.8, 5, 9, 0x6ddfff, 0.48);
  if (player) {
    const wing = new T.Group(),
      stripes = new T.Group();
    g.add(wing, stripes);
    Object.assign(g.userData, { wing, stripes });
    for (let k of [-1, 1]) {
      box(wing, carbon, k * 0.64, 1.04, 1.88, 0.065, 0.36, 0.15);
      box(wing, paint, k * 1.06, 1.22, 1.91, 0.046, 0.17, 0.44);
      box(stripes, carbon, k * 0.135, 1.373, 0.05, 0.18, 0.01, 1.04);
      box(
        stripes,
        carbon,
        k * 0.135,
        0.914,
        1.84,
        0.18,
        0.014,
        0.65,
      ).rotation.x = 0.166;
    }
    box(wing, carbon, 0, 1.2, 1.9, 2.15, 0.075, 0.33);
    box(wing, paint, 0, 1.21, 2.068, 2.12, 0.03, 0.01);
    for (let j = 0; j < 5; j++)
      box(g, carbon, 0, 1.318 - 0.074 * j, 0.68 + j * 0.18, 1.42, 0.025, 0.11);
    const plate = texture(256, 72, (c) => {
      c.fillStyle = "#fffacb";
      c.fillRect(0, 0, 256, 72);
      c.font = "900 48px monospace";
      c.fillStyle = "#111831";
      c.fillText("ARCADE", 41, 53);
    });
    box(
      g,
      new T.MeshBasicMaterial({ map: plate }),
      0,
      0.484,
      2.222,
      0.49,
      0.14,
      0.019,
    );
    pool(g, 0, 0, 4, 6, 0x199dff, 0.7);
  }
  return g;
}
function roadTexture() {
  return texture(1024, 2048, (c, w, h) => {
    const rnd = random(151);
    c.fillStyle = "#191a32";
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 76000; i++) {
      c.fillStyle = i % 2 ? "#64759027" : "#0403164a";
      c.fillRect(rnd() * w, rnd() * h, rnd() * 5, rnd() * 3);
    }
    for (let i = 0; i < 14000; i++) {
      const pink = i % 2,
        y = rnd() * h,
        dist = rnd() ** 2 * 0.47,
        x = pink ? 1 - dist : dist;
      c.fillStyle = pink ? "#ff2c9330" : "#23cfff29";
      c.fillRect(x * w, y, 2 + rnd() * 13, rnd() * 2.2);
    }
    for (let x of [64, 960]) {
      c.fillStyle = "#ffeac1";
      c.fillRect(x, 0, 6, h);
    }
    for (let x of [288, 512, 736])
      for (let y = 0; y < h; y += 512) {
        c.fillStyle = "#c4d7fe";
        c.fillRect(x - 4, y, 8, 202);
      }
  });
}
function skyline() {
  return texture(512, 1024, (c, w, h) => {
    let rnd = random(828);
    c.fillStyle = "#0b112b";
    c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32)
      for (let x = 0; x < w; x += 24) {
        c.fillStyle =
          rnd() < 0.71
            ? "#1b2044"
            : ["#76cbff", "#425887", "#b7cdff", "#ffc69f", "#7151ac"][
                Math.floor(rnd() * 5)
              ];
        c.fillRect(x + 3, y + 6, 17, 14);
      }
  });
}
function strip(material, bend, start, end, x, width, y) {
  let pos = [],
    uv = [],
    idx = [];
  for (let z = start, i = 0; z <= end; z += 2, i += 2) {
    for (let k of [-1, 1]) {
      pos.push(center(z, bend) + x + (k * width) / 2, y, -z);
      uv.push((k + 1) / 2, z / 36);
    }
    if (i) idx.push(i - 2, i - 1, i, i, i - 1, i + 1);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  return new T.Mesh(geo, material);
}
export function world(canvas) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(57, 1, 0.1, 320);
  scene.fog = new T.Fog(0x513574, 42, 218);
  const theme = [
    [0x55faff, 0xff3198, 0x513574],
    [0x87ff8b, 0x36baff, 0x203965],
    [0xff9a3d, 0xb977ff, 0x4d1a55],
  ];
  const hemi = new T.HemisphereLight(0xddeaff, 0x493271, 1.8),
    sun = new T.DirectionalLight(0xffcbda, 2.4);
  sun.position.set(-2, 7, 1);
  scene.add(hemi, sun);
  const neon = new T.PointLight(0x28dfff, 55, 12),
    pink = new T.PointLight(0xff27af, 52, 13);
  scene.add(neon, pink);
  const hero = car(true);
  scene.add(hero);
  const jet = [];
  for (const side of [-1, 1]) {
    jet.push(bloom(hero, side * 0.72, 0.26, 2.34, 1.1, 0.73, 0x54fdff, 1.5));
    jet.push(pool(hero, side * 0.72, 3.9, 1.15, 4, 0x05eaff, 1.55));
  }
  const smoke = Array.from({ length: 22 }, () => {
    const puff = new T.Sprite(
      new T.SpriteMaterial({
        map: soft,
        transparent: true,
        depthWrite: false,
        color: 0xd2cfff,
      }),
    );
    puff.visible = false;
    scene.add(puff);
    return puff;
  });
  let lastPuff = 0,
    puffIndex = 0;
  const shade = put(
    hero,
    flat,
    new T.MeshBasicMaterial({
      map: soft,
      color: 0x000010,
      transparent: true,
      opacity: 0.97,
      depthWrite: false,
    }),
    0,
    0.04,
    0,
  );
  shade.rotation.x = -Math.PI / 2;
  shade.scale.set(4.8, 7, 1);

  const traffic = Array.from({ length: 10 }, () => car());
  scene.add(...traffic);
  let city = new T.Group(),
    route = null;
  const asphalt = new T.MeshBasicMaterial({ map: roadTexture() });
  const front = new T.MeshBasicMaterial({ map: skyline() }),
    cyan = mat(0x55faff),
    rose = mat(0xff3198),
    rail = mat(0x1c2044);
  const towers = new T.InstancedMesh(cube, front, 110),
    signs = new T.InstancedMesh(cube, cyan, 260),
    lines = new T.InstancedMesh(cube, rose, 260),
    supports = new T.InstancedMesh(cube, rail, 240);
  const tmp = new T.Object3D();
  const glowMat = texture(256, 256, (c) => {
    let g = c.createRadialGradient(128, 128, 1, 128, 128, 128);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(1, "#00000000");
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
  });
  const reflections = [cyan, rose].map(
    (m) =>
      new T.InstancedMesh(
        flat,
        new T.MeshBasicMaterial({
          map: glowMat,
          color: m.color,
          transparent: true,
          opacity: 0.94,
          blending: T.AdditiveBlending,
          depthWrite: false,
        }),
        32,
      ),
  );
  const batches = [towers, signs, lines, supports, ...reflections];
  for (const batch of batches) {
    batch.frustumCulled = false;
    scene.add(batch);
  }
  // The window length is a multiple of both the road texture (36 m) and
  // the spacing between city blocks (14 m). Keep WebGL coordinates local.
  const windowLength = 504;
  let chunk = -1,
    origin = 0;
  function block(batch, x, y, z, w, h, d, rot = 0) {
    tmp.position.set(x, y, origin - z);
    tmp.rotation.set(rot, 0, 0);
    tmp.scale.set(w, h, d);
    tmp.updateMatrix();
    batch.setMatrixAt(batch.count++, tmp.matrix);
  }
  function cityBlocks(base, bend) {
    for (let b of batches) b.count = 0;
    for (let k = base - 2; k < base + 16; k++) {
      const z = k * 14,
        x = center(z, bend),
        rnd = random((k + 11) * 7189);
      for (let side of [-1, 1]) {
        const light = side === 1 ? lines : signs;
        for (let j = 0; j < 2; j++) {
          const width = 8 + 5 * rnd(),
            h = 6 + 32 * rnd() + 12 * j,
            xx = x + side * (20 + j * 17 + 4 * rnd());
          block(towers, xx, h / 2 - 3, z, width, h, 12);
          block(
            light,
            xx - side * (width / 2 + 0.05),
            h / 2 - 3,
            z + 5.9,
            0.25,
            h,
            0.25,
          );
          if (k % 3 === 0)
            for (let t = 0; t < 4; t++)
              block(light, xx, h - 3.5 - t * 1.1, z + 6.13, width, 0.32, 0.23);
        }
        block(supports, x + side * 9.1, 3.2, z, 0.18, 6.4, 0.18);
        block(light, x + side * 8, 6.4, z, 2.4, 0.14, 0.24);
        block(light, x + side * 9.1, 5.8, z, 0.22, 1.34, 0.23);
        block(
          reflections[side === 1 ? 1 : 0],
          x + side * 6.9,
          0.018,
          z - 1,
          3.3,
          16,
          1,
          -Math.PI / 2,
        );
      }
      if (k % 5 === 3) {
        for (let side of [-1, 1])
          block(supports, x + side * 9.6, 3.8, z, 0.4, 7.6, 0.6);

        block(supports, x, 7.65, z, 20, 1.1, 0.6);
        block(lines, x, 7.18, z - 0.36, 19, 0.15, 0.05);
        for (let j = -2; j <= 2; j++)
          block(signs, x + 3.4 * j, 7.76, z - 0.36, 1.9, 0.22, 0.05);
      }
    }
    for (const b of batches) b.instanceMatrix.needsUpdate = true;
  }
  function build(r) {
    scene.remove(city);
    for (let mesh of city.children)
      if (mesh.geometry !== cube) mesh.geometry.dispose();
    city = new T.Group();
    scene.add(city);
    route = r;
    chunk = -999;
    origin = 0;
    if (!r.infinite)
      palette(r.name === "Marina" ? 0 : r.name === "Skyway" ? 1 : 2);
    const end = (r.infinite ? windowLength : r.length) + 260;
    const band = (m, x, w, y) => {
      const mesh = strip(m, r.bend, -40, end, x, w, y);
      if (r.infinite) {
        mesh.userData.offset = x;
        mesh.userData.halfWidth = w / 2;
        mesh.frustumCulled = false;
      }
      city.add(mesh);
    };
    band(asphalt, 0, 18, 0);
    for (const side of [-1, 1]) {
      band(rail, side * 10, 3, 0.08);
      band(side === 1 ? rose : cyan, side * 8.62, 0.18, 0.115);
      band(side === 1 ? rose : cyan, side * 8.97, 0.08, 0.125);
    }
    if (r.infinite) return;
    const fx = center(r.length, r.bend);
    box(city, cyan, fx, 6.2, -r.length, 18, 0.34, 0.5);
    for (let side of [-1, 1])
      box(city, rose, fx + side * 8.5, 3, -r.length, 0.32, 6, 0.35);
    for (let i = 0; i < 32; i++)
      box(
        city,
        (i + Math.floor(i / 16)) % 2 ? cyan : rail,
        fx - 7.5 + (i % 16),
        0.02,
        -r.length + Math.floor(i / 16),
        1,
        0.02,
        1,
      );
  }
  const colors = theme.map((set) => set.map((hex) => new T.Color(hex)));
  function palette(id, blend = 0) {
    const target = colors[id],
      next = colors[(id + 1) % colors.length];
    cyan.color.copy(target[0]).lerp(next[0], blend);
    rose.color.copy(target[1]).lerp(next[1], blend);
    scene.fog.color.copy(target[2]).lerp(next[2], blend);
    reflections[0].material.color.copy(cyan.color);
    reflections[1].material.color.copy(rose.color);
    neon.color.copy(cyan.color);
    pink.color.copy(rose.color);
  }
  function followRoad(z) {
    const km = Math.floor(z / 1000);
    palette(km % colors.length, Math.max(0, ((z % 1000) - 850) / 150));
    const next = Math.floor(z / windowLength) * windowLength;
    if (origin === next) return;
    // Reuse all seven strips. Only their lateral coordinates change.
    for (const mesh of city.children) {
      const pos = mesh.geometry.attributes.position;
      const { offset, halfWidth } = mesh.userData;
      for (let i = 0; i < pos.count; i += 2) {
        const x = center(next - pos.getZ(i), route.bend) + offset;
        pos.setX(i, x - halfWidth);
        pos.setX(i + 1, x + halfWidth);
      }
      pos.needsUpdate = true;
    }
    for (const puff of smoke) puff.position.z += next - origin;
    origin = next;
    chunk = -999;
  }
  function resize() {
    const w = innerWidth,
      h = innerHeight;
    renderer.setPixelRatio(Math.min(1.6, devicePixelRatio, 1700 / w));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w <= h ? 68 : 56;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener("resize", resize);
  function draw(s, options, garage, time) {
    if (s.route !== route) build(s.route);
    if (s.route.infinite) followRoad(s.z);
    const b = s.route.bend,
      z = s.z,
      localZ = z - origin,
      x = center(z, b) + s.x,
      yaw = -Math.atan(slope(z, b)),
      angled = s.sliding ? 0.045 : 0.016;
    if (Math.floor(z / 14) !== chunk) {
      chunk = Math.floor(z / 14);
      cityBlocks(chunk, b);
    }
    for (const mesh of jet) mesh.visible = s.using && !garage;
    if (s.sliding && time - lastPuff > 0.035) {
      lastPuff = time;
      for (let side of [-1, 1]) {
        let puff = smoke[puffIndex++ % smoke.length];
        puff.userData.at = time;
        puff.position.set(
          x + side * 0.95 - Math.sin(-yaw) * 1.5,
          0.25,
          1.58 - localZ,
        );
        puff.visible = true;
      }
    }
    for (let puff of smoke) {
      let k = (time - puff.userData.at) / 0.53;
      if (garage || !s.z || k >= 1) {
        puff.visible = false;
        continue;
      }
      if (!puff.visible) continue;
      puff.position.y = 0.23 + k * 0.7;
      puff.scale.setScalar(0.55 + 1.9 * k);
      puff.material.opacity = 0.62 * (1 - k);
    }
    hero.position.set(x, 0, -localZ);
    hero.rotation.set(0, yaw - s.v * angled, -s.v * 0.006);
    hero.userData.paint.color.set(options.color);
    hero.userData.stripes.visible = options.stripes;
    hero.userData.wing.visible = options.wing;
    neon.position.set(x - 3, 2.6, -localZ + 1);
    pink.position.set(x + 3, 2.3, -localZ - 1);
    neon.intensity = s.using ? 130 : 55 + 22 * Math.sin(z * 0.43 + time);
    pink.intensity = 64 + 30 * Math.cos(z * 0.45 + time);
    const seen = s.cars.filter(
      (a) =>
        distance(a, s.elapsed) - z > -10 && distance(a, s.elapsed) - z < 200,
    );
    traffic.forEach((obj, i) => {
      const a = seen[i];
      obj.visible = !!a && !garage;
      if (!obj.visible) return;
      if (a.touched && s.shield > 0 && Math.floor(time * 12) % 2 === 0)
        obj.visible = false;
      let p = distance(a, s.elapsed);
      obj.position.set(center(p, b) + a.x, 0, origin - p);
      obj.rotation.y = -Math.atan(slope(p, b));
      obj.userData.paint.color.set(
        a.rival
          ? "#ffab08"
          : ["#ee3156", "#7962ef", "#d4def7", "#19c2a6"][
              a.paint ?? s.cars.indexOf(a) % 4
            ],
      );
    });
    const portrait = camera.aspect <= 1;
    if (garage) {
      const orbit =
          0.64 + 0.18 * Math.sin(time * 0.44) - Math.atan(slope(z, b)),
        r = portrait
          ? Math.max(9.1, 4.55 / camera.aspect)
          : Math.max(6.65, 10.9 / camera.aspect);
      camera.position.set(
        x + Math.sin(orbit) * r,
        1.95 + 0.24 * Math.cos(time * 0.7),
        -localZ + Math.cos(orbit) * r,
      );
      const shift = portrait ? 0 : r * camera.aspect * 0.211;
      camera.lookAt(
        x - Math.cos(orbit) * shift,
        portrait ? 0.65 - r * 0.23 : 0.72,
        -localZ + Math.sin(orbit) * shift,
      );
    } else {
      const d = portrait ? 8.3 : 7.15,
        shake = s.shield > 1.08 ? 0.065 * Math.sin(time * 91) : 0;
      camera.position.set(
        center(z - d, b) + s.x * 0.95 + shake,
        portrait ? 3.62 : 2.92,
        -localZ + d + (s.using ? 0.64 : 0),
      );
      camera.lookAt(
        center(z + 10, b) + s.x * 0.72,
        portrait ? -1.5 : -0.33,
        -localZ - 10,
      );
    }
    renderer.render(scene, camera);
  }
  return draw;
}
