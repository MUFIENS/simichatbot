import sharp from 'sharp';
import { addExifToWebp } from '../utils/exif';
import { logger } from '../utils/logger';

/**
 * Converts an image buffer to a WhatsApp sticker WebP buffer.
 * @param imageBuffer The raw image buffer
 * @param packName The sticker pack name
 * @param author The sticker author name
 * @returns A Buffer containing the WebP sticker
 */
export async function processImageToSticker(
  imageBuffer: Buffer,
  packName: string = 'mufiens',
  author: string = 'maliq'
): Promise<Buffer> {
  try {
    // Ubah fotonya jadi WebP pake Sharp (biar ukurannya kecil & background bisa transparan)
    const webpBuffer = await sharp(imageBuffer)
      .resize(512, 512, {
        fit: 'cover',
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      })
      .webp({ quality: 75, lossless: false })
      .toBuffer();

    // Suntik metadata EXIF
    const finalBuffer = await addExifToWebp(webpBuffer, packName, author);
    return finalBuffer;
  } catch (error) {
    logger.error(`Error processing image to sticker: ${error}`);
    throw new Error('Gagal memproses gambar menjadi stiker.');
  }
}
