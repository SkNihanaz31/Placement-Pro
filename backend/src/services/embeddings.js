
import axios from "axios";

export async function generateEmbedding(text) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      throw new Error("Gemini API key is missing.");
    }

    if (!text || typeof text !== "string" || !text.trim()) {
      throw new Error("Text is required to generate an embedding.");
    }

    const response = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-001:embedContent?key=${apiKey}`,
      {
        model: "models/gemini-embedding-001",
        content: {
          parts: [{ text: text.trim() }]
        },
        outputDimensionality: 768
      },
      {
        headers: {
          "Content-Type": "application/json"
        }
      }
    );

    const embedding = response.data?.embedding?.values;

    if (!Array.isArray(embedding) || embedding.length !== 768) {
      throw new Error(
        `Invalid embedding dimension. Expected 768, received ${embedding?.length ?? 0}.`
      );
    }

    return embedding;

  } catch (error) {
    console.error(
      "Embedding generation error:",
      error.response?.data || error.message
    );

    throw error;
  }
}
