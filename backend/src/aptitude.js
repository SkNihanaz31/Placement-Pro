
import { GoogleGenAI } from "@google/genai";

export async function generateAptitudeQuestions(
  category,
  difficulty
) {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("Gemini API key is missing");
  }

  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
  });

  const prompt = `
    You are an expert campus placement aptitude trainer.

    Generate exactly 5 multiple-choice questions.

    Category: ${category}
    Difficulty: ${difficulty}

    Rules:
    1. Generate fresh and varied questions.
    2. Avoid repeating questions within this quiz.
    3. Every question must have exactly 4 options.
    4. Only one option must be correct.
    5. Give the correct answer exactly as written
       in the options.
    6. Give a short and simple explanation.
    7. Use plain text, not Markdown.
    8. Verify every answer before returning it.
    9. Do not include numbering inside the question.
  `;

  const response = await ai.models.generateContent({
    model: "gemini-3.5-flash-lite",

    contents: prompt,

    config: {
      temperature: 1,

      responseMimeType: "application/json",

      responseSchema: {
        type: "OBJECT",

        properties: {
          questions: {
            type: "ARRAY",

            items: {
              type: "OBJECT",

              properties: {
                question: {
                  type: "STRING"
                },

                options: {
                  type: "ARRAY",
                  items: {
                    type: "STRING"
                  }
                },

                answer: {
                  type: "STRING"
                },

                explanation: {
                  type: "STRING"
                }
              },

              required: [
                "question",
                "options",
                "answer",
                "explanation"
              ]
            }
          }
        },

        required: ["questions"]
      }
    }
  });

  if (!response.text) {
    throw new Error("Gemini returned empty questions");
  }

  const result = JSON.parse(response.text);

  if (
    !Array.isArray(result.questions) ||
    result.questions.length !== 5
  ) {
    throw new Error("Invalid questions generated");
  }

  for (const item of result.questions) {
    if (
      typeof item.question !== "string" ||
      !Array.isArray(item.options) ||
      item.options.length !== 4 ||
      !item.options.every(
        (option) => typeof option === "string"
      ) ||
      !item.options.includes(item.answer) ||
      typeof item.explanation !== "string"
    ) {
      throw new Error("Invalid question format");
    }
  }

  return result.questions;
}
