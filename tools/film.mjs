import { spawn, execFileSync } from 'node:child_process'
import { createServer } from 'node:http'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { setTimeout as wait } from 'node:timers/promises'
import fs from 'node:fs'
import encoder from '@ffmpeg-installer/ffmpeg'
import probe from '@ffprobe-installer/ffprobe'
import { voyage, step } from '../src/navigation.js'
import { Sound } from '../src/audio.js'
import { open } from './browser.mjs'

const test = process.argv.includes('--test')
const fps = 60,
  seconds = test ? 1 : 65,
  frames = fps * seconds
const width = 1920,
  height = 1080
const dir = '.world-check',
  out = test ? dir + '/smoke.mp4' : 'media/Storm-Run.mp4'
fs.mkdirSync('media', { recursive: true })
fs.mkdirSync(dir, { recursive: true })

// A process whose command line cannot be read is treated as busy.
async function waitForRenderSlot() {
  if (process.platform !== 'win32') return
  const query = String.raw`
 $ErrorActionPreference='Stop'
 $list=Get-Process -Name ffmpeg -ErrorAction SilentlyContinue
 if ($list) {
   foreach($item in $list) {
     $p=Get-CimInstance Win32_Process -Filter ("ProcessId = "+$item.Id)
     if ($p -and ((-not $p.CommandLine) -or ($p.CommandLine -match 'F:[\\/]jeep-howto') -or ($p.ExecutablePath -match 'F:[\\/]jeep-howto'))) { 'busy' }
   }
 } else { 'no ffmpeg processes' }
 `
  for (;;) {
    const status = execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', query], {
      encoding: 'utf8',
      windowsHide: true,
    }).trim()
    console.log(new Date().toISOString(), 'Render check', status || 'no matching process')
    if (!status.includes('busy')) return
    await wait(60000)
  }
}

function soundtrack() {
  const rate = 48000,
    len = rate / fps,
    track = new Sound(rate)
  let pcm = new Float32Array(2 * seconds * rate),
    left = new Float32Array(len),
    right = left.slice(),
    b = voyage()
  for (let f = 0; f < frames; f++) {
    track.block(b, left, right)
    for (let i = 0; i < len; i++) {
      const j = f * len + i,
        fade = Math.min(1, (seconds * rate - j) / (rate * 0.48))
      pcm[j * 2] = left[i] * fade
      pcm[j * 2 + 1] = right[i] * fade
    }
    step(b, 1 / fps)
  }
  const file = dir + '/sound.f32'
  fs.writeFileSync(file, pcm)
  return file
}

const args = [
  '-hide_banner',
  '-loglevel',
  'error',
  '-y',
  '-f',
  'image2pipe',
  '-vcodec',
  'mjpeg',
  '-framerate',
  '60',
  '-i',
  'pipe:0',
  '-f',
  'f32le',
  '-ar',
  '48000',
  '-ac',
  '2',
  '-i',
  soundtrack(),
  '-vf',
  'scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p',
  '-colorspace',
  'bt709',
  '-color_primaries',
  'bt709',
  '-color_trc',
  'bt709',
  '-c:v',
  'libx264',
  '-threads',
  '8',
  '-preset',
  'veryfast',
  '-b:v',
  '45M',
  '-minrate',
  '45M',
  '-maxrate',
  '45M',
  '-bufsize',
  '45M',
  '-x264-params',
  'nal-hrd=cbr:force-cfr=1',
  '-g',
  '120',
  '-c:a',
  'aac',
  '-b:a',
  '256k',
  '-movflags',
  '+faststart',
  out,
]
await waitForRenderSlot()
let { browser, page, errors } = await open('fixed', width, 2)
const token = '/' + randomUUID()
let received = 0
const ff = spawn(encoder.path, args, { stdio: ['pipe', 'ignore', 'inherit'], windowsHide: true })
const end = once(ff, 'close')
ff.stdin.on('error', (err) => errors.push(err.message))
const origin = new URL(page.url()).origin
// High quality JPEGs stay on loopback. Serialize requests in frame order and honour encoder backpressure.
const server = createServer(async (req, res) => {
  if (req.method === 'OPTIONS' && req.headers.origin === origin && req.url.startsWith(token + '/')) {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'POST',
      'Access-Control-Allow-Headers': 'content-type',
    })
    res.end()
    return
  }
  if (
    req.headers.origin !== origin ||
    req.method !== 'POST' ||
    req.url !== token + '/' + received ||
    !(Number(req.headers['content-length']) <= width * height * 4)
  ) {
    res.writeHead(403)
    res.end()
    return
  }
  res.setHeader('Access-Control-Allow-Origin', origin)
  try {
    const chunks = []
    for await (const part of req) chunks.push(part)
    const chunk = Buffer.from(Buffer.concat(chunks).toString('ascii'), 'base64')
    if (ff.exitCode !== null) throw Error('Encoder has stopped')
    if (!ff.stdin.write(chunk)) await once(ff.stdin, 'drain')
    received++
    res.end('ok')
  } catch (e) {
    errors.push(e.message)
    res.writeHead(500)
    res.end()
  }
})
try {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const url = 'http://127.0.0.1:' + server.address().port + token + '/'
  const start = Date.now()
  // Long-running GPU-backed 2D readbacks can retain full-size surfaces.
  // Bound readback batches and renew the isolated browser under memory pressure.
  let warm = false
  for (let first = 0; first < frames; first += 120) {
    const limit = Math.min(first + 120, frames)
    await page.evaluate(
      async ({ first, limit, fps, url, warm }) => {
        const src = document.querySelector('canvas')
        if (src.width !== 3840 || src.height !== 2160) throw Error('Supersampling size mismatch')
        const dst = document.createElement('canvas')
        dst.width = 1920
        dst.height = 1080
        const ctx = dst.getContext('2d', { alpha: false, willReadFrequently: true })
        // Pixel-aligned 2:1 bilinear reduction averages each four-sample block.
        ctx.imageSmoothingEnabled = true
        ctx.imageSmoothingQuality = 'low'
        let pending = Promise.resolve()
        if (warm) {
          // Recreate a second of foam history at the exact previous frame times.
          for (let i = first - 60; i < first; i++) storm.take(i / fps, 'film')
        }
        for (let f = first; f < limit; f++) {
          storm.take(f / fps, 'film')
          ctx.drawImage(src, 0, 0, 1920, 1080)
          const pixels = dst.toDataURL('image/jpeg', 0.99).split(',')[1]
          await pending
          pending = fetch(url + f, { method: 'POST', body: pixels }).then((r) => {
            if (!r.ok) throw Error('Frame failed ' + f)
            return r.text()
          })
          if (f % 120 === 0) console.log('frame', f)
        }
        await pending
      },
      { url, first, limit, fps, warm },
    )
    if (errors.length) throw Error(errors.join('\n'))
    warm = false
    let memory = 0
    try {
      memory = Number(
        execFileSync('nvidia-smi', ['--query-gpu=memory.used', '--format=csv,noheader,nounits'], {
          encoding: 'utf8',
          windowsHide: true,
        })
          .trim()
          .split('\n')[0],
      )
    } catch {}
    console.log(
      'Completed',
      limit,
      'frames in',
      ((Date.now() - start) / 1000).toFixed(1),
      'seconds. GPU MiB',
      memory,
    )
    if (limit < frames && (memory > 5100 || (!memory && limit % 360 === 0))) {
      await browser.close()
      ;({ browser, page, errors } = await open('fixed', width, 2))
      warm = true
    }
  }
  ff.stdin.end()
  const [code] = await end
  if (code !== 0 || received !== frames || errors.length)
    throw Error(JSON.stringify({ code, received, errors }))
  const report = JSON.parse(
    execFileSync(probe.path, [
      '-v',
      'error',
      '-show_entries',
      'format=duration,bit_rate,size:stream=codec_name,width,height,avg_frame_rate,bit_rate,nb_frames,channels,sample_rate',
      '-of',
      'json',
      out,
    ]),
  )
  console.log(JSON.stringify(report, null, 2))
  const [video, audio] = report.streams
  if (
    video.width !== 1920 ||
    video.height !== 1080 ||
    video.avg_frame_rate !== '60/1' ||
    Number(video.nb_frames) !== frames ||
    audio.channels !== 2 ||
    (!test && (video.bit_rate < 40000000 || video.bit_rate > 50000000))
  )
    throw Error('Failed media validation')
  if (!test)
    fs.writeFileSync(
      'media/recording.json',
      JSON.stringify({ supersampled: [3840, 2160], ...report }, null, 2) + '\n',
    )
  console.log('Encoded', out, 'in', (Date.now() - start) / 1000, 's')
} finally {
  server.close()
  if (!ff.stdin.writableEnded) ff.stdin.end()
  await browser.close()
}
