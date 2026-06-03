import { WASocket, proto, WAMessage } from '@whiskeysockets/baileys';
import { aiService } from '../services/ai';

export async function handlePersonaCommand(sock: WASocket, msg: proto.IWebMessageInfo, text: string) {
  const remoteJid = msg.key?.remoteJid;
  if (!remoteJid) return;

  const targetPersona = text.trim().toLowerCase();

  if (targetPersona === 'cowo' || targetPersona === 'cewe') {
    aiService.setPersona(remoteJid, targetPersona);
    await sock.sendMessage(remoteJid, { 
      text: targetPersona === 'cowo' 
        ? 'Oke bro, sekarang gue jadi cowok tongkrongan! 😎' 
        : 'Oke bestie, sekarang aku jadi cewek! 💅✨' 
    }, { quoted: msg as WAMessage });
  } else {
    await sock.sendMessage(remoteJid, { 
      text: 'Format salah! Gunakan: *.persona cowo* atau *.persona cewe*' 
    }, { quoted: msg as WAMessage });
  }
}
