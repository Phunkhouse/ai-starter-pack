// Draws the launch images an iPhone shows from a tap on the home screen icon until the first page is
// drawn, and the tags that name them. Needs Node 22 or later and `sharp`. Run it after a change to
// the logo, the background or the list of screens, and commit what it writes.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import sharp from 'sharp'

// Change these for the project.
/** The logo per theme: a square SVG without a background, its letters drawn as paths. */
const LOGO = { light: 'brand/logo-light.svg', dark: 'brand/logo-dark.svg' }
/** The background the app's first page has in each theme, so that it takes over without a flash. */
const BACKGROUND = { light: '#ffffff', dark: '#111111' }
/** The logo's width and height in points. */
const LOGO_SIZE = 128
/** Where the files go, and the address they are served at. */
const FOLDER = 'public/launch'
const ADDRESS = '/launch'

// Portrait screens, in points, of the iPhones that run iOS 17 or later (Xcode 27's device list,
// December 2026). iOS takes only an image of exactly the screen's size: add a line for a new size.
const SCREENS = [
  { width: 375, height: 667, scale: 2 }, // SE (2nd, 3rd)
  { width: 414, height: 896, scale: 2 }, // XR, 11
  { width: 375, height: 812, scale: 3 }, // XS, 11 Pro, 12 mini, 13 mini
  { width: 390, height: 844, scale: 3 }, // 12, 12 Pro, 13, 13 Pro, 14, 16e, 17e
  { width: 393, height: 852, scale: 3 }, // 14 Pro, 15, 15 Pro, 16
  { width: 402, height: 874, scale: 3 }, // 16 Pro, 17, 17 Pro, 18 Pro
  { width: 414, height: 896, scale: 3 }, // XS Max, 11 Pro Max
  { width: 420, height: 912, scale: 3 }, // Air
  { width: 428, height: 926, scale: 3 }, // 12 Pro Max, 13 Pro Max, 14 Plus
  { width: 430, height: 932, scale: 3 }, // 14 Pro Max, 15 Plus, 15 Pro Max, 16 Plus
  { width: 440, height: 956, scale: 3 }, // 16 Pro Max, 17 Pro Max, 18 Pro Max
  { width: 466, height: 678, scale: 3 }, // Duo, closed
  { width: 669, height: 951, scale: 3 }, // Duo, open
]

await mkdir(FOLDER, { recursive: true })
const images = []
for (const theme of ['light', 'dark']) {
  const svg = await readFile(LOGO[theme])
  const { width: drawn } = await sharp(svg).metadata()
  for (const { width, height, scale } of SCREENS) {
    const file = `${width * scale}x${height * scale}-${theme}.png`
    // The density draws the SVG at its final size instead of enlarging a small picture.
    const logo = await sharp(svg, {
      density: Math.min((72 * LOGO_SIZE * scale) / drawn, 100_000),
    })
      .resize(LOGO_SIZE * scale, LOGO_SIZE * scale)
      .png()
      .toBuffer()
    await sharp({
      create: {
        width: width * scale,
        height: height * scale,
        channels: 3,
        background: BACKGROUND[theme],
      },
    })
      .composite([{ input: logo }])
      .png({ palette: true, compressionLevel: 9 })
      .toFile(join(FOLDER, file))
    images.push({
      url: `${ADDRESS}/${file}`,
      media: `(device-width: ${width}px) and (device-height: ${height}px) and (-webkit-device-pixel-ratio: ${scale}) and (orientation: portrait) and (prefers-color-scheme: ${theme})`,
    })
  }
}

// The same list twice: tags for any page's <head>, and data for a framework that writes the tags.
const tags = [
  '<meta name="apple-mobile-web-app-capable" content="yes">',
  ...images.map(
    ({ url, media }) =>
      `<link rel="apple-touch-startup-image" media="${media}" href="${url}">`,
  ),
]
await writeFile(join(FOLDER, 'head.html'), tags.join('\n') + '\n')
await writeFile(
  join(FOLDER, 'images.json'),
  JSON.stringify(images, null, 2) + '\n',
)
console.log(`${images.length} launch images in ${FOLDER}`)
