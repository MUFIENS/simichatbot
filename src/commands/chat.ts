import { WASocket, proto, WAMessage } from '@whiskeysockets/baileys';
import { aiService } from '../services/ai';
import { logger } from '../utils/logger';

const TIMEOUT_MS = 15000;

export async function handleChatCommand(sock: WASocket, msg: proto.IWebMessageInfo, text: string) {
  const remoteJid = msg.key?.remoteJid;
  if (!remoteJid) return;

  // Kalo lagi cooldown, cuekin aja biar ngga kena spam
  if (aiService.isCooldown(remoteJid)) {
    return;
  }

  aiService.setCooldown(remoteJid);

  try {
    // Kasih status "sedang mengetik..." biar kayak manusia betulan
    await sock.sendPresenceUpdate('composing', remoteJid);

    // Kita balap nih, mana yg lebih cepet: respon AI atau Timeout
    const timeoutPromise = new Promise<string>((_, reject) => {
      setTimeout(() => reject(new Error('TIMEOUT')), TIMEOUT_MS);
    });

    // Jalanin AInya trus dibatasin waktunya
    const aiPromise = aiService.generateResponse(remoteJid, text);
    const responseText = await Promise.race([aiPromise, timeoutPromise]);

    // Kalo sukses baru kita catet ke sejarah (history)
    aiService.addHistory(remoteJid, 'user', text);
    aiService.addHistory(remoteJid, 'model', responseText);

    // Gas kirim balasannya
    await sock.sendMessage(remoteJid, { text: responseText }, { quoted: msg as WAMessage });

  } catch (error: any) {
    const persona = aiService.getPersona(remoteJid);
    let fallbackMsg = persona === 'cewe' 
      ? 'Aduh, otak aku lagi nge-blank nih bestie. Coba tanya lagi ntar yak!'
      : 'Waduh, otak Simi lagi nge-blank nih bro. Coba tanya lagi ntar yak!';
    
    if (error.message === 'QUOTA_EXCEEDED') {
      logger.warn(`[ChatCommand] quota exceeded for ${remoteJid}`);
      fallbackMsg = 'Mohon maaf, limit penggunaan AI Anda (200 pesan / 3 jam) telah habis untuk saat ini.\n\nSilakan coba kembali dalam beberapa jam ke depan. Terima kasih! 🙏';
    } else if (error.message === 'TIMEOUT') {
      logger.warn(`[ChatCommand] timeout for ${remoteJid}`);
      fallbackMsg = persona === 'cewe'
        ? 'Bentar bestie, aku mikirnya kelamaan nih. Pusing kepalaku!'
        : 'Bentar yak, mikirnya kelamaan nih. Pusing gue!';
    } else if (error?.status === 429 || error?.response?.status === 429) {
      // Hitung kapan reset berikutnya (14:00 WIB)
      const now = new Date();
      const utcHours = now.getUTCHours();
      const wibHours = (utcHours + 7) % 24;
      const resetTime = wibHours >= 14 ? 'besok pada pukul 14:00 WIB' : 'hari ini pada pukul 14:00 WIB';

      fallbackMsg = `Mohon maaf, kuota harian AI dari sistem pusat saat ini telah habis.\n\nSistem AI akan kembali aktif ${resetTime}. Terima kasih atas pengertiannya! 🙏`;
    }

    await sock.sendMessage(remoteJid, { text: fallbackMsg }, { quoted: msg as WAMessage });
  } finally {
    // Hapus status ngetiknya
    await sock.sendPresenceUpdate('paused', remoteJid);
  }
}
