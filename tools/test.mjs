import assert from 'node:assert/strict'
import fs from 'node:fs'
import { voyage, sea, step } from '../src/navigation.js'
import { open } from './browser.mjs'
let state = voyage(),
  hi = 0,
  lo = 0,
  min = 0,
  max = 0
for (let i = 0; i < 3900; i++) {
  let d = state.y - sea(state.x, state.z, state.t, state.dawn)
  if (i < 3000) {
    hi = Math.max(hi, d)
    lo = Math.min(lo, d)
    min = Math.min(min, state.y)
    max = Math.max(max, state.y)
  }
  step(state, 1 / 60)
}
console.log('sea trial', { hi, lo, min, max, arrived: state.arrived, dawn: state.dawn })
assert(state.dawn === 1)
assert(hi < 1 && lo > -1, 'Hull separated from its supporting wave')
assert(max - min >= 4 && max - min <= 8)
const { browser, page, errors } = await open('')
try {
  const info = () => page.evaluate(() => storm.state)
  assert(await page.evaluate(() => storm.validation.pass))
  async function hold(code, ms = 500) {
    await page.keyboard.down(code)
    await page.waitForTimeout(ms)
    await page.keyboard.up(code)
  }
  await page.keyboard.press('c')
  assert.equal((await info()).view, 'deck')
  await hold('s')
  assert((await info()).throttle < 0.84)
  await hold('ArrowUp', 800)
  assert((await info()).throttle > 0.84)
  await hold('a')
  assert((await info()).yaw > 0)
  await hold('ArrowRight', 1100)
  assert((await info()).yaw < 0)
  await page.keyboard.press('c')
  assert.equal((await info()).view, 'chase')
  await page.keyboard.press('r')
  console.log('key tests passed')
  const benchmark = () =>
    page.evaluate(async () => {
      const times = []
      for (let i = 0; i < 202; i++) {
        let time = await new Promise(requestAnimationFrame)
        if (i > 20) times.push(time)
      }
      let dt = times
        .slice(1)
        .map((t, j) => t - times[j])
        .sort((a, b) => a - b)
      return {
        fps: 180000 / (times.at(-1) - times[0]),
        p50: dt[90],
        p95: dt[171],
        start: times[0],
        end: times.at(-1),
      }
    })
  const live = await benchmark()
  console.log('Live 1080p', live)
  // Exercise several moving views at fixed, consecutive simulation times.
  // A small readback at each boundary waits for the GPU to finish the sequence.
  const bench = await page.evaluate(async () => {
    const canvas = document.querySelector('canvas'),
      gl = canvas.getContext('webgl2')
    const sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
    const sections = {}
    for (const [name, start] of Object.entries({
      hero: 0,
      deck: 8,
      motion: 20,
      beacon: 36,
      harbour: 62,
    })) {
      storm.take(start, name)
      sync()
      const before = performance.now()
      for (let i = 1; i <= 120; i++) {
        storm.take(start + i / 60, name)
        if (i % 15 === 0) await new Promise(requestAnimationFrame)
      }
      sync()
      sections[name] = Math.round(120000 / (performance.now() - before))
    }
    return {
      renderer: gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),
      canvas: [canvas.width, canvas.height],
      sections,
      transform: storm.validation,
      glError: gl.getError(),
    }
  })
  console.log('Synchronized throughput', bench)
  assert.equal(bench.glError, 0)
  let landing = await page.evaluate(() => storm.take(64, 'harbour'))
  assert(landing.dawn === 1)
  assert.equal(errors.length, 0)
  console.log('safe arrival, no console errors')
  const report = {
    ...bench,
    live,
    controls: 'pass',
    consoleErrors: errors,
    physics: {
      maximumOffset: hi,
      minimumOffset: lo,
      minimumHeight: min,
      maximumHeight: max,
      arrival: state.arrived,
      dawn: state.dawn,
    },
  }
  fs.mkdirSync('.world-check', { recursive: true })
  fs.writeFileSync('.world-check/performance.json', JSON.stringify(report, null, 2) + '\n')
} finally {
  await browser.close()
}
