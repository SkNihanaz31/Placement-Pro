
import { GoogleGenAI } from "@google/genai";

export async function askGemini(question) {
  try {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error("GEMINI_API_KEY is missing in backend .env");
    }

    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY
    });

    const prompt = `
You are Placement Pro AI Buddy, a friendly placement preparation assistant.

Answer the student's question using these rules:

1. Give only ONE best and most relevant answer.
2. Use very simple and easy English.
3. Keep the answer short and clear.
4. Explain in a beginner-friendly way.
5. Avoid unnecessary details and repeated points.
6. Do not give multiple alternative answers.
7. Use bullet points only when they are really needed.
8. Stay focused on the student's exact question.
9. If an example is useful, give only one simple example.

Student's Question: ${question}
`;

    const response = await ai.models.generateContent({
     model: "gemini-3.5-flash-lite",
      contents: prompt
    });

    if (!response.text) {
      throw new Error("Gemini returned an empty response.");
    }

    return response.text;

  } catch (error) {
    console.error("Gemini detailed error:", error);
    throw error;
  }
}
