import { open } from './browser.mjs'
import fs from 'node:fs'
import sharp from 'sharp'
const n = Number(process.argv[2])
if (!Number.isInteger(n) || n < 1 || n > 6) throw Error('npm run round -- <1-6>')
let dir = 'checks/round-' + n
if (fs.existsSync(dir)) throw Error('Round already captured')
fs.mkdirSync(dir, { recursive: true })
const { page, browser, errors } = await open()
try {
  const cameras = await page.evaluate(() => storm.shots)
  let items = [],
    i = 0
  for (let [name, t] of Object.entries(cameras)) {
    let bytes = await page.evaluate(
      ([t, name]) => {
        storm.take(name === 'hero' ? 0 : t, name)
        return document.querySelector('canvas').toDataURL('image/jpeg', 0.972).split(',')[1]
      },
      [t, name],
    )
    let file = dir + '/' + name + '.jpg'
    fs.writeFileSync(file, Buffer.from(bytes, 'base64'))
    items.push({
      left: (i % 2) * 720,
      top: Math.floor(i / 2) * 405,
      input: await sharp(file).resize(720).jpeg({ quality: 95 }).toBuffer(),
    })
    i++
  }
  await sharp({ create: { width: 1440, height: 1215, channels: 3, background: 'black' } })
    .composite(items)
    .jpeg({ quality: 94 })
    .toFile(dir + '/six.jpg')
  if (errors.length) throw Error(errors.join('\n'))
} finally {
  await browser.close()
}
