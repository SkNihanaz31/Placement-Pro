
import { generateEmbedding } from "./embeddings.js";

export async function searchDocumentChunks(
  supabaseClient,
  userQuestion,
  matchCount = 5
) {
  try {
    if (
      typeof userQuestion !== "string" ||
      !userQuestion.trim()
    ) {
      throw new Error("Please enter a valid question");
    }

    // Step 1: Generate question embedding
    const queryEmbedding = await generateEmbedding(
      userQuestion
    );

    // Step 2: Retrieve matching PDF chunks
    const { data, error } = await supabaseClient.rpc(
      "match_document_chunks",
      {
        query_embedding: queryEmbedding,
        match_threshold: 0.5,
        match_count: matchCount
      }
    );

    if (error) {
      throw error;
    }

    // Step 3: Return retrieved chunks
    return data || [];

  } catch (error) {
    console.error("Document retrieval error:", error);
    throw error;
  }
}
