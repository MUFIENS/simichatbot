import { WASocket, proto, WAMessage } from '@whiskeysockets/baileys';
import { logger } from '../utils/logger';
import { downloadMedia } from '../utils/downloadMedia';
import { processImageToSticker } from '../services/imageToSticker';
import { processVideoToSticker } from '../services/videoToSticker';

const MAX_VIDEO_SIZE_BYTES = 5 * 1024 * 1024; // Maksimal 5MB (WA emang pelit ngasih limit sticker wkwk)
const MAX_VIDEO_DURATION_SEC = 10;

export async function handleStickerCommand(sock: WASocket, msg: proto.IWebMessageInfo, cmd: string) {
  const remoteJid = msg.key?.remoteJid;
  if (!remoteJid) return;

  try {
    // 1. Cari tau ini ngirim media langsung atau nge-reply chat yang ada medianya
    const message = msg.message;
    if (!message) return;

    const isImage = message.imageMessage;
    const isVideo = message.videoMessage;
    
    // Cek kalo dia nge-reply chat yang ada gambarnya
    const contextInfo = message.extendedTextMessage?.contextInfo || message.imageMessage?.contextInfo || message.videoMessage?.contextInfo;
    const quotedMessage = contextInfo?.quotedMessage;
    const isQuotedImage = quotedMessage?.imageMessage;
    const isQuotedVideo = quotedMessage?.videoMessage;

    // Targetin ke pesan mana yang ada medianya
    const targetMediaMessage = isImage || isVideo || isQuotedImage || isQuotedVideo;
    const isTargetVideo = isVideo || isQuotedVideo;

    if (!targetMediaMessage) {
      await sock.sendMessage(remoteJid, { text: 'Kirim foto dengan caption .s atau video dengan caption .v' }, { quoted: msg as WAMessage });
      return;
    }

    if (cmd === '.s' && isTargetVideo) {
      await sock.sendMessage(remoteJid, { text: 'Perintah .s hanya untuk foto. Gunakan .v untuk video.' }, { quoted: msg as WAMessage });
      return;
    }

    if (cmd === '.v' && !isTargetVideo) {
      await sock.sendMessage(remoteJid, { text: 'Perintah .v hanya untuk video. Gunakan .s untuk foto.' }, { quoted: msg as WAMessage });
      return;
    }

    // 2. Cek dulu ukuran & durasi videonya jangan sampe kegedean
    if (isTargetVideo) {
      const fileLength = targetMediaMessage.fileLength;
      // Library Baileys kadang ngirim number, kadang object Long. Konvert dulu biar aman.
      let sizeBytes = 0;
      if (typeof fileLength === 'number') sizeBytes = fileLength;
      else if (fileLength && typeof (fileLength as unknown as { toNumber: () => number }).toNumber === 'function') sizeBytes = (fileLength as unknown as { toNumber: () => number }).toNumber();
      else if (typeof fileLength === 'string') sizeBytes = parseInt(fileLength, 10);

      if (sizeBytes > MAX_VIDEO_SIZE_BYTES) {
        await sock.sendMessage(remoteJid, { text: 'Video terlalu besar. Maksimal 5MB.' }, { quoted: msg as WAMessage });
        return;
      }

      const duration = (targetMediaMessage as proto.Message.IVideoMessage).seconds || 0;
      if (duration > MAX_VIDEO_DURATION_SEC) {
        await sock.sendMessage(remoteJid, { text: 'Video terlalu panjang. Maksimal 10 detik.' }, { quoted: msg as WAMessage });
        return;
      }
    }

    // 3. Unduh medianya
    logger.info(`Downloading media for sticker command from ${remoteJid}...`);
    const mediaType = isTargetVideo ? 'video' : 'image';
    const mediaBuffer = await downloadMedia(targetMediaMessage, mediaType);

    // 4. Sulap jadi stiker (WebP)
    logger.info(`Processing ${mediaType} to sticker...`);
    let stickerBuffer: Buffer;
    if (isTargetVideo) {
      stickerBuffer = await processVideoToSticker(mediaBuffer);
    } else {
      stickerBuffer = await processImageToSticker(mediaBuffer);
    }

    // 5. Kirim balik stikernya
    logger.info(`Sending sticker to ${remoteJid}...`);
    await sock.sendMessage(remoteJid, { sticker: stickerBuffer }, { quoted: msg as WAMessage });

  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error(`Failed to handle sticker command: ${errorMessage}`);
    await sock.sendMessage(remoteJid, { text: `Gagal membuat stiker: ${errorMessage}` }, { quoted: msg as WAMessage });
  }
}
