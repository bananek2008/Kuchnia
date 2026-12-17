import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root = process.cwd();
const assets = path.join(root, "assets");
const SIZE = 1024;
await fs.mkdir(assets, { recursive: true });

let iconBuffer;
try {
  const response = await fetch("https://cookforever-pl.vercel.app/api/site-assets", {
    cache: "no-store",
  });
  if (response.ok) {
    const settings = await response.json();
    if (typeof settings.appIcon === "string") {
      if (settings.appIcon.startsWith("data:image/")) {
        iconBuffer = Buffer.from(settings.appIcon.split(",", 2)[1], "base64");
      } else {
        const imageResponse = await fetch(settings.appIcon);
        if (imageResponse.ok) {
          iconBuffer = Buffer.from(await imageResponse.arrayBuffer());
        }
      }
    }
  }
} catch (error) {
  console.warn("Could not download the current CookForever icon; using bundled fallback.", error);
}

if (!iconBuffer) {
  iconBuffer = await fs.readFile(path.join(assets, "default-icon.svg"));
}

const colorSample = await sharp(iconBuffer)
  .rotate()
  .resize(8, 8, { fit: "fill" })
  .ensureAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });

const samplePixel = (x, y) => {
  const offset = (y * colorSample.info.width + x) * colorSample.info.channels;
  return Array.from(colorSample.data.subarray(offset, offset + 4));
};

const corners = [
  samplePixel(0, 0),
  samplePixel(7, 0),
  samplePixel(0, 7),
  samplePixel(7, 7),
];

const opaqueCorners = corners.every(([r, g, b, a]) => a >= 245);
const channelSpread = [0, 1, 2].map((channel) =>
  Math.max(...corners.map((pixel) => pixel[channel])) -
  Math.min(...corners.map((pixel) => pixel[channel]))
);
const solidCornerBackground =
  opaqueCorners && channelSpread.every((spread) => spread <= 28);

const backgroundColor = solidCornerBackground
  ? "#" + [0, 1, 2]
      .map((channel) =>
        Math.round(corners.reduce((sum, pixel) => sum + pixel[channel], 0) / 4)
          .toString(16)
          .padStart(2, "0")
      )
      .join("")
      .toUpperCase()
  : "#F7F8F3";

const hex = backgroundColor.slice(1);
const background = {
  r: parseInt(hex.slice(0, 2), 16),
  g: parseInt(hex.slice(2, 4), 16),
  b: parseInt(hex.slice(4, 6), 16),
  alpha: 1,
};

async function containedImage(size) {
  return sharp(iconBuffer)
    .rotate()
    .resize(size, size, {
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
      withoutEnlargement: false,
    })
    .png()
    .toBuffer();
}

async function makeCanvas(destination, foregroundSize, canvasBackground) {
  const foreground = await containedImage(foregroundSize);
  await sharp({
    create: {
      width: SIZE,
      height: SIZE,
      channels: 4,
      background: canvasBackground,
    },
  })
    .composite([{ input: foreground, gravity: "centre" }])
    .png()
    .toFile(path.join(assets, destination));
}

// Adaptive icons are masked differently by Android launchers. Keep the whole
// uploaded mark within the central safe area instead of filling the crop zone.
await makeCanvas(
  "adaptive-icon.png",
  Math.round(SIZE * 0.60),
  { r: 0, g: 0, b: 0, alpha: 0 }
);

// Keep the legacy icon and splash artwork comfortably inside their canvas too.
await makeCanvas(
  "icon.png",
  Math.round(SIZE * 0.76),
  background
);
await makeCanvas(
  "splash.png",
  Math.round(SIZE * 0.48),
  background
);

await fs.writeFile(
  path.join(assets, "icon-background.json"),
  JSON.stringify({ backgroundColor }, null, 2) + "\n",
  "utf8"
);

console.log(
  "CookForever Android icons prepared with safe margins. Adaptive foreground: 60%; background: " +
    backgroundColor
);
