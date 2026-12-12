// Verify the exported streams by decoding the whole recording, including frame zero.
import { execFileSync } from 'node:child_process'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import ffmpeg from '@ffmpeg-installer/ffmpeg'
import ffprobe from '@ffprobe-installer/ffprobe'

const file = 'media/Storm-Run.mp4'
const metadata = JSON.parse(
  execFileSync(ffprobe.path, [
    '-loglevel',
    'error',
    '-count_frames',
    '-show_streams',
    '-of',
    'json',
    file,
  ]),
)
const video = metadata.streams.find((s) => s.codec_type === 'video')
const audio = metadata.streams.find((s) => s.codec_type === 'audio')
assert.equal(Number(video.nb_read_frames), 3900)
assert.equal(video.avg_frame_rate, '60/1')
assert.equal(video.width, 1920)
assert.equal(video.height, 1080)
assert.equal(Number(video.duration), 65)
assert(Number(video.bit_rate) > 40e6 && Number(video.bit_rate) < 50e6)
assert.equal(audio.channels, 2)
assert(Math.abs(Number(audio.duration) - 65) < 0.05)
const opts = { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] }
function decode(args) {
  return execFileSync(
    ffmpeg.path,
    ['-hide_banner', '-loglevel', 'error', '-xerror', '-i', file, ...args],
    { ...opts, maxBuffer: 32 * 1024 * 1024 },
  )
}
const pixels = decode(['-an', '-vf', 'scale=64:36,format=gray', '-f', 'rawvideo', 'pipe:1'])
assert.equal(pixels.length, 3900 * 64 * 36)
const sound = decode(['-vn', '-ar', '16000', '-ac', '1', '-f', 's16le', 'pipe:1'])
let min = 255,
  max = 0,
  first = 0,
  repeat = 0,
  longest = 0
const n = 64 * 36
for (let i = 0; i < pixels.length; i += n) {
  let luma = 0,
    diff = 0
  for (let j = i; j < i + n; j++) {
    luma += pixels[j]
    if (i) diff += Math.abs(pixels[j] - pixels[j - n])
  }
  if (!i) first = luma / n
  min = Math.min(min, luma / n)
  max = Math.max(max, luma / n)
  if (i && diff === 0) repeat++
  else repeat = 0
  longest = Math.max(repeat, longest)
}
assert(min > 4 && longest < 4)
function level(start, end) {
  let sum = 0,
    count = 0
  for (let i = start * 32000; i < end * 32000; i += 2) {
    const a = sound.readInt16LE(i) / 32768
    sum += a * a
    count++
  }
  return +(10 * Math.log10(sum / count)).toFixed(1)
}
const levels = { crossing: level(0, 50), harbour: level(60, 64) }
assert(levels.crossing > -50 && levels.harbour < levels.crossing)
mkdirSync('checks/proof', { recursive: true })
const report = {
  decoded: video.nb_read_frames,
  fps: video.avg_frame_rate,
  dimensions: [video.width, video.height],
  bitrate: video.bit_rate,
  seconds: video.duration,
  audio: audio.codec_name,
  channels: audio.channels,
  levelsMonoRmsDbFS: levels,
  meanLuma8Bit: { first, min, max },
  longestIdenticalFramesAt64x36: longest,
  sha256: createHash('sha256').update(readFileSync(file)).digest('hex'),
}
console.log(report)
writeFileSync('checks/proof/film.json', JSON.stringify(report, null, 2) + '\n')
decode(['-y', '-frames:v', '1', '-q:v', '1', 'media/opening.jpg'])
decode([
  '-y',
  '-an',
  '-vf',
  "select='eq(n,0)+eq(n,82)+eq(n,579)+eq(n,865)+eq(n,1312)+eq(n,1819)+eq(n,2220)+eq(n,2600)+eq(n,3030)+eq(n,3290)+eq(n,3500)+eq(n,3899)',scale=480:270,tile=3x4",
  '-frames:v',
  '1',
  '-q:v',
  '2',
  'checks/proof/film.jpg',
])
