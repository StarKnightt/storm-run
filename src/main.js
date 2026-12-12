import { squall } from './squall.js'
import { frame, shots } from './director.js'
import { enableSound } from './audio.js'
import { installWorldTaste } from './world-taste-hook.js'
import * as T from 'three'
import { fishingBoat } from './boat.js'
import { load, maps } from './common.js'
import { voyage, step } from './navigation.js'
import { coast } from './coast.js'
import { atmosphereSystem } from './sky.js'
import { ocean } from './sea/water.js'
const qs = new URLSearchParams(location.search)
const renderer = new T.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: qs.has('fixed'),
})
renderer.toneMapping = T.ACESFilmicToneMapping
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap
document.body.appendChild(renderer.domElement)
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(48, innerWidth / innerHeight, 0.065, 1200)
function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.setSize(innerWidth, innerHeight)
  cam.aspect = innerWidth / innerHeight
  cam.updateProjectionMatrix()
}
resize()
window.addEventListener('resize', resize)
await load()
const skyImage = document.createElement('canvas')
skyImage.width = 1024
skyImage.height = 512
skyImage.getContext('2d').drawImage(maps.clouds.image, 0, 0, 1024, 512)
scene.environment = new T.CanvasTexture(skyImage)
scene.environment.mapping = T.EquirectangularReflectionMapping
scene.environment.colorSpace = T.SRGBColorSpace
const shore = coast(scene),
  sky = atmosphereSystem(scene, renderer),
  water = ocean(renderer, scene, sky.uni)
const hull = fishingBoat(scene)
const rain = squall(scene, hull.boat, sky.uni, water)
let b = voyage(),
  view = 'hero',
  fixed = qs.has('fixed'),
  factor = 1,
  deck = false
let held = new Set(),
  last = performance.now(),
  carry = 0
const msg = document.querySelector('aside'),
  hud = qs.get('hud') !== '0'
const sound = enableSound(() => b)
function hint(text, show) {
  if (!hud) return
  msg.hidden = false
  msg.style.opacity = show ? 1 : 0
  if (msg.innerText !== text) msg.innerText = text
}
window.addEventListener('keydown', (e) => {
  if (e.repeat) return
  sound()
  held.add(e.code)
  if (e.code === 'KeyC') {
    deck = !deck
    view = deck ? 'deck' : 'chase'
  }
  if (e.code === 'KeyR') {
    b = voyage()
    view = deck ? 'deck' : 'hero'
    fixed = false
  }
  if (e.code.startsWith('Arrow')) e.preventDefault()
})
window.addEventListener('keyup', (e) => held.delete(e.code))
window.addEventListener('blur', () => held.clear())
window.addEventListener('pointerdown', sound)
function simulate() {
  const axis = (a, c) => Number(held.has('Key' + a) || held.has('Arrow' + c))
  step(b, 1 / 60, axis('W', 'Up') - axis('S', 'Down'), axis('D', 'Right') - axis('A', 'Left'))
}

function draw() {
  scene.environmentIntensity = 0.19 + b.dawn * 0.52
  sky.update(b)
  shore(b, sky.uni.beam.value)
  water.update(b, hull.update(b), hull.boat)
  rain(b, renderer.domElement.height)
  frame(cam, hull.boat, b, view)
  water.reflect(cam, b, sky.dome)
  renderer.render(scene, cam)
}
function take(time, name = 'film') {
  fixed = true
  view = name
  if (time < b.t - 0.0001) b = voyage()
  while (b.t < time - 0.0001) step(b, 1 / 60)
  draw()
  return { ...b }
}
window.storm = {
  take,
  shots,
  validation: water.validation,
  get state() {
    return { ...b, view }
  },
}
installWorldTaste({
  cameras: shots,
  setView: (time, name) => take(time, name),
  setTimeScale: (s) => {
    factor = s
    fixed = s !== 0.25
  },
})
function loop(now) {
  if (!fixed) {
    carry += Math.min(0.1, (now - last) / 1000) * factor
    while (carry >= 1 / 60) {
      simulate()
      carry -= 1 / 60
    }
    if (view === 'hero' && b.t > 8) view = 'chase'
    draw()
    if (b.arrived) hint('Safe in harbour   ·   R to sail again', b.dawn > 0.86)
    else if (b.t < 6)
      hint(
        'W S  throttle     ·     A D  steer     ·     C  wheel     ·     Pass left of the light',
        true,
      )
    else hint('Throttle  ' + Math.round(100 * b.throttle) + '%', held.size > 0)
  }
  last = now
  requestAnimationFrame(loop)
}
draw()
last = performance.now()
requestAnimationFrame(loop)
