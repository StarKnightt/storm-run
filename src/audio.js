import { weather, clamp } from './navigation.js'

// Same stereo synthesizer for the interactive instrument and the film.
// State persists across blocks so the shaft and the gusts have no loop seam.
export class Sound {
  constructor(rate = 48000) {
    this.rate = rate
    this.seed = 49
    this.clock = 0
    this.phase = 0
    this.thunder = 12
    this.low = new Float32Array(32)
    this.boom = new Float32Array(32)
    for (let i = 0; i < 32; i++)
      this.boom[i] =
        1 -
        Math.exp(
          (-Math.PI *
            2 *
            [32, 170, 540, 2700, 6600, 95, 450, 840, 930, 1650, 53, 3800, 78, 375, 205, 3700][i % 16]) /
            rate,
        )
    this.previous = -1
    this.power = 0
    this.wind = 0
    this.splash = 0
    this.wood = 0
  }
  noise() {
    this.seed = (Math.imul(1664525, this.seed) + 1013904223) >>> 0
    return this.seed / 2147483648 - 1
  }
  filter(i, x) {
    return (this.low[i] += (x - this.low[i]) * this.boom[i])
  }
  block(b, l, r) {
    const dt = 1 / this.rate,
      w = weather(b.t)
    if (w.i !== this.previous) {
      this.previous = w.i
      this.thunder = -1.32 - (w.i % 4) * 0.51 + w.age
    }
    let gust = 0.77 + 0.16 * Math.sin(b.t * 1.16) + 0.091 * Math.sin(b.t * 3.51)
    let speed = Math.abs(b.speed) / 8
    let pressure = clamp(Math.abs(b.vr) * 0.72 + Math.abs(b.vp) * 0.68 - 0.23)
    for (let i = 0; i < l.length; i++) {
      this.clock += dt
      this.thunder += dt
      let t = this.clock,
        a = this.thunder
      this.power += (speed - this.power) * dt * 9
      this.wind += (1 - b.dawn - this.wind) * dt * 9
      this.splash += (b.impact - this.splash) * dt * 9
      this.wood += (pressure - this.wood) * dt * 24
      let p = this.power,
        u = this.wind
      this.phase += dt * (21 + p * 18 + this.splash * 0.96 + this.low[10] * 2) * Math.PI * 2
      let m = this.phase
      let motor =
        (0.12 + 0.88 * p) *
        (0.046 * Math.sin(m) +
          0.032 * Math.sin(2 * m + 0.31 * Math.sin(m)) +
          0.023 * Math.sin(4 * m) +
          0.01 * Math.sin(7 * m) +
          0.014 * Math.sin(3.5 * m))
      let boom =
        a <= 0
          ? 0
          : (1 - Math.exp(-a * 65)) *
            Math.exp(-a * 0.71) *
            (0.77 + 0.21 * Math.cos(12 * a) + 0.15 * Math.cos(5 * a))
      let crack = a <= 0 ? 0 : Math.exp(-a * 9)
      let common = this.noise(),
        rumble =
          (this.filter(10, common) * 3.26 + this.filter(14, common) * 0.69) * boom +
          this.filter(11, common) * crack * 0.36
      let bend = 1370 * t + 12 * Math.sin(17 * t) + 0.85 * Math.sin(t * 129)
      let creak =
        this.wood *
        (0.068 * Math.sin(bend) + 0.041 * Math.sin(bend * 2.013) + 0.025 * Math.sin(bend * 3.1)) *
        (0.6 + 0.4 * Math.sin(41 * t))
      for (let c = 0; c < 2; c++) {
        let j = c * 16,
          n = this.noise(),
          deep = this.filter(j, n),
          mid = this.filter(j + 1, n),
          air = this.filter(j + 2, n),
          spritz = this.filter(j + 3, n),
          wet = this.filter(j + 4, n)
        let wind = (deep * 0.74 + (mid - deep) * 0.36 + (air - mid) * 0.18) * gust * u
        let wave =
          (this.filter(j + 5, n) * 0.46 + air * 0.12 + spritz * 0.093) *
          (0.22 + 0.31 * u + 1.72 * this.splash)
        let drop = n > 0.99942 ? 1 : 0
        let rain = ((n - wet) * 0.034 + (wet - mid) * 0.046 + this.filter(j + 15, drop) * 0.33) * u
        let growl = (this.filter(j + 6, common) - mid) * (0.081 + 0.047 * Math.sin(m * 2)) * p
        let sound = motor + growl + wind + wave + rain + creak + rumble * (0.68 + 0.32 * u)
        ;(c ? r : l)[i] = Math.tanh(sound * 1.07) * 0.96
      }
    }
  }
}

export function enableSound(state) {
  let ctx
  return () => {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume()
      return
    }
    ctx = new AudioContext()
    const source = new Sound(ctx.sampleRate)
    let next = ctx.currentTime
    // Keep two short, sample-contiguous blocks ready on the Web Audio clock.
    function pump() {
      while (next < ctx.currentTime + 0.117) {
        const buffer = ctx.createBuffer(2, 2048, ctx.sampleRate)
        source.block(state(), buffer.getChannelData(0), buffer.getChannelData(1))
        const node = ctx.createBufferSource()
        node.buffer = buffer
        node.connect(ctx.destination)
        next = Math.max(next, ctx.currentTime)
        node.start(next)
        next += buffer.duration
      }
    }
    ctx.resume()
    pump()
    setInterval(pump, 24)
  }
}
