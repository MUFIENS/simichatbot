export type MessageRole = 'user' | 'model';

export interface ChatMessage {
  role: MessageRole;
  parts: { text: string }[];
}

export interface ChatHistory {
  messages: ChatMessage[];
  lastInteraction: number; // Dicatet waktunya biar bisa dihapus kalo udah kadaluarsa
}

export interface AIProvider {
  /**
   * Generates a response based on conversation history and a new prompt.
   * @param history The previous messages in the conversation.
   * @param prompt The new message from the user.
   * @param systemPrompt The persona instructions.
   * @returns A promise that resolves to the generated text response and whether grounding (search) was used.
   */
  generateResponse(history: ChatMessage[], prompt: string, systemPrompt?: string): Promise<{ text: string; groundingUsed: boolean }>;
}
