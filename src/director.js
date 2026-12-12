import { V } from './common.js'
import { sea, clamp, smooth } from './navigation.js'
export const shots = { hero: 0, wide: 13.72, deck: 9.63, motion: 21.86, beacon: 37.2, harbour: 63.5 }
export function frame(cam, boat, b, view) {
  let t = b.t
  const offset = (x, y, z) =>
    V(
      b.x + x * Math.cos(b.yaw) + z * Math.sin(b.yaw),
      b.y + y,
      b.z + z * Math.cos(b.yaw) - x * Math.sin(b.yaw),
    )
  const local = (...p) => boat.localToWorld(V(...p))
  let q = V(0, 1, 0),
    fov = 46,
    eye,
    target,
    roll = 0
  const follow = view === 'film' || view === 'chase'
  if (view === 'film') {
    if (t < 8) view = 'hero'
    else if (t < 13.5) view = 'deck'
    else if (t < 19.5) view = 'wide'
    else if (t < 26) view = 'motion'
    else if (t < 33) view = 'chase'
    else if (t < 41.5) view = 'beacon'
    else if (t < 47) view = 'deck'
    else if (t < 54.5) view = 'chase'
    else view = 'harbour'
  }
  switch (view) {
    case 'deck': {
      eye = local(0, 2.07, 2.24)
      target = local(0, 1.41, -1.5)
      target.y -= b.pitch * 1.28
      q.lerp(V(0, 1, 0).applyQuaternion(boat.quaternion), 0.72).normalize()
      fov = 67
      break
    }
    case 'wide': {
      let a = clamp((t - 13.5) / 6)
      eye = offset(-16 - a * 4, 4.45, 15 - 10 * a)
      target = offset(0, 1.65, -1)
      fov = 39
      break
    }
    case 'motion': {
      let u = clamp((t - 19.5) / 6.5)
      eye = offset(12, 2.47, -8 + 12 * u)
      target = offset(0, 1.56, 0)
      fov = 43
      break
    }
    case 'beacon': {
      let a = smooth(33, 41.5, t)
      eye = offset(-5 - 9 * a, 2.8 + 2 * a, 14 - a * 8)
      target = offset(3, 5.8, -1.2)
      fov = 57
      break
    }
    case 'harbour': {
      let a = smooth(54.5, 67, t)
      eye = offset(3 - a * 9, 3.71 - a * 1.51, 15 + a * 1.62)
      target = offset(0, 1.92, -0.4)
      fov = 44
      break
    }
    case 'hero': {
      let a = smooth(0, 8, t)
      eye = offset(5.6 - 4.1 * a, 3.64 + 0.4 * a, 13.74)
      target = offset(0, 1.91, -0.3)
      break
    }
    default:
      eye = offset(1.6, 4.1, 13.5)
      target = offset(0, 1.88, -1.6)
      fov = 49
  }
  if (view !== 'deck') {
    let base = sea(eye.x, eye.z, t, b.dawn)
    eye.y = Math.max(eye.y - b.y * 0.44, base + 1.65)
    target.y -= b.y * 0.19
    if (follow) {
      // Raise the travelling camera just enough to see over intervening crests.
      let lift = 0
      for (let i = 1; i < 9; i++) {
        let u = i * 0.085
        let f = eye.clone().lerp(V(b.x, b.y + 1.63, b.z), u)
        let diff = sea(f.x, f.z, t, b.dawn) + 0.54 - f.y
        lift = Math.max(lift, diff / (1 - u))
      }
      eye.y += Math.min(lift, 4.7)
    }
    roll = b.roll * 0.105
  }
  cam.up.copy(q)
  cam.position.copy(eye)
  cam.lookAt(target)
  cam.rotateZ(roll)
  cam.fov = fov
  cam.updateProjectionMatrix()
  cam.updateMatrixWorld()
}
