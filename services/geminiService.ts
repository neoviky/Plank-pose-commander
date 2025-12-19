import { GoogleGenAI, Modality } from "@google/genai";
import { GEMINI_MODEL_TEXT, GEMINI_MODEL_TTS, SYSTEM_INSTRUCTION_PUMP, SYSTEM_INSTRUCTION_REST } from "../constants";

let aiInstance: GoogleGenAI | null = null;

const getAI = () => {
  if (!aiInstance) {
    const apiKey = process.env.API_KEY || '';
    if (!apiKey) {
      console.warn("API Key not found in env");
    }
    aiInstance = new GoogleGenAI({ apiKey });
  }
  return aiInstance;
};

// Helper to get text pump up
export const generatePumpUpText = async (): Promise<string> => {
  try {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL_TEXT,
      contents: "Generate a short, intense military drill sergeant pump-up line for a plank exercise.",
      config: {
        systemInstruction: SYSTEM_INSTRUCTION_PUMP,
      }
    });
    return response.text || "Drop and give me your best! Go!";
  } catch (error) {
    console.error("Error generating text:", error);
    return "Mission ready. Engage core. Go!";
  }
};

export const generateRestText = async (): Promise<string> => {
  try {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL_TEXT,
      contents: "Generate a very short command to rest and breathe.",
      config: {
        systemInstruction: SYSTEM_INSTRUCTION_REST,
      }
    });
    return response.text || "Recover. Breathe deeply.";
  } catch (error) {
    console.error("Error generating text:", error);
    return "Recover.";
  }
};

// Helper to get audio from text
export const generateSpeech = async (text: string): Promise<string | null> => {
  try {
    const ai = getAI();
    // Use explicit instruction for TTS to ensure stable output and Modality.AUDIO
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL_TTS,
      contents: [{ parts: [{ text: `Say: ${text}` }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' }, // Female, stern
          },
        },
      },
    });
    
    const audioData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    return audioData || null;
  } catch (error) {
    console.error("Error generating speech:", error);
    return null;
  }
};