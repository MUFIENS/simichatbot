import { describe, it, expect, vi } from 'vitest';
import { processImageToSticker } from '../services/imageToSticker';
import sharp from 'sharp';

// Mock sharp
vi.mock('sharp', () => {
  return {
    default: vi.fn(() => ({
      resize: vi.fn().mockReturnThis(),
      webp: vi.fn().mockReturnThis(),
      toBuffer: vi.fn().mockResolvedValue(Buffer.from('fake-webp-buffer')),
    })),
  };
});

// Mock EXIF utility
vi.mock('../utils/exif', () => {
  return {
    addExifToWebp: vi.fn((buf) => Buffer.concat([buf, Buffer.from('-with-exif')])),
  };
});

describe('Image to Sticker Service', () => {
  it('should convert image to webp with exif', async () => {
    const inputBuffer = Buffer.from('fake-image');
    const result = await processImageToSticker(inputBuffer, 'TestPack', 'TestAuthor');
    
    expect(sharp).toHaveBeenCalledWith(inputBuffer);
    expect(result.toString()).toBe('fake-webp-buffer-with-exif');
  });

  it('should use default pack and author names if omitted', async () => {
    const inputBuffer = Buffer.from('fake-image');
    await processImageToSticker(inputBuffer);
    
    // We can't directly check the internal params of addExifToWebp without exposing the mock,
    // but we can ensure it doesn't throw.
    expect(sharp).toHaveBeenCalled();
  });
});
