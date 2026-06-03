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
    // 1. Write the video buffer to a temporary file
    fs.writeFileSync(tempInput, videoBuffer);

    // 2. Prepare FFmpeg arguments for WebP conversion
    // WhatsApp animated stickers: 512x512, max 10s, loop=0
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

    // 3. Run FFmpeg
    await runFFmpeg(args);

    // 4. Read the generated WebP file
    const webpBuffer = fs.readFileSync(tempOutput);

    // 5. Inject EXIF metadata
    const finalBuffer = await addExifToWebp(webpBuffer, packName, author);
    return finalBuffer;

  } catch (error) {
    logger.error(`Error processing video to sticker: ${error}`);
    throw new Error('Gagal memproses video menjadi stiker. Pastikan video tidak korup.');
  } finally {
    // 6. Cleanup temporary files
    await cleanupTempFiles([tempInput, tempOutput]);
  }
}
