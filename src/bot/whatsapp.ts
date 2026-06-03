import makeWASocket, { useMultiFileAuthState, DisconnectReason, ConnectionState, WASocket } from '@whiskeysockets/baileys';
import { Boom } from '@hapi/boom';
import { logger } from '../utils/logger';
import qrcode from 'qrcode-terminal';
import { handlePingCommand } from '../commands/ping';
import { handleStickerCommand } from '../commands/sticker';
import { handleChatCommand } from '../commands/chat';
import { handlePersonaCommand } from '../commands/persona';
import path from 'path';

export class WhatsAppBot {
  private sock: WASocket | null = null;
  private reconnectInterval: NodeJS.Timeout | null = null;

  async init(): Promise<WASocket> {
    // 2. Simpan Sesi WA di folder auth/ biar ngga usah scan QR bolak-balik
    const authFolder = path.join(process.cwd(), 'auth');
    const { state, saveCreds } = await useMultiFileAuthState(authFolder);

    this.sock = makeWASocket({
      auth: state,
      printQRInTerminal: false, // Matiin dulu, soalnya logger Pino suka ngacak-acak gambar QR di terminal
      logger: logger as any, // Ngakalin tipe data Pino
      browser: ['WA Sticker Bot', 'Chrome', '1.0.0'],
    });

    this.sock.ev.on('creds.update', saveCreds);

    this.sock.ev.on('connection.update', (update) => {
      this.handleConnectionUpdate(update);
    });

    this.sock.ev.on('messages.upsert', async (m) => {
      if (m.type !== 'notify') return;
      const msg = m.messages[0];
      if (!msg.message || msg.key.fromMe) return;

      const text = msg.message.conversation || msg.message.extendedTextMessage?.text || msg.message.imageMessage?.caption || msg.message.videoMessage?.caption;
      const cmdParts = text?.trim().split(/\s+/) || [];
      const cmd = cmdParts[0]?.toLowerCase() || '';
      
      if (cmd === 'ping') {
        await handlePingCommand(this.sock!, msg);
        return;
      } 
      
      if (cmd === '.s' || cmd === '.v') {
        await handleStickerCommand(this.sock!, msg, cmd);
        return;
      }

      const isChatCommand = ['.simi', '.ask', '.ai'].includes(cmd);
      const isDirectMessage = !msg.key.remoteJid?.endsWith('@g.us');
      const isMediaMessage = !!(msg.message?.imageMessage || msg.message?.videoMessage || msg.message?.documentMessage || msg.message?.audioMessage);
      const isPureText = !isMediaMessage;

      if (cmd === '.persona') {
        const prompt = cmdParts.slice(1).join(' ').trim();
        await handlePersonaCommand(this.sock!, msg, prompt);
        return;
      }

      if (isChatCommand) {
        const prompt = cmdParts.slice(1).join(' ').trim();
        if (prompt.length > 0) {
          await handleChatCommand(this.sock!, msg, prompt);
        }
      } else if (isDirectMessage && isPureText && text && text.trim().length > 0) {
        await handleChatCommand(this.sock!, msg, text.trim());
      }
    });

    return this.sock;
  }

  private handleConnectionUpdate(update: Partial<ConnectionState>) {
    const { connection, lastDisconnect, qr } = update;

    // 1. Munculin QR Code buat login
    if (qr) {
      const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=500x500&data=${encodeURIComponent(qr)}`;
      console.log('\n======================================================================');
      console.log('🌟 [PENTING] SCAN QR CODE ANDA MELALUI LINK DI BAWAH INI 🌟');
      console.log('Buka link ini di browser HP atau Komputer Anda:');
      console.log(qrImageUrl);
      console.log('======================================================================\n');
      
      // Kita matikan fitur print QR di terminal karena terminal Railway selalu memecah gambarnya
      // qrcode.generate(qr); 
    }

    if (connection === 'close') {
      const statusCode = (lastDisconnect?.error as Boom)?.output?.statusCode;
      const shouldReconnect = statusCode !== DisconnectReason.loggedOut;
      
      logger.warn(`[DISCONNECTED] Connection closed. Reason: ${statusCode}`);

      // 3. Coba konek ulang kalo tiba-tiba putus
      if (shouldReconnect) {
        logger.info('[RECONNECTING] Mencoba reconnect otomatis...');
        this.reconnect();
      } else {
        logger.fatal('[DISCONNECTED] Session logged out. Silakan hapus folder "auth" dan scan QR ulang.');
      }
    } else if (connection === 'open') {
      logger.info('[CONNECTED] WhatsApp berhasil terhubung!');
      if (this.reconnectInterval) {
        clearTimeout(this.reconnectInterval);
        this.reconnectInterval = null;
      }
    }
  }

  private reconnect() {
    if (this.reconnectInterval) return;
    this.reconnectInterval = setTimeout(() => {
      this.reconnectInterval = null;
      this.init().catch((err) => logger.error(`[RECONNECTING] Gagal reconnect: ${err}`));
    }, 5000);
  }

  async stop() {
    if (this.sock) {
      this.sock.end(undefined); // Tutup koneksi dengan aman
    }
  }
}
