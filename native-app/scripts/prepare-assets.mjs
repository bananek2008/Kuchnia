import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const root = process.cwd();
const assets = path.join(root, 'assets');
const SIZE = 1024;
const source = path.join(assets, 'cookforever-icon.webp');
const encodedSource = path.join(assets, 'cookforever-icon.webp.base64');
await fs.mkdir(assets, { recursive: true });
const encoded = (await fs.readFile(encodedSource, 'utf8')).trim();
const decoded = Buffer.from(encoded, 'base64');
if (decoded.length < 5000 || decoded.subarray(0, 4).toString('ascii') !== 'RIFF' || decoded.subarray(8, 12).toString('ascii') !== 'WEBP') {
  throw new Error('The bundled square CookForever icon is invalid or incomplete.');
}
await fs.writeFile(source, decoded);

// The square user-supplied image is used edge-to-edge. No contain-fit padding,
// no 60% safe-zone shrink and no automatic zoom-out: Android applies its own
// launcher mask to the square icon after installation.
const metadata = await sharp(source).metadata();
if (!metadata.width || !metadata.height) throw new Error('The bundled CookForever icon is missing or invalid.');
const icon = await sharp(source).rotate().resize(SIZE, SIZE, { fit: 'fill' }).png().toBuffer();
await fs.writeFile(path.join(assets, 'icon.png'), icon);
await fs.writeFile(path.join(assets, 'adaptive-icon.png'), icon);

const sample = await sharp(source).rotate().resize(1, 1, { fit: 'fill' }).removeAlpha().raw().toBuffer();
const backgroundColor = '#' + Array.from(sample).slice(0, 3).map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase();
const background = { r: sample[0], g: sample[1], b: sample[2], alpha: 1 };
const splashMark = await sharp(source).rotate().resize(700, 700, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
await sharp({ create: { width: SIZE, height: SIZE, channels: 4, background } })
  .composite([{ input: splashMark, gravity: 'centre' }])
  .png().toFile(path.join(assets, 'splash.png'));
await fs.writeFile(path.join(assets, 'icon-background.json'), JSON.stringify({ backgroundColor }, null, 2) + '\n');
console.log('CookForever square icon prepared edge-to-edge; Android launcher mask handles the final crop.');
