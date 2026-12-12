import { moor } from './fleet.js'
import * as T from 'three'
import { createNoise, smoothstep as smooth } from './noise.js'
import { lamp, shoals } from './navigation.js'
import {
  V,
  put,
  mesh,
  mat,
  lit,
  box,
  cyl,
  ball,
  rod,
  ring,
  batch,
  halo,
  maps,
  rng,
  grid,
  rope,
} from './common.js'

export function coast(scene) {
  const root = put(scene, new T.Group()),
    rand = rng(173),
    stone = mat(0x8e8580, 0.61, 0, { map: maps.rock, bumpMap: maps.rock, bumpScale: 0.7 })
  const iron = mat(0x232128, 0.36, 0.55),
    lime = mat(0xe0d9c3, 0.74),
    red = mat(0x81322b),
    amber = lit(0xffb752, 3),
    glass = lit(0xffdfa7, 5),
    timber = mat(0x553b2a)
  const { fbm, noise2, ridged } = createNoise(98)
  const bed = mat(0x988e86, 0.65, 0, {
    map: maps.rock,
    bumpMap: maps.rock,
    bumpScale: 0.31,
    vertexColors: true,
  })
  function island(x, z, rx, rz, top, quality) {
    const colors = []
    const terrain = grid(quality, quality, (u, v) => {
      let X = x + (u - 0.5) * rx * 2.6,
        Z = z + (v - 0.5) * rz * 2.6
      const radius = Math.hypot((X - x) / rx, (Z - z) / rz)
      let coarse = fbm(X * 0.036, Z * 0.038, 4)
      let seam = ridged(X * 0.084 + Z * 0.048, Z * 0.037, 3)
      let h =
        top * (1 - Math.pow(radius, 1.63)) +
        (coarse * 5 + (seam - 0.27) * 1.92) * Math.min(1, radius * 2.9)
      h = Math.max(-7, h)
      h +=
        0.16 * Math.sin(h * 1.4 + X * 0.29) +
        0.12 * noise2(X * 0.93, Z * 0.91) +
        0.23 * noise2(X * 0.47, Z * 0.48)
      let shade = (0.36 + 0.55 * smooth(-1, 6, h)) * (0.74 + coarse * 0.43 + seam * 0.5)
      colors.push(shade, shade, shade * 0.96)
      return [X + coarse * 0.65, h, Z + coarse * 0.39]
    })
    terrain.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    let p = terrain.attributes.position
    for (let i = 0; i < p.count; i++)
      terrain.attributes.uv.setXY(
        i,
        p.getX(i) / 6 + 0.064 * p.getY(i),
        p.getZ(i) / 6 + 0.124 * p.getY(i),
      )
    mesh(root, terrain, bed)
    // Lines of fallen rock at the high-water mark.
    for (let j = 0; j < 154; j++) {
      let a = rand() * 6.283,
        r = 0.79 + rand() * 0.245,
        X = x + Math.cos(a) * r * rx,
        Z = z + Math.sin(a) * r * rz
      const scale = 0.18 + rand() ** 2 * 1.98
      let g = new T.DodecahedronGeometry(1, 1),
        p = g.attributes.position
      for (let k = 0; k < p.count; k++) {
        let u = p.getX(k),
          v = p.getY(k),
          w = p.getZ(k)
        let m = 1 + 0.23 * noise2(u * 1.5 + X, w * 2 + v)
        p.setXYZ(k, (u + 0.33 * v) * m, v * m * 0.83, w * m)
      }
      g.computeVertexNormals()
      let o = mesh(root, g, stone, X, (1 - r) * top * 1.36 - 0.89, Z)
      o.rotation.set(rand(), rand() * 3, rand())
      o.scale.set(scale * 1.46, scale, scale * 0.89)
    }
  }
  for (let [x, z, rx, rz, top] of shoals) island(x, z, rx, rz, top, x === 38 ? 157 : 85)
  mesh(
    root,
    grid(500, 25, (u, v) => {
      let x = 1000 * (u - 0.5),
        z = -680 + 119 * v
      return [
        x,
        (18 + Math.abs(x) * 0.04 + 16 * fbm(x * 0.016, v)) * Math.sin(v * 3.14) +
          3 * fbm(x * 0.071, v * 5) -
          6,
        z,
      ]
    }),
    stone,
  )
  const tower = put(root, new T.Group(), lamp[0], lamp[1], lamp[2])
  let mortar = maps.rock.clone()
  mortar.repeat.set(3, 4)
  mortar.colorSpace = T.NoColorSpace
  cyl(
    tower,
    mat(0xfff3df, 0.77, 0, { bumpMap: mortar, bumpScale: 0.049, map: mortar }),
    0,
    -12.2,
    0,
    2.45,
    4,
    22,
    64,
  )
  cyl(tower, red, 0, -8.5, 0, 2.96, 3.175, 3.2, 40)
  for (let y of [-1.3, -1.7, -17.6])
    cyl(tower, lime, 0, y, 0, y < -10 ? 3.83 : 3.3, y < -10 ? 3.7 : 3, 0.35, 40)
  cyl(tower, iron, 0, -1.04, 0, 3.2, 3.2, 0.22, 40)
  cyl(tower, glass, 0, 0, 0, 1.8, 1.8, 1.8, 32)
  for (let i = 0; i < 20; i++) {
    let x = Math.cos((i * Math.PI) / 10),
      z = Math.sin((i * Math.PI) / 10)
    cyl(tower, iron, x * 3, -0.49, z * 3, 0.044, 0.044, 1.13, 6)
    if (i % 2 === 0) cyl(tower, iron, x * 1.81, 0, z * 1.81, 0.1, 0.1, 2, 6)
  }
  for (let y of [-0.48, 0.09]) ring(tower, iron, 0, y, 0, 3, 0.044).rotation.x = Math.PI / 2
  cyl(tower, red, 0, 1.5, 0, 0.28, 2.49, 1.36, 32)
  cyl(tower, iron, 0, 2.48, 0, 0.06, 0.12, 1.5)
  ball(tower, amber, 0, 3.3, 0, 0.15)
  for (let i = 0; i < 4; i++) {
    let y = -4 - i * 4.25
    box(tower, iron, 0, y, 2.68 + i * 0.303, 0.88, 1.5, 0.24)
    box(tower, i === 2 ? iron : amber, 0, y, 2.92 + i * 0.303, 0.58, 1.22, 0.029)
    box(tower, iron, 0, y, 2.95 + i * 0.303, 0.07, 1.26, 0.03)
    box(tower, lime, 0, y - 0.78, 2.93 + i * 0.303, 1.1, 0.17, 0.38)
  }
  batch(tower)
  const light = halo(tower, 0xffdea0, 0, 0.2, 1.84, 30, 1)
  const keeper = put(tower, new T.PointLight(0xffb961, 80, 19), 0, 0.4, 3.3)
  const roof = mat(0x4c423c, 0.7, 0, { map: maps.rock }),
    plaster = [0x8b8b88, 0x93412a, 0x475e6a, 0xcebca2, 0x752e27].map((c) =>
      mat(c, 0.84, 0, { bumpMap: maps.rock, bumpScale: 0.12 }),
    )
  const bronze = lit(0xffaf57, 1.5),
    dusk = lit(0x965330, 0.47),
    curtain = mat(0x413138)
  function house(x, y, z, w, h, d) {
    let front = z + d / 2,
      m = plaster[Math.floor(rand() * plaster.length)]
    box(root, m, x, y + h / 2, z, w, h, d)
    // Overlapping boards catch the grazing light at dawn.
    for (let k = 0; k < h / 0.26 - 1; k++) {
      const Y = y + 0.23 + k * 0.26
      box(root, m, x, Y, front + 0.005, w, 0.247, 0.076).rotation.x = -0.122
      for (let side of [-1, 1])
        box(root, m, x + side * w * 0.5, Y, z, 0.07, 0.247, d).rotation.z = side * 0.122
    }
    for (let side of [-1, 1]) {
      for (let j of [-1, 0, 1]) {
        box(root, iron, x + side * (w * 0.5 + 0.05), y + 1.8, z + j * d * 0.26, 0.12, 1.42, 0.96)
        box(root, bronze, x + side * (w * 0.5 + 0.125), y + 1.8, z + j * d * 0.26, 0.025, 1.21, 0.75)
        box(root, timber, x + side * (w * 0.5 + 0.152), y + 1.8, z + j * d * 0.26, 0.05, 0.08, 0.84)
      }
    }
    if (h > 5.1) {
      box(root, roof, x, y + 2.99, front + 0.72, w * 0.92, 0.25, 1.71).rotation.x = 0.22
      for (let i = -2; i < 3; i++)
        cyl(root, timber, x + w * 0.21 * i, y + 1.41, front + 1.31, 0.072, 0.094, 2.81)
    }
    for (let i = -1; i <= 1; i++) {
      let X = x + w * 0.16 * i
      box(root, iron, X, y + h + 0.33, front + 0.1, 0.53, 0.42, 0.2)
      for (let j = -1; j <= 1; j++)
        box(root, m, X, y + h + 0.33 + j * 0.12, front + 0.21, 0.51, 0.047, 0.12)
    }
    for (let s of [-1, 1]) {
      if (s === 1) {
        let gable = mesh(root, new T.CylinderGeometry(w * 0.58, w * 0.58, d, 3), m, x, y + h, z)
        gable.scale.z = 0.395
        gable.rotation.x = -Math.PI * 0.5
      }
      box(root, roof, x + s * w * 0.25, y + h + w * 0.106, z, w * 0.61, 0.28, d + 0.68).rotation.z =
        -s * 0.43
      box(
        root,
        timber,
        x + s * w * 0.25,
        y + h + w * 0.102,
        front + 0.34,
        w * 0.612,
        0.21,
        0.16,
      ).rotation.z = -s * 0.43
      cyl(root, iron, x + s * (w / 2 - 0.13), y + h / 2, front + 0.09, 0.073, 0.072, h)
    }
    box(root, stone, x + w * 0.25, y + h + 0.78, z - d * 0.3, 0.76, 2.85, 0.84)
    box(root, iron, x + w * 0.25, y + h + 2.1, z - d * 0.3, 0.96, 0.18, 1.1)
    box(root, timber, x, y + 0.24, front, w, 0.49, 0.21)
    let slots = w > 7.5 ? 4 : 3
    for (let i = 0; i < slots; i++)
      for (let j = 0; j < h / 3.5; j++) {
        let X = x + (i - (slots - 1) * 0.5) * w * 0.226,
          Y = y + 1.6 + j * 2.7
        if (i === 1 && !j) {
          box(root, timber, X, Y - 0.29, front + 0.1, 1.34, 2.62, 0.22)
          box(root, iron, X, Y - 0.35, front + 0.19, 1.091, 2.49, 0.14)
          box(root, bronze, X, Y + 0.47, front + 0.27, 0.81, 0.41, 0.03)
          box(root, stone, X, y + 0.14, front + 0.34, 1.69, 0.36, 0.81)
          continue
        }
        box(root, timber, X, Y, front, 1.18, 1.57, 0.23)
        box(
          root,
          rand() < 0.32 ? curtain : rand() < 0.38 ? dusk : rand() < 0.62 ? bronze : amber,
          X,
          Y,
          front + 0.13,
          0.9,
          1.24,
          0.05,
        )
        box(root, iron, X, Y, front + 0.164, 0.059, 1.3, 0.062)
        box(root, iron, X, Y + 0.18, front + 0.164, 0.99, 0.07, 0.062)
        box(root, lime, X, Y - 0.76, front + 0.17, 1.28, 0.16, 0.38)
        if (rand() < 0.56)
          for (let side of [-1, 1])
            box(root, timber, X + 0.66 * side, Y, front + 0.23, 0.32, 1.46, 0.06).rotation.y =
              side * 0.37
      }
    if (x > 1)
      for (let j = 0; j < 6; j++) {
        let q = x + (j - 2.5) * 1.48
        cyl(root, timber, q, 1.23, -385.9, 0.19, 0.223, 3.76)
        if (j % 2 === 0) ring(root, iron, q, 1.67, -385.64, 0.36, 0.13)
        if (j)
          rope(
            root,
            iron,
            [
              [q - 1.48, 3, -385.9],
              [q - 0.71, 2.81, -385.9],
              [q, 3, -385.9],
            ],
            0.029,
            8,
          )
      }
  }
  house(51, 12, -277, 9, 5, 7)
  for (let i = -6; i <= 6; i++) {
    if (i >= -3 && i <= 0) continue
    let x = i * 9,
      z = -394 - rand() * 5
    if (i === 1 || i === 4) {
      // A working shed with loading bays, salt-stained doors and a lean-to.
      const siding = plaster[2]
      box(root, siding, x, 4.55, z, 8, 4.1, 7)
      box(root, roof, x, 6.63, z, 8.6, 0.24, 7.86).rotation.z = 0.104
      for (let j of [-1, 1]) {
        box(root, timber, x + 1.93 * j, 4.17, z + 3.56, 3.26, 3.3, 0.22)
        for (let k = -5; k <= 5; k++)
          box(root, roof, x + 1.93 * j + k * 0.266, 4.07, z + 3.69, 0.051, 3.06, 0.06)
        box(root, iron, x + 1.93 * j, 5.13, z + 3.84, 3.08, 0.72, 0.09)
        for (let k = -2; k <= 2; k++)
          box(root, bronze, x + 1.93 * j + 0.57 * k, 5.13, z + 3.9, 0.48, 0.53, 0.01)
      }
      box(root, roof, x, 5.91, z + 4.46, 8.56, 0.18, 2.43).rotation.x = 0.21
      for (let j = -1; j <= 1; j++) cyl(root, iron, x + 3.75 * j, 3.96, z + 5.39, 0.078, 0.096, 3.22)
    } else
      house(
        x,
        2.5,
        z,
        5.7 + rand() * 2.56,
        i === 2 ? 8.4 : i === 3 ? 3.4 : 4.9 + rand() * 1.68,
        7 + rand() * 2,
      )
    if (i > 0) {
      house(x - 3, 3.5, -407, 8.51, 6.9 + rand() * 3, 8.7)
      box(root, stone, x - 2.87, 0, -409, 10, 7, 18)
      cyl(root, timber, x + 2, 6.63, -388, 0.082, 0.151, 9)
      rod(root, timber, [x + 1, 10.19, -388], [x + 3, 10.19, -388], 0.081)
      if (i > 1)
        rope(
          root,
          iron,
          [
            [x + 2, 10.5, -388],
            [x - 2.5, 9.6, -388],
            [x - 7, 10.5, -388],
          ],
          0.019,
        )
    }
    box(root, stone, x, 0, z, 10, 5, 18)
    if (i % 2 === 0) {
      cyl(root, iron, x, 4, -385, 0.087, 0.14, 5)
      ball(root, amber, x, 6.5, -385, 0.23)
      halo(root, 0xffaf55, x, 6.5, -385, 5)
    }
  }
  for (let side of [-1, 1]) {
    for (let i = 0; i < 21; i++) {
      let x = side * 18,
        z = -388 + i * 1.7
      for (let j of [-1, 1]) cyl(root, timber, x + j * 1.38, 0, z, 0.16, 0.18, 4.1 + rand() * 0.4)
      box(root, timber, x, 1.48, z, 3.2, 0.35, 1.67)
      if (i % 5 === 0) ring(root, iron, x - side * 1.62, 1, z, 0.42, 0.14).rotation.y = Math.PI / 2
    }
    for (let i = 0; i < 3; i++) {
      let x = side * (13 + rand()),
        z = -379 + 10 * i
      moor(root, x, z, side, i)
    }
    let x = side * 16,
      z = -324,
      color = side === 1 ? 0x4dffae : 0xff4224
    cyl(root, iron, x, -0.5, z, 0.63, 1.2, 10)
    cyl(root, lime, x, 3.1, z, 0.71, 0.71, 1)
    ball(root, lit(color, 4), x, 4.6, z, 0.36)
    halo(root, color, x, 4.7, z, 7)
  }
  batch(root)
  root.traverse((o) => {
    o.castShadow = false
  })
  return (b, beam) => {
    let hot = Math.pow(
      Math.max(
        0,
        V(b.x - lamp[0], 0, b.z - lamp[2])
          .normalize()
          .dot(beam),
      ),
      32,
    )
    light.scale.setScalar(29 + hot * 40)
    light.material.opacity = (1.05 + hot * 0.78) * (1 - 0.7 * b.dawn)
    keeper.intensity = 85 - 45 * b.dawn
  }
}
