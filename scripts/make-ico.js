// Builds a multi-resolution Windows .ico from the Zanova app icon (PNG-in-ICO, Vista+).
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const SRC = path.join(__dirname, '..', 'public', 'brand', 'app-icon.png');
const OUT = path.join(__dirname, '..', 'build', 'icon.ico');
const SIZES = [16, 24, 32, 48, 64, 128, 256];

(async () => {
  const buffers = [];
  for (const size of SIZES) {
    const png = await sharp(SRC)
      .resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png({ compressionLevel: 9 })
      .toBuffer();
    buffers.push({ size, png });
  }

  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);            // reserved
  header.writeUInt16LE(1, 2);            // type: icon
  header.writeUInt16LE(buffers.length, 4);

  const entries = [];
  let offset = 6 + buffers.length * 16;
  for (const { size, png } of buffers) {
    const e = Buffer.alloc(16);
    e.writeUInt8(size >= 256 ? 0 : size, 0);  // width (0 = 256)
    e.writeUInt8(size >= 256 ? 0 : size, 1);  // height
    e.writeUInt8(0, 2);                       // palette
    e.writeUInt8(0, 3);                       // reserved
    e.writeUInt16LE(1, 4);                    // colour planes
    e.writeUInt16LE(32, 6);                   // bits per pixel
    e.writeUInt32LE(png.length, 8);           // size of image data
    e.writeUInt32LE(offset, 12);              // offset
    offset += png.length;
    entries.push(e);
  }

  fs.writeFileSync(OUT, Buffer.concat([header, ...entries, ...buffers.map((b) => b.png)]));
  console.log(`wrote ${OUT} (${SIZES.join(', ')} px, ${(fs.statSync(OUT).size / 1024).toFixed(1)} KB)`);
})();
