import { AIProvider, ChatHistory, ChatMessage } from './types';
import { GeminiProvider, SYSTEM_PROMPT_MALE, SYSTEM_PROMPT_FEMALE } from './gemini';
import { env } from '../../utils/env';
import { logger } from '../../utils/logger';

export class AIService {
  private provider: AIProvider;
  private historyMap = new Map<string, ChatHistory>();
  private cooldowns = new Set<string>();
  private personaMap = new Map<string, 'cowo' | 'cewe'>();
  private responseCache = new Map<string, { response: string; timestamp: number }>();
  private userUsage = new Map<string, number[]>();

  private readonly MAX_HISTORY = 20; // Batas maksimal chat yang diingat (biar memori ngga jebol)
  private readonly EXPIRE_MS = 30 * 60 * 1000; // Umur ingatannya 30 menit
  private readonly CACHE_TTL_MS = 5 * 60 * 1000; // TTL Cache 5 menit
  private readonly QUOTA_LIMIT = 200; // Jatah 200 chat
  private readonly QUOTA_WINDOW_MS = 3 * 60 * 60 * 1000; // Window kuotanya 3 jam
  private readonly COOLDOWN_MS: number;

  constructor(provider?: AIProvider) {
    this.provider = provider || new GeminiProvider();
    this.COOLDOWN_MS = env?.AI_COOLDOWN_MS || 2000;
    
    // Jalanin tukang bersih-bersih tiap 5 menit
    setInterval(() => this.cleanupExpired(), 5 * 60 * 1000).unref();
  }

  isCooldown(userId: string): boolean {
    return this.cooldowns.has(userId);
  }

  setCooldown(userId: string): void {
    this.cooldowns.add(userId);
    setTimeout(() => {
      this.cooldowns.delete(userId);
    }, this.COOLDOWN_MS).unref();
  }

  getPersona(userId: string): 'cowo' | 'cewe' {
    return this.personaMap.get(userId) || 'cowo';
  }

  setPersona(userId: string, persona: 'cowo' | 'cewe'): void {
    this.personaMap.set(userId, persona);
  }

  getHistory(userId: string): ChatMessage[] {
    const chat = this.historyMap.get(userId);
    return chat ? chat.messages : [];
  }

  addHistory(userId: string, role: 'user' | 'model', text: string): void {
    if (!this.historyMap.has(userId)) {
      this.historyMap.set(userId, { messages: [], lastInteraction: Date.now() });
    }

    const chat = this.historyMap.get(userId)!;
    chat.lastInteraction = Date.now();
    
    chat.messages.push({
      role: role,
      parts: [{ text }],
    });

    // Enforce max history length (always keeping the most recent max)
    if (chat.messages.length > this.MAX_HISTORY) {
      chat.messages.shift(); // Buang yang paling lama
    }
  }

  private cleanupExpired(): void {
    const now = Date.now();
    
    // Bersihin histori chat
    let deletedCount = 0;
    for (const [userId, chat] of this.historyMap.entries()) {
      if (now - chat.lastInteraction > this.EXPIRE_MS) {
        this.historyMap.delete(userId);
        deletedCount++;
      }
    }
    if (deletedCount > 0) {
      logger.info(`[AIService] Cleaned up ${deletedCount} expired chat histories.`);
    }

    // Bersihin catatan kuota
    for (const [userId, timestamps] of this.userUsage.entries()) {
      const validTimestamps = timestamps.filter(t => now - t < this.QUOTA_WINDOW_MS);
      if (validTimestamps.length === 0) {
        this.userUsage.delete(userId);
      } else {
        this.userUsage.set(userId, validTimestamps);
      }
    }
  }

  checkAndConsumeQuota(userId: string): { allowed: boolean; currentUsage: number; remainingQuota: number } {
    const now = Date.now();
    let timestamps = this.userUsage.get(userId) || [];
    
    // Buang log kuota yang umurnya udah lebih dari 3 jam
    timestamps = timestamps.filter(t => now - t < this.QUOTA_WINDOW_MS);
    
    if (timestamps.length >= this.QUOTA_LIMIT) {
      this.userUsage.set(userId, timestamps); // Update daftarnya setelah difilter
      return { allowed: false, currentUsage: timestamps.length, remainingQuota: 0 };
    }

    timestamps.push(now);
    this.userUsage.set(userId, timestamps);
    
    return { allowed: true, currentUsage: timestamps.length, remainingQuota: this.QUOTA_LIMIT - timestamps.length };
  }

  async generateResponse(userId: string, prompt: string): Promise<string> {
    const cacheKey = `${userId}:${prompt.trim().toLowerCase()}`;
    const cached = this.responseCache.get(cacheKey);
    const now = Date.now();

    if (cached && now - cached.timestamp < this.CACHE_TTL_MS) {
      logger.info(`[AIService] cacheHit: true | userId: ${userId} | response_time: 0ms`);
      return cached.response;
    }
    
    logger.info(`[AIService] cacheHit: false | userId: ${userId}`);

    const quota = this.checkAndConsumeQuota(userId);
    if (!quota.allowed) {
      logger.warn(`[AIService] QUOTA_EXCEEDED for ${userId}. Used: ${quota.currentUsage}, Remaining: ${quota.remainingQuota}`);
      throw new Error('QUOTA_EXCEEDED');
    }

    const history = this.getHistory(userId);
    const persona = this.getPersona(userId);
    const systemPrompt = persona === 'cewe' ? SYSTEM_PROMPT_FEMALE : SYSTEM_PROMPT_MALE;
    
    const startTime = Date.now();
    try {
      const { text: responseText, groundingUsed } = await this.provider.generateResponse(history, prompt, systemPrompt);
      const duration = Date.now() - startTime;
      
      logger.info(`[AIService] response_time: ${duration}ms | model_name: GeminiProvider | grounding_used: ${groundingUsed} | currentUsage: ${quota.currentUsage} | remainingQuota: ${quota.remainingQuota}`);
      
      this.responseCache.set(cacheKey, { response: responseText, timestamp: Date.now() });
      return responseText;
    } catch (error: any) {
      const duration = Date.now() - startTime;
      const status = error?.status || error?.response?.status;
      
      if (status === 429) {
        logger.warn(`[AIService] api_error (Rate Limit) for ${userId} after ${duration}ms`);
      } else {
        logger.error(`[AIService] api_error generating response for ${userId} after ${duration}ms: ${error}`);
      }
      throw error;
    }
  }
}

// Export satu instance aja biar bisa dipake bareng-bareng di mana aja
export const aiService = new AIService();
