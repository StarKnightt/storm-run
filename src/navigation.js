export const clamp = (x, l = 0, h = 1) => Math.max(l, Math.min(x, h))
export function smooth(a, b, x) {
  let u = clamp((x - a) / (b - a))
  return u * u * (3 - 2 * u)
}
export const lamp = [38, 34, -282]
export const bursts = [0, 5.8, 13.6, 19.9, 28.6, 34, 41.7, 47.3, 55, 61.8]
export function weather(t) {
  let phase = ((t % 68) + 68) % 68,
    i = bursts.findLastIndex((b) => b <= phase),
    age = phase - bursts[i]
  let flash =
    Math.exp(-age * 6.7) +
    0.68 * Math.exp(-Math.abs(age - 0.21) * 35) +
    0.26 * Math.exp(-Math.abs(age - 0.39) * 50)
  return { i, age, flash, bearing: [-0.65, 0.27, -0.22, -1.3, 0.52, 1.25, -0.52, -0.11, 1.8, -0.6][i] }
}
// Direction from +z, length in metres, amplitude, phase at departure.
// The second harmonic sharpens the crests without a multivalued height at the hull.
export const waves = [
  [0.31, 49, 1.94, 0.58],
  [-0.49, 33, 0.96, 1.32],
  [0.68, 70, 0.86, -0.67],
  [-0.15, 23, 0.57, 1.17],
  [1.09, 17, 0.33, -0.56],
  [-1.22, 15, 0.26, 3.1],
  [0.16, 12, 0.23, 2.1],
  [0.84, 9, 0.16, 1.6],
  [-0.62, 8, 0.14, 4.1],
].map(([dir, L, a, p]) => {
  let k = (Math.PI * 2) / L
  return [Math.sin(dir) * k, Math.cos(dir) * k, Math.sqrt(k * 9.81), a, p]
})
export function sea(x, z, t, dawn = 0) {
  let h = 0
  for (let j = 0; j < waves.length; j++) {
    const w = waves[j],
      u = w[0] * x + w[1] * z - w[2] * t + w[4],
      s = Math.cos(u)
    h += w[3] * (s + 0.14 * (2 * s * s - 1))
  }
  return h * (1 - 0.988 * dawn) * (1 - 0.8 * smooth(303, 361, -z))
}
export const shoals = [
  [38, -282, 24, 33, 14],
  [74, -263, 34, 48, 25],
  [129, -282, 55, 74, 33],
  [-99, -320, 66, 42, 14],
  [-160, -286, 55, 51, 24],
  [-82, -411, 49, 45, 14],
  [71, -452, 56, 43, 12],
  [105, -369, 50, 60, 16],
]
export function voyage() {
  let b = {
    x: 0,
    z: 0,
    y: sea(0, 0, 0),
    t: 0,
    yaw: 0,
    pitch: 0,
    roll: 0,
    speed: 6.7,
    throttle: 0.84,
    rudder: 0,
    vy: 0,
    vp: 0,
    vr: 0,
    impact: 0,
    arrived: 0,
    dawn: 0,
    wet: 0,
  }
  step(b, 0, 0, 0, true)
  return b
}
export function step(b, dt, gas = 0, steer = 0, init = false) {
  b.t += dt
  if (!b.arrived && b.z < -354 && Math.abs(b.x) < 32) b.arrived = b.t
  if (b.arrived) {
    b.dawn = smooth(0, 9, b.t - b.arrived)
    b.throttle = 0
    steer = 0
  } else b.throttle = clamp(b.throttle + gas * 0.38 * dt, -0.24, 1)
  b.speed += (b.throttle * 8 - b.speed) * (1 - Math.exp(-0.85 * dt))
  b.rudder += (steer - b.rudder) * (1 - Math.exp(-3.4 * dt))
  b.yaw -= b.rudder * dt * (0.25 + 0.48 * Math.min(1, Math.abs(b.speed) / 7)) * (b.speed < -0.2 ? -1 : 1)
  let s = Math.sin(b.yaw),
    c = Math.cos(b.yaw)
  b.x -= s * b.speed * dt
  b.z -= c * b.speed * dt
  for (let [x, z, rx, rz] of shoals) {
    let dx = (b.x - x) / (rx + 4),
      dz = (b.z - z) / (rz + 4),
      d = Math.hypot(dx, dz)
    if (d < 1) {
      b.x = x + (dx / d) * (rx + 4)
      b.z = z + (dz / d) * (rz + 4)
      b.speed *= 0.6
    }
  }
  const sample = (u, v) => sea(b.x + c * u + s * v, b.z - s * u + c * v, b.t, b.dawn)
  let fore = sample(0, -3.1),
    aft = sample(0, 3.1),
    mid = sample(0, 0)
  let h = 0.36 * mid + 0.32 * (fore + aft),
    pitch = Math.atan2(fore - aft, 6.2) + (0.025 * b.speed) / 7,
    roll = Math.atan2(sample(1.4, 0) - sample(-1.4, 0), 2.8) * 0.78 - b.rudder * 0.16
  if (init) {
    Object.assign(b, { y: h, pitch, roll, previousHeight: h })
    return
  }
  let penetration = h - b.y,
    slam = Math.max(0, fore - b.y - 3.1 * Math.sin(b.pitch) - 0.34)
  b.impact = Math.max(
    b.impact * Math.exp(-dt * 3.7),
    clamp(slam * 0.85 + Math.max(0, penetration - 0.22) * 0.76),
  )
  b.wet = Math.max(b.impact, b.wet * Math.exp(-dt * 1.28))
  // Relative damping follows the moving water, including the back face of a crest.
  let waterVelocity = (h - b.previousHeight) / dt
  b.previousHeight = h
  b.vy += dt * (penetration * 109 + (waterVelocity - b.vy) * 14.5)
  b.vp += dt * ((pitch - b.pitch) * 64 - b.vp * 9.3)
  b.vr += dt * ((roll - b.roll) * 39 - b.vr * 6.2)
  let offset = b.y + dt * b.vy - h
  b.y = h + 0.39 * Math.tanh(offset / 0.39)
  b.pitch += dt * b.vp
  b.roll += dt * b.vr
}
