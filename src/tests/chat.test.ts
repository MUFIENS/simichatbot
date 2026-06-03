import { handleChatCommand } from '../commands/chat';
import { aiService } from '../services/ai';
import { logger } from '../utils/logger';
import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../services/ai', () => {
  return {
    aiService: {
      isCooldown: vi.fn(),
      setCooldown: vi.fn(),
      generateResponse: vi.fn(),
      addHistory: vi.fn(),
      getPersona: vi.fn(),
    }
  };
});

describe('Chat Command Handler', () => {
  let mockSock: any;
  let mockMsg: any;

  beforeEach(() => {
    mockSock = {
      sendPresenceUpdate: vi.fn().mockResolvedValue(undefined),
      sendMessage: vi.fn().mockResolvedValue(undefined),
    };
    mockMsg = {
      key: { remoteJid: '123@s.whatsapp.net' }
    };
    vi.clearAllMocks();
    vi.mocked(aiService.getPersona).mockReturnValue('cowo');
  });

  it('should exit early if user is in cooldown', async () => {
    vi.mocked(aiService.isCooldown).mockReturnValue(true);
    await handleChatCommand(mockSock, mockMsg, 'hello');
    expect(mockSock.sendPresenceUpdate).not.toHaveBeenCalled();
  });

  it('should call generateResponse and send message on success', async () => {
    vi.mocked(aiService.isCooldown).mockReturnValue(false);
    vi.mocked(aiService.generateResponse).mockResolvedValue('Halo bro');

    await handleChatCommand(mockSock, mockMsg, 'hello');

    expect(mockSock.sendPresenceUpdate).toHaveBeenCalledWith('composing', '123@s.whatsapp.net');
    expect(aiService.generateResponse).toHaveBeenCalledWith('123@s.whatsapp.net', 'hello');
    expect(mockSock.sendMessage).toHaveBeenCalledWith(
      '123@s.whatsapp.net',
      { text: 'Halo bro' },
      { quoted: mockMsg }
    );
    expect(mockSock.sendPresenceUpdate).toHaveBeenCalledWith('paused', '123@s.whatsapp.net');
  });

  it('should handle timeout/API error gracefully with fallback', async () => {
    vi.mocked(aiService.isCooldown).mockReturnValue(false);
    vi.mocked(aiService.generateResponse).mockRejectedValue(new Error('TIMEOUT'));

    await handleChatCommand(mockSock, mockMsg, 'hello');

    expect(mockSock.sendMessage).toHaveBeenCalledWith(
      '123@s.whatsapp.net',
      { text: 'Bentar yak, mikirnya kelamaan nih. Pusing gue!' },
      { quoted: mockMsg }
    );
  });
});
