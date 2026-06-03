import { WhatsAppBot } from './bot/whatsapp';
import { logger } from './utils/logger';

async function bootstrap() {
  logger.info('[BOOT] Memulai WhatsApp Sticker Bot...');
  
  const bot = new WhatsAppBot();
  
  try {
    await bot.init();
    
    // 5. Matiin server dengan aman (Graceful Shutdown)
    const shutdown = async (signal: string) => {
      logger.info(`\n[SHUTDOWN] Menerima sinyal ${signal}. Menutup koneksi...`);
      await bot.stop();
      logger.info('[SHUTDOWN] Bot berhasil dihentikan dengan aman.');
      process.exit(0);
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));

  } catch (error) {
    logger.fatal(`[BOOT] Gagal memulai bot: ${error}`);
    process.exit(1);
  }
}

bootstrap();
