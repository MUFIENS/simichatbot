import { WASocket, proto, WAMessage } from '@whiskeysockets/baileys';
import { logger } from '../utils/logger';

export async function handlePingCommand(sock: WASocket, msg: proto.IWebMessageInfo) {
  if (!msg.key) return;
  const remoteJid = msg.key.remoteJid;
  if (!remoteJid) return;

  try {
    await sock.sendMessage(remoteJid, { text: 'pong' }, { quoted: msg as WAMessage });
    logger.info(`Replied pong to ${remoteJid}`);
  } catch (error) {
    logger.error(`Failed to send pong to ${remoteJid}: ${error}`);
  }
}
