import crypto from 'crypto';
import webpmux from 'node-webpmux';

/**
 * Creates the EXIF metadata buffer for WhatsApp stickers.
 */
function createExif(packname: string, author: string): Buffer {
  const json = {
    'sticker-pack-id': crypto.randomBytes(16).toString('hex'),
    'sticker-pack-name': packname,
    'sticker-pack-publisher': author,
    emojis: [''],
  };

  const stringified = JSON.stringify(json);
  const exif = Buffer.from([
    0x49, 0x49, 0x2A, 0x00, 0x08, 0x00, 0x00, 0x00,
    0x01, 0x00, 0x41, 0x57, 0x07, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x16, 0x00, 0x00, 0x00,
  ]);
  const jsonBuffer = Buffer.from(stringified, 'utf-8');
  exif.writeUInt32LE(jsonBuffer.length, 14);

  return Buffer.concat([exif, jsonBuffer]);
}

/**
 * Injects EXIF metadata into a WebP buffer using node-webpmux.
 * This guarantees the VP8X header is correctly formed.
 */
export async function addExifToWebp(webpBuffer: Buffer, packname: string, author: string): Promise<Buffer> {
  const exifBuffer = createExif(packname, author);
  
  const img = new webpmux.Image();
  await img.load(webpBuffer);
  
  // Masukin data EXIF (Biar ada nama pack stikernya)
  img.exif = exifBuffer;

  // Simpan balik gambar yang udah dimodif ke buffer
  return await img.save(null);
}
