import { downloadContentFromMessage, proto } from '@whiskeysockets/baileys';
import { logger } from './logger';

export type MediaType = 'image' | 'video' | 'audio' | 'document' | 'sticker';

/**
 * Downloads media from a Baileys message.
 * @param message The media message object (e.g., msg.message.imageMessage)
 * @param type The type of media to download
 * @returns A Buffer containing the downloaded media
 */
export async function downloadMedia(
  message: proto.Message.IImageMessage | proto.Message.IVideoMessage,
  type: MediaType
): Promise<Buffer> {
  try {
    const stream = await downloadContentFromMessage(message, type);
    let buffer = Buffer.from([]);

    for await (const chunk of stream) {
      buffer = Buffer.concat([buffer, chunk]);
    }

    return buffer;
  } catch (error) {
    logger.error(`Failed to download media: ${error}`);
    throw new Error('Gagal mengunduh media. Silakan coba lagi.');
  }
}
