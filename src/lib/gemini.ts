import { AXIO_SYSTEM_PROMPT } from './gemini_prompts';

export const ai = {
  models: {
    generateContent: async (args: { model: string; contents: any; config?: any }) => {
      const response = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: args.model,
          contents: args.contents,
          config: args.config
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Connection to singularity failed.');
      }

      return await response.json();
    }
  }
};

export async function chatWithAxio(message: string, history: any[] = []) {
  // This is a helper for general chat, used in AITutor
  const contents = [
    ...history.map(m => ({
      role: m.role === 'axio' ? 'model' : 'user',
      parts: [{ text: m.text }]
    })),
    { role: 'user', parts: [{ text: message }] }
  ];

  return ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents,
    config: {
      systemInstruction: AXIO_SYSTEM_PROMPT
    }
  });
}
