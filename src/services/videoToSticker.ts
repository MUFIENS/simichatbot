import os from 'os';
import path from 'path';
import fs from 'fs';
import { runFFmpeg } from '../utils/ffmpeg';
import { addExifToWebp } from '../utils/exif';
import { cleanupTempFiles } from '../utils/cleanup';
import { logger } from '../utils/logger';

/**
 * Converts a video buffer to a WhatsApp animated sticker WebP buffer.
 * @param videoBuffer The raw video buffer
 * @param packName The sticker pack name
 * @param author The sticker author name
 * @returns A Buffer containing the animated WebP sticker
 */
export async function processVideoToSticker(
  videoBuffer: Buffer,
  packName: string = 'mufiens',
  author: string = 'maliq'
): Promise<Buffer> {
  const tempId = Date.now().toString() + Math.random().toString(36).substring(7);
  const tempInput = path.join(os.tmpdir(), `vid_${tempId}.mp4`);
  const tempOutput = path.join(os.tmpdir(), `webp_${tempId}.webp`);

  try {
    // 1. Simpan buffer videonya ke file sementara (temp) dulu
    fs.writeFileSync(tempInput, videoBuffer);

    // 2. Siapin amunisi FFmpeg buat convert ke WebP
    // Spek stiker animasi WA: kotak 512x512, durasi max 10 detik, terus di-loop
    const args = [
      '-i', tempInput,
      '-vcodec', 'libwebp',
      '-vf', "scale=512:512:force_original_aspect_ratio=increase,crop=512:512,fps=10",
      '-lossless', '0',
      '-compression_level', '4',
      '-qscale', '30',
      '-loop', '0',
      '-ss', '00:00:00',
      '-t', '00:00:10',
      '-preset', 'default',
      '-an',
      '-vsync', '0',
      '-y',
      tempOutput
    ];

    // 3. Eksekusi FFmpeg
    await runFFmpeg(args);

    // 4. Baca hasil jadinya
    const webpBuffer = fs.readFileSync(tempOutput);

    // 5. Suntik metadata EXIF (buat nama author stikernya)
    const finalBuffer = await addExifToWebp(webpBuffer, packName, author);
    return finalBuffer;

  } catch (error) {
    logger.error(`Error processing video to sticker: ${error}`);
    throw new Error('Gagal memproses video menjadi stiker. Pastikan video tidak korup.');
  } finally {
    // 6. Jangan lupa buang sampah (file temp-nya)
    await cleanupTempFiles([tempInput, tempOutput]);
  }
}
