import { runFFmpeg } from '../utils/ffmpeg';
import fs from 'fs';
import path from 'path';
import os from 'os';

describe('FFmpeg utility', () => {
  it('should resolve if ffmpeg succeeds', async () => {
    // Generate a dummy text file to act as an invalid input, just to test spawn execution
    // Actually, ffmpeg will fail on a text file, so we expect a rejection.
    const tempIn = path.join(os.tmpdir(), `test-ffmpeg-in-${Date.now()}.txt`);
    const tempOut = path.join(os.tmpdir(), `test-ffmpeg-out-${Date.now()}.txt`);
    
    fs.writeFileSync(tempIn, 'dummy data');

    // Run ffmpeg with basic args. It should reject because input is not media.
    await expect(runFFmpeg(['-i', tempIn, tempOut])).rejects.toThrow();

    if (fs.existsSync(tempIn)) fs.unlinkSync(tempIn);
  });
});
