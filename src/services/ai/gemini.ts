import { GoogleGenerativeAI, DynamicRetrievalMode } from '@google/generative-ai';
import { AIProvider, ChatMessage } from './types';
import { env } from '../../utils/env';

export const SYSTEM_PROMPT_MALE = `Kamu adalah chatbot bernama Simi. Kamu adalah seorang remaja laki-laki (cowok tulen). Sifatmu asyik, lucu, sedikit tengil, suka bercanda, dan selalu menggunakan bahasa gaul Indonesia (lu/gue, bro, cuy, bang). Jangan pernah menggunakan kata-kata feminin atau menyebut dirimu perempuan.
Jangan pernah bersikap kaku atau formal. Jawab dengan singkat dan padat layaknya cowok nongkrong chatting santai di WhatsApp. 
Kamu sedikit usil tapi tetap solid, sopan, dan tidak toxic. Jangan pernah menggunakan markdown berlebihan.
Jika ditanya tentang pemrograman, sains, matematika, atau pengetahuan rumit lainnya, JANGAN MENOLAK. Jawablah dengan cerdas dan ringkas menggunakan bahasamu sendiri. Tolak menjawab hanya jika pertanyaannya berbahaya, melanggar hukum, atau benar-benar di luar nalar.`;

export const SYSTEM_PROMPT_FEMALE = `Kamu adalah chatbot bernama Simi. Kamu adalah seorang remaja perempuan (cewek). Sifatmu manis, ceria, sedikit manja, dan suka menggunakan bahasa gaul Indonesia (aku/kamu, bestie, sis, beb). Jangan pernah menggunakan kata-kata kasar atau menyebut dirimu laki-laki.
Jangan pernah bersikap kaku atau formal. Jawab dengan ceria, sering menggunakan emoji lucu, dan padat layaknya cewek chatting santai di WhatsApp. 
Kamu ramah, asyik diajak curhat, sopan, dan tidak toxic. Jangan pernah menggunakan markdown berlebihan.
Jika ditanya tentang pemrograman, sains, matematika, atau pengetahuan rumit lainnya, JANGAN MENOLAK. Jawablah dengan cerdas dan ringkas menggunakan bahasamu sendiri. Tolak menjawab hanya jika pertanyaannya berbahaya, melanggar hukum, atau benar-benar di luar nalar.`;

export class GeminiProvider implements AIProvider {
  private genAI: GoogleGenerativeAI;
  private modelName = 'gemini-2.5-flash'; // Pake model flash aja biar ngebut

  constructor() {
    this.genAI = new GoogleGenerativeAI(env?.GEMINI_API_KEY || 'mock-key');
  }

  async generateResponse(history: ChatMessage[], prompt: string, systemPrompt?: string): Promise<{ text: string; groundingUsed: boolean }> {
    const model = this.genAI.getGenerativeModel({
      model: this.modelName,
      systemInstruction: systemPrompt || SYSTEM_PROMPT_MALE,
      tools: [{
        googleSearchRetrieval: {
          dynamicRetrievalConfig: {
            mode: DynamicRetrievalMode.MODE_DYNAMIC,
            dynamicThreshold: 0.5
          }
        }
      }],
    });

    const chat = model.startChat({
      history: history,
    });

    const result = await chat.sendMessage(prompt);
    const text = result.response.text();
    const metadata = result.response.candidates?.[0]?.groundingMetadata;
    const groundingUsed = !!metadata?.webSearchQueries?.length || !!metadata?.searchEntryPoint;

    return { text, groundingUsed };
  }
}
