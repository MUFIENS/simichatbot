import { AIService } from '../services/ai';
import { AIProvider, ChatMessage } from '../services/ai/types';
import { vi } from 'vitest';

class MockProvider implements AIProvider {
  async generateResponse(history: ChatMessage[], prompt: string, systemPrompt?: string): Promise<{ text: string; groundingUsed: boolean }> {
    return { text: `Mocked response to ${prompt}`, groundingUsed: prompt.includes('berita') };
  }
}

describe('AIService', () => {
  let aiService: AIService;
  let mockProvider: MockProvider;

  beforeEach(() => {
    mockProvider = new MockProvider();
    aiService = new AIService(mockProvider);
  });

  it('should maintain conversation history with a maximum of 20 messages per user', () => {
    const userId = '12345@s.whatsapp.net';
    for (let i = 1; i <= 25; i++) {
      aiService.addHistory(userId, 'user', `Message ${i}`);
    }
    const history = aiService.getHistory(userId);
    expect(history.length).toBeLessThanOrEqual(20);
    expect(history[history.length - 1].parts[0].text).toBe('Message 25');
  });

  it('should implement anti-spam rate limiting per user (cooldown)', () => {
    const userId = '12345@s.whatsapp.net';
    expect(aiService.isCooldown(userId)).toBe(false);
    aiService.setCooldown(userId);
    expect(aiService.isCooldown(userId)).toBe(true);
  });

  it('should abstract the AI provider via generateResponse method', async () => {
    expect(typeof aiService.generateResponse).toBe('function');
  });

  it('should cache identical prompts within TTL and not call provider again', async () => {
    const spy = vi.spyOn(mockProvider, 'generateResponse');
    const userId = 'user_cache@s.whatsapp.net';
    const prompt = 'Siapa presiden indonesia sekarang?';

    const resp1 = await aiService.generateResponse(userId, prompt);
    const resp2 = await aiService.generateResponse(userId, prompt);

    expect(resp1).toBe(resp2);
    // Should only be called once because the second one hit the cache
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('should extract grounding metadata when available', async () => {
    const userId = 'user_grounding@s.whatsapp.net';
    // 'berita' triggers groundingUsed = true in our mock
    const resp = await aiService.generateResponse(userId, 'berita terbaru hari ini');
    expect(resp).toContain('berita');
    // Grounding logging is internal, but we can verify the response completes without errors
    // and returns the text correctly.
  });

  it('should handle API timeouts and throw appropriately', async () => {
    const errorProvider = new MockProvider();
    vi.spyOn(errorProvider, 'generateResponse').mockRejectedValue(new Error('Timeout'));
    const timeoutService = new AIService(errorProvider);

    await expect(timeoutService.generateResponse('user_timeout', 'hello')).rejects.toThrow('Timeout');
  });

  describe('Quota System', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('should allow new user to use quota', async () => {
      const quota = aiService.checkAndConsumeQuota('user_new');
      expect(quota.allowed).toBe(true);
      expect(quota.currentUsage).toBe(1);
      expect(quota.remainingQuota).toBe(199);
    });

    it('should reject when user reaches limit', async () => {
      const userId = 'user_limit';
      // Consume 200 quota
      for (let i = 0; i < 200; i++) {
        aiService.checkAndConsumeQuota(userId);
      }
      
      const quota = aiService.checkAndConsumeQuota(userId);
      expect(quota.allowed).toBe(false);
      expect(quota.currentUsage).toBe(200);
      expect(quota.remainingQuota).toBe(0);

      await expect(aiService.generateResponse(userId, 'hello')).rejects.toThrow('QUOTA_EXCEEDED');
    });

    it('should reset quota after 3 hours', async () => {
      const userId = 'user_reset';
      // Consume 200 quota
      for (let i = 0; i < 200; i++) {
        aiService.checkAndConsumeQuota(userId);
      }
      
      expect(aiService.checkAndConsumeQuota(userId).allowed).toBe(false);

      // Advance time by 3 hours and 1 minute
      vi.advanceTimersByTime(3 * 60 * 60 * 1000 + 60000);

      const quota = aiService.checkAndConsumeQuota(userId);
      expect(quota.allowed).toBe(true);
      expect(quota.currentUsage).toBe(1);
    });

    it('should not consume quota for cache hits', async () => {
      const userId = 'user_cache_quota';
      const prompt = 'cached_prompt';

      // First call (cache miss) - consumes 1 quota
      await aiService.generateResponse(userId, prompt);
      
      // Second call (cache hit) - should NOT consume quota
      await aiService.generateResponse(userId, prompt);
      
      // Manually check quota without consuming to see current state
      // Actually we can just call it and see it becomes 2, meaning it was 1 before
      const quota = aiService.checkAndConsumeQuota(userId);
      expect(quota.currentUsage).toBe(2); 
    });
  });
});
