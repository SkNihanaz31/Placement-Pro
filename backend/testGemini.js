
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

async function testGemini() {
  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      throw new Error("Gemini API key is missing");
    }

    const ai = new GoogleGenAI({ apiKey });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: "Explain what is RAG in simple English in 3 lines."
    });

    console.log("\nGEMINI API SUCCESS!");
    console.log(response.text);

  } catch (error) {
    console.error("\nGEMINI API TEST FAILED!");
    console.error(error.message);
  }
}

testGemini();
