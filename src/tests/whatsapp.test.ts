import { WhatsAppBot } from '../bot/whatsapp';

vi.mock('@whiskeysockets/baileys', () => {
  return {
    default: vi.fn(() => ({
      ev: {
        on: vi.fn(),
      },
      logout: vi.fn(),
    })),
    useMultiFileAuthState: vi.fn().mockResolvedValue({
      state: {},
      saveCreds: vi.fn(),
    }),
    DisconnectReason: {
      loggedOut: 401,
      restartRequired: 515,
    },
  };
});

import { validateEnv } from '../utils/env';

describe('WhatsAppBot', () => {
  let bot: WhatsAppBot;

  beforeAll(() => {
    process.env.NODE_ENV = 'test';
    process.env.GEMINI_API_KEY = 'mock-key';
    validateEnv();
    vi.clearAllMocks();
    bot = new WhatsAppBot();
  });

  it('should initialize and return the bot instance', async () => {
    const instance = await bot.init();
    expect(instance).toBeDefined();
    expect(instance?.ev.on).toBeDefined();
  });
});
