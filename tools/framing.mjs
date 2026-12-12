import { open } from './browser.mjs'
import sharp from 'sharp'
const { browser, page, errors } = await open('fixed', 768)
try {
  let frames = []
  for (let i = 0; i < 65; i++) {
    let jpg = await page.evaluate((t) => {
      storm.take(t, 'film')
      return document.querySelector('canvas').toDataURL('image/jpeg', 0.9).split(',')[1]
    }, i)
    frames.push({
      top: Math.floor(i / 5) * 144,
      left: (i % 5) * 256,
      input: await sharp(Buffer.from(jpg, 'base64')).resize(256).toBuffer(),
    })
  }
  await sharp({ create: { width: 1280, height: 1872, channels: 3, background: 'black' } })
    .composite(frames)
    .jpeg({ quality: 92 })
    .toFile('.world-check/film.jpg')
  if (errors.length) throw Error(errors.join('\n'))
} finally {
  await browser.close()
}
