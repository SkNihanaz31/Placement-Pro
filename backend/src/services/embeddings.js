
import axios from "axios";

export async function generateEmbedding(text) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      throw new Error("Gemini API key is missing");
    }

    const response = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-001:embedContent?key=${apiKey}`,
      {
        model: "models/gemini-embedding-001",
        content: {
          parts: [{ text }]
        },
        outputDimensionality: 768
      },
      {
        headers: {
          "Content-Type": "application/json"
        }
      }
    );

    return response.data.embedding.values;
  } catch (error) {
    console.error(
      "Embedding generation error:",
      error.response?.data || error.message
    );

    throw error;
  }
}
