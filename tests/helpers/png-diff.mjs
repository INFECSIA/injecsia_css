/**
 * Zero-dependency PNG decoder and pixel-by-pixel diff utility (node:zlib).
 *
 * Supports 8-bit PNG RGB (colorType 2), RGBA (colorType 6), Grayscale (0),
 * and Grayscale+Alpha (4) with filter types 0..4 (None, Sub, Up, Average, Paeth).
 */
import { inflateSync } from 'node:zlib';

const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

function paethPredictor(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

export function decodePng(buffer) {
  if (!buffer.subarray(0, 8).equals(PNG_SIGNATURE)) {
    throw new Error('Invalid PNG signature');
  }

  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  const idatChunks = [];

  while (offset < buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.subarray(offset + 4, offset + 8).toString('ascii');
    const data = buffer.subarray(offset + 8, offset + 8 + length);

    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
    } else if (type === 'IDAT') {
      idatChunks.push(data);
    } else if (type === 'IEND') {
      break;
    }

    offset += 12 + length;
  }

  if (bitDepth !== 8) {
    throw new Error(`Unsupported PNG bit depth: ${bitDepth}`);
  }

  const channelsByType = { 0: 1, 2: 3, 4: 2, 6: 4 };
  const bpp = channelsByType[colorType];
  if (!bpp) {
    throw new Error(`Unsupported PNG color type: ${colorType}`);
  }

  const inflated = inflateSync(Buffer.concat(idatChunks));
  const stride = width * bpp;
  const raw = new Uint8Array(height * stride);

  let inPos = 0;
  for (let y = 0; y < height; y++) {
    const filter = inflated[inPos++];
    const rowStart = y * stride;
    const prevRowStart = (y - 1) * stride;

    for (let x = 0; x < stride; x++) {
      const byte = inflated[inPos++];
      const a = x >= bpp ? raw[rowStart + x - bpp] : 0;
      const b = y > 0 ? raw[prevRowStart + x] : 0;
      const c = y > 0 && x >= bpp ? raw[prevRowStart + x - bpp] : 0;

      if (filter === 0) raw[rowStart + x] = byte;
      else if (filter === 1) raw[rowStart + x] = (byte + a) & 0xff;
      else if (filter === 2) raw[rowStart + x] = (byte + b) & 0xff;
      else if (filter === 3) raw[rowStart + x] = (byte + ((a + b) >> 1)) & 0xff;
      else if (filter === 4) raw[rowStart + x] = (byte + paethPredictor(a, b, c)) & 0xff;
      else throw new Error(`Unsupported PNG scanline filter: ${filter}`);
    }
  }

  const rgba = new Uint8Array(width * height * 4);
  for (let i = 0, p = 0; i < width * height; i++, p += 4) {
    const src = i * bpp;
    if (colorType === 6) {
      rgba[p] = raw[src];
      rgba[p + 1] = raw[src + 1];
      rgba[p + 2] = raw[src + 2];
      rgba[p + 3] = raw[src + 3];
    } else if (colorType === 2) {
      rgba[p] = raw[src];
      rgba[p + 1] = raw[src + 1];
      rgba[p + 2] = raw[src + 2];
      rgba[p + 3] = 255;
    } else if (colorType === 4) {
      rgba[p] = rgba[p + 1] = rgba[p + 2] = raw[src];
      rgba[p + 3] = raw[src + 1];
    } else {
      rgba[p] = rgba[p + 1] = rgba[p + 2] = raw[src];
      rgba[p + 3] = 255;
    }
  }

  return { width, height, rgba };
}

/** Compare two PNG buffers pixel-by-pixel with minor subpixel tolerance. */
export function comparePngBuffers(actualBuf, baselineBuf, { channelThreshold = 8 } = {}) {
  const actual = decodePng(actualBuf);
  const baseline = decodePng(baselineBuf);

  if (actual.width !== baseline.width || actual.height !== baseline.height) {
    return {
      sameDimensions: false,
      actualWidth: actual.width,
      actualHeight: actual.height,
      baselineWidth: baseline.width,
      baselineHeight: baseline.height,
      totalPixels: baseline.width * baseline.height,
      diffPixels: baseline.width * baseline.height,
      diffRatio: 1,
    };
  }

  const totalPixels = actual.width * actual.height;
  let diffPixels = 0;

  for (let i = 0; i < totalPixels * 4; i += 4) {
    const dr = Math.abs(actual.rgba[i] - baseline.rgba[i]);
    const dg = Math.abs(actual.rgba[i + 1] - baseline.rgba[i + 1]);
    const db = Math.abs(actual.rgba[i + 2] - baseline.rgba[i + 2]);
    const da = Math.abs(actual.rgba[i + 3] - baseline.rgba[i + 3]);
    if (dr > channelThreshold || dg > channelThreshold || db > channelThreshold || da > channelThreshold) {
      diffPixels += 1;
    }
  }

  return {
    sameDimensions: true,
    width: actual.width,
    height: actual.height,
    totalPixels,
    diffPixels,
    diffRatio: totalPixels === 0 ? 0 : diffPixels / totalPixels,
  };
}
