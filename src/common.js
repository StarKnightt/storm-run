import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import oak from './assets/oak.jpg'
import grain from './assets/grain.jpg'
import rock from './assets/rock.jpg'
import clouds from './assets/clouds.jpg'
export const V = (...p) => new T.Vector3(...p)
export function rng(seed = 27) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
export const maps = {}
export async function load() {
  const loader = new T.TextureLoader()
  await Promise.all(
    Object.entries({ oak, grain, rock, clouds }).map(async ([name, url]) => {
      const tex = (maps[name] = await loader.loadAsync(url))
      tex.wrapS = tex.wrapT = T.RepeatWrapping
      tex.anisotropy = 4
      if (name === 'oak' || name === 'rock') tex.colorSpace = T.SRGBColorSpace
    }),
  )
}
export function canvas(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  return new T.CanvasTexture(c)
}
export const mat = (color, roughness = 0.48, metalness = 0, more = {}) =>
  new T.MeshStandardMaterial({ color, roughness, metalness, ...more })
export const lit = (color, gain = 1) =>
  new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(gain) })
export function put(root, o, x = 0, y = 0, z = 0) {
  root.add(o)
  o.position.set(x, y, z)
  return o
}
export function mesh(root, g, m, ...p) {
  let o = put(root, new T.Mesh(g, m), ...p)
  o.castShadow = o.receiveShadow = true
  return o
}
export const box = (r, m, x, y, z, a, b, c) => mesh(r, new T.BoxGeometry(a, b, c), m, x, y, z)
export const cyl = (r, m, x, y, z, a, b, h, n = 16) =>
  mesh(r, new T.CylinderGeometry(a, b, h, n), m, x, y, z)
export const ball = (r, m, x, y, z, a, b = a, c = a) => {
  let o = mesh(r, new T.SphereGeometry(1, 14, 10), m, x, y, z)
  o.scale.set(a, b, c)
  return o
}
export const ring = (r, m, x, y, z, a, b) => mesh(r, new T.TorusGeometry(a, b, 8, 44), m, x, y, z)
export function rod(r, m, p, q, a, b = a, n = 8) {
  let v = V(...p),
    u = V(...q),
    o = cyl(r, m, ...v.clone().lerp(u, 0.5).toArray(), b, a, v.distanceTo(u), n)
  o.quaternion.setFromUnitVectors(V(0, 1, 0), u.sub(v).normalize())
  return o
}
export function rope(r, m, path, radius = 0.018, n = 20) {
  return mesh(r, new T.TubeGeometry(new T.CatmullRomCurve3(path.map((p) => V(...p))), n, radius, 6), m)
}
export function batch(root) {
  const by = new Map()
  for (let o of [...root.children]) {
    if (!o.isMesh || o.userData.live || o.material.transparent) continue
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
    o.updateMatrix()
    g.applyMatrix4(o.matrix)
    if (!by.has(o.material)) by.set(o.material, [])
    by.get(o.material).push(g)
    root.remove(o)
    o.geometry.dispose()
  }
  for (let [m, gs] of by) mesh(root, mergeGeometries(gs), m)
}
let glowTex
export function halo(r, color, x, y, z, size, opacity = 0.65) {
  glowTex ??= canvas(256, 256, (ctx) => {
    let g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128)
    for (let [a, b] of [
      [0, 1],
      [0.07, 0.67],
      [0.22, 0.21],
      [0.5, 0.061],
      [1, 0],
    ])
      g.addColorStop(a, 'rgba(255,255,255,' + b + ')')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 256, 256)
  })
  let spr = put(
    r,
    new T.Sprite(
      new T.SpriteMaterial({
        map: glowTex,
        color,
        opacity,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        fog: false,
        toneMapped: false,
      }),
    ),
    x,
    y,
    z,
  )
  spr.scale.setScalar(size)
  return spr
}
export function grid(nx, ny, position, uv = (u, v) => [u, v]) {
  let g = new T.PlaneGeometry(1, 1, nx, ny),
    p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    let u = (i % (nx + 1)) / nx,
      v = Math.floor(i / (nx + 1)) / ny
    p.setXYZ(i, ...position(u, v))
    g.attributes.uv.setXY(i, ...uv(u, v))
  }
  g.computeVertexNormals()
  return g
}
