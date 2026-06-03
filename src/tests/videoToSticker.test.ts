import { describe, it, expect, vi } from 'vitest';
import { processVideoToSticker } from '../services/videoToSticker';
import fs from 'fs';

vi.mock('fs', () => {
  return {
    default: {
      writeFileSync: vi.fn(),
      readFileSync: vi.fn(() => Buffer.from('fake-video-webp')),
      existsSync: vi.fn(() => true),
    }
  };
});

vi.mock('../utils/ffmpeg', () => ({
  runFFmpeg: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('../utils/cleanup', () => ({
  cleanupTempFiles: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('../utils/exif', () => ({
  addExifToWebp: vi.fn((buf) => Buffer.concat([buf, Buffer.from('-exif')])),
}));

describe('Video to Sticker Service', () => {
  it('should process video using ffmpeg and return webp buffer', async () => {
    const inputBuffer = Buffer.from('fake-mp4');
    const result = await processVideoToSticker(inputBuffer);

    expect(fs.writeFileSync).toHaveBeenCalled();
    expect(result.toString()).toBe('fake-video-webp-exif');
  });
});
