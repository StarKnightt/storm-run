import * as T from 'three'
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
  maps,
  rng,
  grid,
  rope,
  canvas,
} from './common.js'

export function moor(parent, x, z, side, i) {
  const id = (side > 0 ? 3 : 0) + i,
    rand = rng(723 + id * 419)
  const ship = put(parent, new T.Group(), x, 0, z)
  ship.rotation.y = [0.21, Math.PI - 0.26, 0.07, -0.12, 0.22, Math.PI + 0.13][id]
  ship.scale.setScalar([0.85, 1.07, 0.69, 1.12, 0.89, 0.72][id])
  const sideColor = [0x24586c, 0x9c3922, 0x4a717c, 0x83402c, 0x174d4c, 0xd3ba86][id]
  const hue = mat(sideColor, 0.51, 0.08, { side: T.DoubleSide, map: maps.rock })
  const wood = mat(0xb88c63, 0.54, 0, { side: T.DoubleSide, map: maps.oak })
  const stripe = mat(id % 2 ? 0xd69040 : 0x9e412d, 0.61, 0, { side: T.DoubleSide })
  const rub = mat(0x212326, 0.62),
    cream = mat(0xbdb599, 0.47),
    line = mat(0x564333, 0.71),
    window = mat(0x19323b, 0.23, 0.32)
  const trim = mat(0x30383f, 0.46, 0.49),
    orange = mat(0xee582e),
    warm = lit(0xff9e42, 2)
  const beam = [1.55, 1.73, 1.37, 1.61, 1.42, 1.34][id]
  const top = (t) => 1.18 + 0.55 * t ** 4 - 0.24 * Math.sin(t * Math.PI)
  const width = (t) => beam * Math.max(0.017, 1 - 0.32 * (1 - t) ** 6 - 0.97 * t ** 3.2)
  function coords(s, t, v) {
    return [
      s * width(t) * (0.45 + 0.55 * Math.sin(Math.PI * 0.46 * v)),
      top(t) * v - 1.11 * (1 - v),
      8 * t - 4 + 0.38 * t * (v - 1),
    ]
  }
  const marks = canvas(512, 128, (c) => {
    c.fillStyle = '#f7ebbd'
    c.font = 'bold 96px Georgia'
    c.textAlign = 'center'
    c.fillText(['OB 51', 'LH 14', 'FIONA', 'OB 97', 'K 240', 'ISLA'][id], 256, 99)
  })
  const letters = new T.MeshBasicMaterial({
    map: marks,
    transparent: true,
    side: T.DoubleSide,
    opacity: 0.87,
  })
  for (let s of [-1, 1]) {
    for (let k = 0; k < 10; k++) {
      let g = grid(
        32,
        2,
        (u, v) => {
          let p = coords(s, u, (v + k) / 10)
          p[0] += s * 0.014 * Math.sin(v * Math.PI)
          return p
        },
        (u, v) => [u * 2, (k + v) / 8],
      )
      mesh(ship, g, k === 8 ? stripe : k === 9 ? wood : k < 4 ? rub : hue)
    }
    mesh(
      ship,
      grid(12, 2, (u, v) => {
        let t = 0.68 + 0.178 * (s > 0 ? 1 - u : u),
          p = coords(s, t, 0.685 + 0.103 * (1 - v))
        p[0] += s * 0.036
        return p
      }),
      letters,
    )
    function strake(m, v, size, add = 0) {
      rope(
        ship,
        m,
        Array.from({ length: 26 }, (_, j) => {
          let p = coords(s, j / 25, v)
          p[1] += add
          return p
        }),
        size,
        36,
      )
    }
    strake(wood, 1, 0.071)
    strake(cream, 0.91, 0.037)
    strake(rub, 0.61, 0.026)
    strake(trim, 1, 0.018, 0.31)
    for (let k = 0; k < 9; k++) {
      let p = coords(s, k / 8, 1)
      rod(ship, trim, p, [p[0], p[1] + 0.32, p[2]], 0.022)
    }
    for (let j = 0; j < 2 + (id % 3); j++) {
      let t = 0.09 + 0.16 * j + rand() * 0.092,
        p = coords(s, t, 1),
        Y = 0.52 + rand() * 0.18
      rope(
        ship,
        line,
        [
          [p[0] * 0.94, p[1] + 0.32, p[2]],
          [p[0] + s * 0.13, p[1], p[2]],
          [p[0] + s * 0.14, Y, p[2]],
        ],
        0.024,
      )
      if (id % 3 === 0) ring(ship, rub, p[0] + s * 0.073, Y, p[2], 0.226, 0.073).rotation.y = Math.PI / 2
      else {
        ball(ship, j % 2 ? cream : orange, p[0] + s * 0.111, Y, p[2], 0.13, 0.25, 0.13)
        ball(ship, rub, p[0] + s * 0.111, Y + 0.216, p[2], 0.069)
      }
    }
    for (let j = 0; j < 4; j++) {
      let p = coords(s, 0.21 + j * 0.126, 0.711)
      ball(ship, rub, ...p, 0.044)
    }
  }
  mesh(
    ship,
    grid(19, 8, (u, v) => [(u * 2 - 1) * width(0), top(0) * v - 1.12 * (1 - v), -4]),
    wood,
  )
  mesh(
    ship,
    grid(12, 36, (u, v) => [(u * 2 - 1) * width(v), top(v) - 0.09, 8 * v - 4]),
    wood,
  )
  const sail = id === 2 || id === 5
  const Z = sail ? -0.31 : id % 2 ? 0.28 : -1.12,
    H = sail ? 1.51 : 2.34 + rand() * 0.29,
    W = sail ? 0.74 : 0.95
  const paint = id === 0 || id === 4 ? wood : cream
  box(ship, paint, 0, (H + 0.74) / 2, Z, W * 2, H - 0.74, 2.19)
  box(ship, hue, 0, H - 0.61, Z, W * 2 + 0.06, 0.1, 2.24)
  box(ship, wood, 0, H, Z, W * 2 + 0.23, 0.15, 2.39)
  box(ship, hue, 0, H + 0.09, Z, W * 2 + 0.14, 0.061, 2.26)
  for (let s of [-1, 1]) {
    for (let j = -1; j <= 1; j++) {
      let y = H - 0.338
      box(ship, trim, j * 0.58, y, Z + s * 1.109, 0.538, 0.494, 0.076)
      box(ship, j === 0 && id === 3 ? warm : window, j * 0.58, y, Z + s * 1.162, 0.426, 0.4, 0.038)
      box(ship, trim, s * (W + 0.03), y, Z + j * 0.62, 0.066, 0.49, 0.55)
      box(ship, window, s * (W + 0.074), y, Z + j * 0.62, 0.027, 0.393, 0.446)
    }
    if (!sail) {
      rod(ship, trim, [s * W, H + 0.118, Z - 0.91], [s * W, H + 0.118, Z + 0.94], 0.043)
      cyl(ship, trim, s * 0.56, H + 0.36, Z - 0.51, 0.087, 0.114, 0.79)
      cyl(ship, rub, s * 0.56, H + 0.766, Z - 0.51, 0.122, 0.122, 0.077)
    }
  }
  const M = sail ? 0.94 : id % 2 ? -1.51 : 1.06,
    height = [6.4, 7.4, 12.66, 8.06, 5.18, 11.8][id]
  cyl(ship, wood, 0, height / 2, M, 0.042, 0.114, height)
  rod(ship, wood, [-1.39, height * 0.72, M], [1.39, height * 0.72, M], 0.043)
  for (let s of [-1, 1]) {
    rod(ship, trim, [0, height - 0.12, M], [0, 1.56, s * 3.76], 0.014)
    rod(ship, trim, [0, height - 0.14, M], [s * 1.38, height * 0.72, M], 0.012)
    rod(ship, trim, [s * 1.38, height * 0.72, M], [s * beam * 0.86, 1.32, 0], 0.015)
    if (sail) {
      rod(ship, wood, [0, 2.11, M], [0, 2.24, -3.31], 0.08)
      rope(
        ship,
        cream,
        [
          [0, 2.24, M],
          [0, 2.31, -1.42],
          [0, 2.38, -3.26],
        ],
        0.151,
      )
      for (let j = 0; j < 7; j++) ring(ship, line, 0, 2.23 + 0.018 * j, 0.82 - j * 0.62, 0.18, 0.014)
    } else {
      let X = 1.29 * s
      rod(ship, trim, [X, 1.19, -3.2], [X, 3.59, -3.2], 0.061)
      rod(ship, trim, [X, 3.59, -3.2], [0, height - 0.38, M], 0.018)
      rod(ship, trim, [X, 3.59, -3.2], [X, 1.12, -2.47], 0.042)
    }
  }
  if (!sail) {
    rod(ship, wood, [-1.49, 3.59, -3.2], [1.49, 3.59, -3.2], 0.064)
    for (let j = 0; j < 10; j++)
      ball(
        ship,
        j % 2 ? orange : cream,
        -1.11 + j * 0.237,
        3.42 - 0.15 * Math.sin(j * 0.36),
        -3.2,
        0.102,
      )
    ring(ship, orange, 0.51, 1.58, Z + 1.19, 0.247, 0.067)
    rod(ship, trim, [0.54, H, Z + 0.36], [0.64, H + 1.98, Z + 0.36], 0.024)
    box(ship, trim, 0, H + 0.24, Z, 0.73, 0.15, 0.36)
  }
  for (let j = 0; j < 3; j++) {
    let X = (rand() - 0.5) * 1.14
    box(ship, wood, X, 1.28, -2.6, 0.78, 0.45, 0.68)
    for (let k = 0; k < 3; k++) box(ship, trim, X, 1.13 + 0.13 * k, -2.6, 0.803, 0.027, 0.718)
    for (let k = 0; k < 7; k++)
      ball(
        ship,
        k % 2 ? orange : cream,
        X + 0.5 * (rand() - 0.5),
        1.52,
        -2.6 + 0.47 * (rand() - 0.5),
        0.107,
      )
  }
  // Moor to the actual piling, also for boats facing the other way.
  ship.updateWorldMatrix(true, false)
  for (let s of [-1, 1]) {
    let endSign = s * Math.sign(Math.cos(ship.rotation.y))
    let pile = -388 + Math.round((z + endSign * 3.87 * ship.scale.x + 388) / 1.7) * 1.7
    let end = ship.worldToLocal(V(side * 16.62, 1.81, pile))
    let start = V(0, s > 0 ? 1.68 : 1.18, s * 3.87)
    let middle = start.clone().lerp(end, 0.5)
    middle.y -= 0.38
    rope(ship, line, [start.toArray(), middle.toArray(), end.toArray()], 0.025)
  }
  ball(ship, warm, 0, height, M, 0.073)
  batch(ship)
  return ship
}
