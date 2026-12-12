import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import {
  V,
  rng,
  put,
  mesh,
  mat,
  lit,
  box,
  ball,
  cyl,
  rod,
  ring,
  rope,
  batch,
  halo,
  maps,
  grid,
  canvas,
} from './common.js'
const PI = Math.PI
const width = (z) =>
  1.63 * (1 - 0.97 * Math.pow(Math.max(0, -z) / 4.6, 2.25) - 0.251 * (Math.max(z, 0) / 4.05) ** 2)
const rim = (z) => 1.18 + 0.57 * (Math.max(-z, 0) / 4.6) ** 2 + 0.14 * (z / 4.1) ** 2
export function fishingBoat(scene) {
  const boat = put(scene, new T.Group()),
    r = boat,
    rand = rng(577)
  const lumber = (color, rough = 0.36) =>
    mat(color, rough * 1.58, 0.04, {
      map: maps.oak,
      normalMap: maps.grain,
      normalScale: new T.Vector2(0.79, 0.79),
      roughnessMap: maps.oak,
      side: T.DoubleSide,
    })
  const oak = lumber(0xf7dcc2),
    dark = lumber(0x856453, 0.31),
    bright = lumber(0xffefcb, 0.22)
  const metal = mat(0x566061, 0.38, 0.48, { bumpMap: maps.grain, bumpScale: 0.007 }),
    brass = mat(0xbd8940, 0.42, 0.57, { roughnessMap: maps.rock, bumpMap: maps.rock, bumpScale: 0.004 }),
    hemp = mat(0x98764a, 0.93),
    tire = mat(0x171921, 0.81)
  const white = mat(0xe5d7ae),
    red = mat(0xdb3920, 0.38),
    turquoise = mat(0x176267, 0.34)
  const paint = (col) =>
    mat(col, 0.36, 0.09, {
      side: T.DoubleSide,
      bumpMap: maps.oak,
      bumpScale: 0.02,
      normalMap: maps.grain,
      normalScale: new T.Vector2(0.36, 0.48),
    })
  const midnight = paint(0x073e4b),
    stripe = paint(0xc9974d),
    ox = paint(0x74332b)
  // Individually bevelled strakes, rising sheer, transom and frames.
  function section(s, z, v) {
    let w = width(z) * (0.18 + 0.82 * Math.sin(Math.pow(v, 0.82) * 1.7))
    return [s * w, -0.99 + (rim(z) + 0.99) * v, z]
  }
  for (let s of [-1, 1]) {
    for (let i = 0; i < 13; i++) {
      let m = i < 5 ? ox : i === 10 ? stripe : i >= 8 ? midnight : dark
      let g = grid(
        52,
        4,
        (u, v) => {
          let z = u * 8.65 - 4.6,
            p = section(s, z, (i + v) / 13)
          p[0] += s * 0.019 * Math.sin(PI * v)
          return p
        },
        (u, v) => [u * 3.1, ((i % 7) + v * 0.87) / 7],
      )
      mesh(r, g, m)
    }
    const rail = (h, sink, m, a) => {
      let path = Array.from({ length: 32 }, (_, i) => {
        let z = (i * 8.65) / 31 - 4.6
        return [s * (width(z) - sink), rim(z) + h, z]
      })
      rope(r, m, path, a, 64)
    }
    rail(0.01, 0, bright, 0.088)
    rail(-0.16, -0.006, dark, 0.044)
    rail(-0.61, 0.004, oak, 0.049)
    rail(0.31, 0.015, metal, 0.025)
    for (let j = 0; j <= 16; j++) {
      let z = -4.1 + j * 0.5,
        x = s * (width(z) - 0.09),
        y = rim(z)
      rod(r, oak, [x * 0.93, 0.43, z], [x, y, z], 0.068, 0.058)
      if (j % 2 === 0) rod(r, metal, [x, y - 0.04, z], [x + s * 0.065, y + 0.31, z], 0.027)
      for (let k = 0; k < 4; k++) ball(r, brass, s * (width(z) + 0.028), y - 0.05 - 0.18 * k, z, 0.024)
    }
    for (let z of [2.86, -1.06]) {
      let x = s * (width(z) + 0.094)
      let f = ring(r, tire, x, 0.69, z, 0.301, 0.103)
      f.rotation.y = PI * 0.5
      for (let j = -1; j <= 1; j += 2)
        ring(r, metal, x + s * 0.08, 0.69, z, 0.3 + 0.049 * j, 0.009).rotation.y = PI * 0.5
      rope(
        r,
        hemp,
        [
          [x - s * 0.16, 1.21, z - 0.1],
          [x, 1.32, z],
          [x + s * 0.04, 0.94, z + 0.06],
        ],
        0.028,
      )
    }
  }
  for (let j = 0; j < 12; j++) {
    const h = j / 12
    mesh(
      r,
      grid(
        8,
        3,
        (u, v) => {
          let [x, y] = section(1, 4.05, h + v / 12)
          return [(2 * u - 1) * x, y, 4.05 + 0.016 * Math.sin(PI * v)]
        },
        (u, v) => [u, (v + j) / 7],
      ),
      j < 5 ? ox : oak,
    )
  }
  rod(r, bright, [-1.26, 1.32, 4.05], [1.26, 1.32, 4.05], 0.096)
  rod(r, bright, [0, -0.9, -4.52], [0, 1.99, -4.64], 0.123, 0.08)
  let name = canvas(1024, 256, (c) => {
    c.fillStyle = '#f1da9e'
    c.textAlign = 'center'
    c.font = 'bold 151px Georgia'
    c.fillText('M A I R I', 512, 154)
    c.font = 'bold 54px Georgia'
    c.fillText('O B A N', 512, 224)
  })
  mesh(
    r,
    new T.PlaneGeometry(1.76, 0.44),
    new T.MeshBasicMaterial({ map: name, transparent: true, opacity: 0.9 }),
    0,
    0.947,
    4.078,
  )
  const deck = mesh(
    r,
    grid(
      24,
      60,
      (u, v) => {
        let z = v * 8.5 - 4.5
        return [
          (u - 0.5) * width(z) * 1.91,
          0.49 + 0.06 * Math.cos((u - 0.5) * PI) + 0.09 * Math.pow(z / 4.5, 2),
          z,
        ]
      },
      (u, v) => [v * 3.7, u * 1.62],
    ),
    bright,
  )
  deck.userData.live = true
  for (let z of [-3.4, 3.48]) {
    let w = width(z) * 1.85
    box(r, oak, 0, 0.91, z, w, 0.14, 0.43)
    for (let s of [-1, 1]) box(r, dark, w * 0.38 * s, 0.75, z, 0.15, 0.43, 0.36)
  }
  // Helm and engine box.
  box(r, dark, 0, 0.969, 0.6, 1.16, 0.88, 0.8)
  let table = box(r, lumber(0xc8a47f, 0.52), 0, 1.442, 0.6, 1.28, 0.092, 0.94)
  table.geometry.attributes.uv.array.forEach((v, i, a) => (a[i] = v * (i % 2 ? 0.46 : 0.61)))
  for (let s of [-1, 1]) {
    box(r, brass, s * 0.51, 0.995, 1.013, 0.046, 0.81, 0.032)
    for (let i = 0; i < 8; i++) box(r, metal, s * 0.587, 1.25 - i * 0.071, 0.58, 0.03, 0.026, 0.42)
  }
  const weathered = mat(0xc79b66, 0.56, 0.59, { map: maps.rock, bumpMap: maps.rock, bumpScale: 0.007 })
  const satin = mat(0xffdfa1, 0.38, 0.61, { map: maps.rock, bumpMap: maps.rock, bumpScale: 0.006 })
  const wheel = put(r, new T.Group(), 0, 1.294, 1.219)
  wheel.rotation.x = -0.19
  ring(wheel, oak, 0, 0, 0, 0.334, 0.041)
  ring(wheel, weathered, 0, 0, 0.098, 0.074, 0.008)
  cyl(wheel, satin, 0, 0, 0.096, 0.041, 0.042, 0.016, 6).rotation.x = PI / 2
  ball(wheel, weathered, 0, 0, 0.111, 0.026, 0.026, 0.009)
  ring(wheel, brass, 0, 0, 0.035, 0.331, 0.008)
  cyl(wheel, brass, 0, 0, -0.064, 0.088, 0.096, 0.294, 24).rotation.x = PI / 2
  for (let j = 0; j < 8; j++) {
    let a = (j * PI) / 4,
      x = Math.cos(a),
      y = Math.sin(a)
    let profile = [
      [0.021, 0.063],
      [0.031, 0.079],
      [0.031, 0.105],
      [0.023, 0.113],
      [0.024, 0.122],
      [0.016, 0.14],
      [0.021, 0.183],
      [0.024, 0.226],
      [0.018, 0.277],
      [0.029, 0.29],
      [0.03, 0.33],
      [0.032, 0.37],
      [0.019, 0.386],
      [0.02, 0.404],
      [0.028, 0.434],
      [0.03, 0.463],
      [0.025, 0.478],
      [0.014, 0.486],
      [0, 0.49],
    ]
    let grip = mesh(
      wheel,
      new T.LatheGeometry(
        profile.map(([u, v]) => new T.Vector2(u, v)),
        18,
      ),
      oak,
    )
    grip.rotation.z = a - PI * 0.5
    for (let [d, w] of [
      [0.105, 0.032],
      [0.119, 0.026],
      [0.28, 0.028],
      [0.293, 0.032],
      [0.384, 0.023],
      [0.469, 0.03],
    ]) {
      rod(wheel, satin, [x * d, y * d, 0], [x * (d + 0.006), y * (d + 0.006), 0], w)
    }
    for (let off of [-0.08, 0.08])
      ball(wheel, weathered, Math.cos(a + off) * 0.335, Math.sin(a + off) * 0.335, 0.04, 0.008)
    rod(wheel, brass, [x * 0.354, y * 0.354, 0], [x * 0.379, y * 0.379, 0], 0.034)
    ball(wheel, brass, 0.065 * x, 0.065 * y, 0.088, 0.011)
  }
  batch(wheel)
  // Compass and throttle.
  cyl(r, weathered, -0.32, 1.56, 0.56, 0.124, 0.151, 0.16, 40)
  cyl(r, metal, -0.32, 1.506, 0.56, 0.149, 0.164, 0.032, 40)
  for (let i = 0; i < 3; i++)
    cyl(r, satin, -0.32, 1.53 + 0.033 * i, 0.56, 0.145 - 0.005 * i, 0.145 - 0.005 * i, 0.005, 32)
  const dial = canvas(256, 256, (c) => {
    c.fillStyle = '#090d0c'
    c.fillRect(0, 0, 256, 256)
    c.translate(128, 128)
    c.fillStyle = '#ffdfa2'
    c.textAlign = 'center'
    c.font = 'bold 32px Georgia'
    for (let i = 0; i < 64; i++) {
      c.fillRect(-1, -117, 3, i % 4 ? 8 : 18)
      if (i % 16 === 0) c.fillText('NESW'[i / 16], 0, -68)
      c.rotate(PI / 32)
    }
    c.fillStyle = '#fb4826'
    c.beginPath()
    c.moveTo(0, -65)
    c.lineTo(-9, 14)
    c.lineTo(9, 14)
    c.fill()
  })
  dial.anisotropy = 8
  dial.colorSpace = T.SRGBColorSpace
  const bezel = put(r, new T.Group(), -0.32, 1.657, 0.56)
  bezel.rotation.x = 0.53
  const compass = mesh(
    bezel,
    new T.CircleGeometry(0.118, 64),
    new T.MeshBasicMaterial({ map: dial }),
    0,
    0.014,
    0,
  )
  compass.rotation.x = -PI / 2
  compass.rotation.order = 'YXZ'
  compass.userData.live = true
  mesh(r, new RoundedBoxGeometry(0.206, 0.157, 0.344, 3, 0.029), weathered, 0.43, 1.562, 0.59)
  for (let s of [-1, 1]) for (let z of [0.48, 0.69]) ball(r, satin, 0.432 + 0.078 * s, 1.661, z, 0.009)
  for (let y of [1.518, 1.612])
    mesh(r, new RoundedBoxGeometry(0.212, 0.018, 0.349, 2, 0.007), metal, 0.43, y, 0.59)
  for (let j = 0; j < 3; j++) box(r, metal, 0.43, 1.536 + j * 0.024, 0.761, 0.088, 0.009, 0.015)
  const stick = put(r, new T.Group(), 0.43, 1.59, 0.59)
  cyl(stick, brass, 0, 0.115, 0, 0.019, 0.019, 0.23)
  ball(
    stick,
    mat(0x922d18, 0.29, 0.12, { map: maps.rock, bumpMap: maps.rock, bumpScale: 0.002 }),
    0,
    0.24,
    0,
    0.057,
  )
  cyl(stick, weathered, 0, 0.187, 0, 0.04, 0.029, 0.023)
  cyl(stick, satin, 0, 0.295, 0, 0.021, 0.024, 0.006)
  // Scratched brass gate and dial bezel, screws, rings of grime.
  mesh(r, new RoundedBoxGeometry(0.196, 0.025, 0.333, 2, 0.009), satin, 0.43, 1.643, 0.59)
  box(r, tire, 0.43, 1.658, 0.59, 0.054, 0.008, 0.251)
  for (let j = -4; j <= 4; j++) {
    box(r, white, 0.368, 1.661, 0.59 + 0.032 * j, j % 2 ? 0.022 : 0.041, 0.005, 0.004)
  }
  for (let i = 0; i < 4; i++)
    ring(bezel, i % 2 ? metal : satin, 0, -0.014 + i * 0.011, 0, 0.123, 0.009).rotation.x = PI / 2
  for (let x of [-0.57, 0.57])
    for (let z of [0.219, 0.99]) {
      cyl(r, brass, x, 1.491, z, 0.016, 0.018, 0.011)
      box(r, tire, x, 1.498, z, 0.024, 0.001, 0.004).rotation.y = x + z
    }
  const shade = canvas(128, 128, (c) => {
    let g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, '#100700')
    g.addColorStop(0.54, '#100700d0')
    g.addColorStop(1, '#10070000')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
  let ao = new T.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false, opacity: 0.83 })
  for (let [x, y, z, w, d] of [
    [-0.32, 1.489, 0.56, 0.54, 0.57],
    [0.43, 1.489, 0.59, 0.38, 0.66],
    [0, 0.585, 0.65, 2.35, 1.93],
    [-0.52, 0.606, -1.44, 0.71, 0.69],
  ]) {
    const f = mesh(r, new T.PlaneGeometry(w, d), ao, x, y, z)
    f.rotation.x = -PI / 2
    f.castShadow = false
  }
  const plaque = canvas(512, 160, (c) => {
    c.fillStyle = '#222524'
    c.fillRect(0, 0, 512, 160)
    c.fillStyle = '#e8c67d'
    c.fillRect(9, 9, 494, 142)
    c.fillStyle = '#34291a'
    c.fillRect(14, 14, 484, 132)
    c.fillStyle = '#eed5a0'
    c.textAlign = 'center'
    c.font = 'bold 61px Georgia'
    c.fillText('M A I R I', 256, 77)
    c.font = '32px Georgia'
    c.fillText('O B A N    •    1 9 5 6', 256, 123)
  })
  const plate = mesh(
    r,
    new T.PlaneGeometry(0.278, 0.091),
    new T.MeshBasicMaterial({ map: plaque }),
    0.031,
    1.495,
    0.477,
  )
  plate.rotation.x = -PI / 2

  // Mast, spreader, running and standing rigging.
  rod(r, oak, [-0.55, 0.55, -1.63], [-0.56, 5.39, -1.46], 0.11, 0.056, 14)
  rod(r, bright, [-1.73, 4.16, -1.5], [1.01, 4.16, -1.5], 0.051, 0.045)
  for (let j = 0; j < 9; j++) cyl(r, hemp, -0.55, 1.84 + j * 0.033, -1.59, 0.116, 0.114, 0.03)
  for (let h of [1.23, 2.88, 3.95, 4.24, 5.12])
    cyl(r, brass, -0.55, h, -1.65 + 0.035 * h, 0.104, 0.104, 0.071)
  let stays = []
  for (let [j, p] of [
    [-1.44, 1.19, 2.55],
    [1.44, 1.19, 2.57],
    [0, 1.95, -4.58],
    [-1.34, 1.36, -2.31],
    [1.28, 1.38, -2.52],
    [-1.45, 1.34, 0.6],
  ].entries()) {
    let a = [-0.56, 5.24, -1.46],
      q = p.map((v, i) => (v + a[i]) * 0.5)
    q[1] -= 0.17
    let line = rope(r, j % 2 ? hemp : tire, [a, q, p], 0.016)
    line.userData.live = true
    stays.push({ line, base: line.geometry.attributes.position.array.slice() })
    ring(r, brass, p[0], p[1], p[2], 0.078, 0.023).rotation.y = PI / 2
    cyl(r, metal, p[0], p[1] - 0.096, p[2], 0.039, 0.087, 0.16)
    rod(
      r,
      metal,
      p,
      p.map((v, i) => v * 0.9 + a[i] * 0.1),
      0.029,
    )
    ball(r, oak, ...p.map((v, i) => v * 0.86 + a[i] * 0.14), 0.058, 0.102, 0.062)
  }
  for (let x of [-1.7, 1]) {
    rod(r, metal, [x, 4.16, -1.5], [-0.56, 5.23, -1.46], 0.012)
    rope(
      r,
      hemp,
      [
        [x, 4.16, -1.5],
        [Math.sign(x) * 1.38, 2.84, -1.52],
        [Math.sign(x) * 1.49, 1.23, -1.24],
      ],
      0.013,
    )
  }
  ball(r, lit(0xffefb0, 3), -0.56, 5.44, -1.46, 0.079)
  halo(r, 0xffcd7e, -0.56, 5.44, -1.46, 1.56)
  // Canvas over the fore hatch, lashed along the sides.
  box(r, oak, 0, 0.81, -2.62, 1.57, 0.46, 1.26)
  const cloth = mat(0x857554, 0.58, 0, { side: T.DoubleSide, bumpMap: maps.grain, bumpScale: 0.023 })
  const cover = mesh(
    r,
    grid(62, 48, (u, v) => [2 * (u - 0.5), 0, -3.34 + v * 1.61]),
    cloth,
  )
  cover.userData.live = true
  for (let i = 0; i < 4; i++) {
    let z = -3.28 + i * 0.47
    rope(
      r,
      hemp,
      [
        [-1, 0.81, z],
        [-0.82, 1.17, z],
        [0, 1.34, z],
        [0.8, 1.17, z],
        [1, 0.81, z],
      ],
      0.021,
    )
  }
  const flag = mesh(
    r,
    grid(42, 10, (u, v) => [u, 5.23 - 0.36 * v, -1.47]),
    paint(0xbc3824),
  )
  flag.userData.live = true
  // Coils, marker floats, gear bins and lifebuoy.
  for (let [x, y, z] of [
    [-0.7, 0.635, 2.64],
    [0.91, 0.62, -0.36],
    [0.42, 1.001, 3.48],
  ]) {
    let pts = []
    for (let k = 0; k < 198; k++) {
      let a = k * 0.34,
        d = 0.164 + 0.014 * Math.sin(a * 1.3) + 0.02 * Math.cos(a * 0.34)
      pts.push([x + d * Math.sin(a), y + 0.00189 * k + 0.013 * Math.cos(2 * a), z + d * Math.cos(a)])
    }
    rope(r, hemp, pts, 0.026, 350)
    rope(
      r,
      hemp,
      [
        pts.at(-1),
        [x - 0.17, y + 0.46, z + 0.19],
        [x - 0.19, y + 0.07, z + 0.27],
        [x + 0.26, y, z + 0.27],
        [x + 0.32, y, z - 0.25],
      ],
      0.025,
    )
  }
  for (let [x, z] of [
    [-1, 0.02],
    [0.87, 2.64],
    [-0.94, -0.83],
  ]) {
    box(r, metal, x, 0.78, z, 0.665, 0.4, 0.72)
    for (let i = 0; i < 5; i++) {
      let y = 0.63 + 0.085 * i
      for (let s of [-1, 1]) {
        box(r, oak, x + 0.34 * s, y, z, 0.041, 0.069, 0.78)
        box(r, oak, x, y, z + 0.38 * s, 0.68, 0.069, 0.041)
      }
    }
    for (let s of [-1, 1])
      for (let a of [-1, 1]) box(r, dark, x + s * 0.3, 0.81, z + 0.32 * a, 0.059, 0.47, 0.065)
    for (let j = 0; j < 10; j++)
      ball(
        r,
        j % 3 ? turquoise : red,
        x + (rand() - 0.5) * 0.49,
        0.95 + rand() * 0.14,
        z + (rand() - 0.5) * 0.48,
        0.104,
        0.123,
        0.104,
      )
  }
  const life = put(r, new T.Group(), -1.081, 1.32, 3.26)
  life.rotation.y = 0.68
  life.rotation.x = -0.22
  ring(life, red, 0, 0, 0, 0.372, 0.099)
  for (let i = 0; i < 4; i++)
    mesh(life, new T.TorusGeometry(0.372, 0.103, 12, 10, 0.296), white).rotation.z = (i * PI) / 2 + 0.32
  ring(life, hemp, 0, 0, 0, 0.506, 0.014)
  batch(life)
  function lamp(x, y, z, power) {
    cyl(r, metal, x, y - 0.19, z, 0.136, 0.148, 0.085)
    cyl(r, brass, x, y + 0.189, z, 0.065, 0.171, 0.104)
    cyl(r, lit(0xffba55, 6), x, y, z, 0.097, 0.097, 0.293)
    for (let i = 0; i < 6; i++)
      cyl(
        r,
        metal,
        x + 0.112 * Math.sin(i * 1.047),
        y,
        z + 0.112 * Math.cos(i * 1.047),
        0.008,
        0.008,
        0.33,
        6,
      )
    halo(r, 0xff7618, x, y, z, 2.54, 0.96)
    return put(r, new T.PointLight(0xff922d, power, 5.8), x, y, z)
  }
  rod(r, metal, [1.06, 0.77, 3.66], [1.06, 2.26, 3.66], 0.039)
  rod(r, metal, [1.06, 2.26, 3.66], [0.76, 2.26, 3.66], 0.039)
  rod(r, metal, [0.76, 2.26, 3.66], [0.76, 2.1, 3.66], 0.017)
  put(r, new T.PointLight(0xffc68b, 0.52, 1.4), 0.18, 1.76, 1.81)
  const aft = lamp(0.76, 1.91, 3.66, 7)
  rod(r, metal, [-0.55, 2.64, -1.53], [-0.91, 2.64, -1.53], 0.035)
  const bow = lamp(-0.91, 2.4, -1.53, 9)
  batch(r)
  function update(b) {
    const t = b.t
    boat.position.set(b.x, b.y - 0.211, b.z)
    boat.rotation.set(b.pitch, b.yaw, b.roll, 'YXZ')
    wheel.rotation.z = b.rudder * 1.92
    compass.rotation.y = -b.yaw
    stick.rotation.x = -b.throttle * 0.59
    for (let [j, { line, base }] of stays.entries()) {
      let p = line.geometry.attributes.position
      for (let i = 0; i < p.count; i++) {
        let u = i / (p.count - 1)
        p.setX(
          i,
          base[i * 3] +
            Math.sin(u * PI) *
              (0.058 + 0.034 * Math.sin(t * 4 + j + u * 4) + b.roll * 0.14) *
              (1 - 0.87 * b.dawn),
        )
      }
      p.needsUpdate = true
    }
    for (let o of [cover, flag]) {
      let p = o.geometry.attributes.position,
        uv = o.geometry.attributes.uv
      for (let i = 0; i < p.count; i++) {
        let u = uv.getX(i),
          v = uv.getY(i),
          x = 2 * u - 1
        let flap = (1 - 0.89 * b.dawn) * Math.sin(u * 11 + v * 9 - t * 12)
        if (o === flag)
          p.setXYZ(
            i,
            -0.56 + u * 0.89,
            5.23 - 0.36 * v - u * (0.17 + 0.46 * b.dawn) + u * 0.093 * flap,
            -1.47 + u * (0.18 + flap * 0.136),
          )
        else
          p.setY(
            i,
            1.26 -
              0.14 * x * x -
              0.34 * x ** 12 +
              0.036 * Math.sin(u * 24 + v * 11) +
              0.044 * flap * (0.49 + v ** 6),
          )
      }
      p.needsUpdate = true
      o.geometry.computeVertexNormals()
    }
    aft.intensity = 7 + 0.61 * Math.sin(t * 14)
    bow.intensity = 9 + Math.cos(t * 8) * 0.7
    return aft.getWorldPosition(V())
  }
  return { boat, update }
}
