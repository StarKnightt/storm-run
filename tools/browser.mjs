import { chromium } from 'playwright'
export async function open(options = 'fixed', width = 1920, scale = 1) {
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: [
      '--use-angle=d3d11',
      '--use-gl=angle',
      '--enable-gpu',
      '--force_high_performance_gpu',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--autoplay-policy=no-user-gesture-required',
    ],
  })
  const page = await browser.newPage({
    viewport: { width, height: Math.round((width * 9) / 16) },
    deviceScaleFactor: scale,
  })
  const errors = []
  function problem(s) {
    errors.push(s)
    console.error(s)
  }
  page.on('pageerror', (e) => problem(e.stack || e.message))
  page.on('console', (m) =>
    m.type() === 'error' ? problem(m.text()) : console.log(m.text().slice(0, 320)),
  )
  page.on('response', (r) => {
    if (r.status() >= 400) problem(r.url())
  })
  await page.goto((process.env.STORM_URL || 'http://localhost:5173') + '/?hud=0&' + options)
  await page.waitForFunction(() => !!window.storm, null, { timeout: 30000 })
  console.log(
    await page.evaluate(() => {
      let c = document.querySelector('canvas'),
        gl = c.getContext('webgl2')
      return [
        gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),
        c.width,
        c.height,
        storm.validation,
      ]
    }),
  )
  return { browser, page, errors }
}
