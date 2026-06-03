import ffmpegPath from 'ffmpeg-static';
import { spawn } from 'child_process';
import { logger } from './logger';

/**
 * Runs FFmpeg with the given arguments via child_process.spawn.
 * @param args Array of FFmpeg CLI arguments
 * @returns Promise that resolves on successful exit and rejects on error.
 */
export function runFFmpeg(args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    if (!ffmpegPath) {
      return reject(new Error('ffmpeg-static binary path is missing.'));
    }

    const ffmpegProcess = spawn(ffmpegPath, args);

    if (ffmpegProcess.stderr) {
      ffmpegProcess.stderr.on('data', (data: Buffer) => {
        const output = data.toString();
        logger.trace(`FFmpeg stderr: ${output}`);
      });
    }

    ffmpegProcess.on('close', (code: number | null) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`FFmpeg exited with code ${code}`));
      }
    });

    ffmpegProcess.on('error', (err: Error) => {
      reject(new Error(`FFmpeg process error: ${err.message}`));
    });
  });
}
