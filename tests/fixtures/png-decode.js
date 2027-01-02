import { inflateSync } from 'node:zlib';

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function decodePngBuffer(buffer) {
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  for (let i = 0; i < signature.length; i++) {
    if (buffer[i] !== signature[i]) throw new Error('Invalid PNG signature');
  }
  let offset = 8;
  let width = 0;
  let height = 0;
  let colorType = 0;
  let bitDepth = 0;
  let interlace = 0;
  const idat = [];
  while (offset < buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.toString('ascii', offset + 4, offset + 8);
    const data = buffer.subarray(offset + 8, offset + 8 + length);
    offset += 12 + length;
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
      interlace = data[12];
    } else if (type === 'IDAT') {
      idat.push(data);
    } else if (type === 'IEND') {
      break;
    }
  }
  if (bitDepth !== 8 || interlace !== 0) throw new Error('Unsupported PNG format');
  const channels = colorType === 6 ? 4 : (colorType === 2 ? 3 : 0);
  if (!channels) throw new Error('Unsupported PNG color type');
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  const pixels = new Uint8ClampedArray(width * height * 4);
  const prev = new Uint8Array(stride);
  const cur = new Uint8Array(stride);
  let pos = 0;
  for (let y = 0; y < height; y++) {
    const filter = raw[pos++];
    for (let x = 0; x < stride; x++) {
      const rawByte = raw[pos++];
      const left = x >= channels ? cur[x - channels] : 0;
      const up = prev[x];
      const upLeft = x >= channels ? prev[x - channels] : 0;
      let value;
      if (filter === 0) value = rawByte;
      else if (filter === 1) value = rawByte + left;
      else if (filter === 2) value = rawByte + up;
      else if (filter === 3) value = rawByte + Math.floor((left + up) / 2);
      else if (filter === 4) value = rawByte + paeth(left, up, upLeft);
      else throw new Error('Unsupported PNG filter ' + filter);
      cur[x] = value & 0xff;
    }
    for (let x = 0; x < width; x++) {
      const src = x * channels;
      const dst = (y * width + x) * 4;
      if (channels === 4) {
        pixels[dst] = cur[src];
        pixels[dst + 1] = cur[src + 1];
        pixels[dst + 2] = cur[src + 2];
        pixels[dst + 3] = cur[src + 3];
      } else {
        pixels[dst] = cur[src];
        pixels[dst + 1] = cur[src + 1];
        pixels[dst + 2] = cur[src + 2];
        pixels[dst + 3] = 255;
      }
    }
    prev.set(cur);
  }
  return { width, height, data: pixels };
}

function decodePngDataUrl(dataUrl) {
  const text = String(dataUrl || '');
  const comma = text.indexOf(',');
  if (text.indexOf('data:image/png;base64,') !== 0 || comma < 0) throw new Error('Invalid PNG data URL');
  return decodePngBuffer(Buffer.from(text.slice(comma + 1), 'base64'));
}

function blankRgba(width, height, value = 255) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    data[i * 4] = value;
    data[i * 4 + 1] = value;
    data[i * 4 + 2] = value;
    data[i * 4 + 3] = 255;
  }
  return { width, height, data };
}

function pasteScaled(dest, src, destX, destY, destW, destH) {
  for (let y = 0; y < destH; y++) {
    const sy = Math.min(src.height - 1, Math.floor((y * src.height) / destH));
    for (let x = 0; x < destW; x++) {
      const sx = Math.min(src.width - 1, Math.floor((x * src.width) / destW));
      const dx = destX + x;
      const dy = destY + y;
      if (dx < 0 || dy < 0 || dx >= dest.width || dy >= dest.height) continue;
      const s = (sy * src.width + sx) * 4;
      const d = (dy * dest.width + dx) * 4;
      dest.data[d] = src.data[s];
      dest.data[d + 1] = src.data[s + 1];
      dest.data[d + 2] = src.data[s + 2];
      dest.data[d + 3] = src.data[s + 3];
    }
  }
  return dest;
}

function qrPixelsInBox(width, height, qr, ratio = 0.6) {
  const canvas = blankRgba(width, height, 255);
  const size = Math.max(8, Math.round(Math.min(width, height) * ratio));
  const x = Math.floor((width - size) / 2);
  const y = Math.floor((height - size) / 2);
  return pasteScaled(canvas, qr, x, y, size, size);
}

export { decodePngBuffer, decodePngDataUrl, blankRgba, pasteScaled, qrPixelsInBox };
