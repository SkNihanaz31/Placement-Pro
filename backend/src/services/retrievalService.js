
import { generateEmbedding } from "./embeddings.js";

export async function searchDocumentChunks(
  supabaseClient,
  userQuestion,
  matchCount = 5
) {
  try {
    // Step 1: Generate embedding for the question
    const queryEmbedding = await generateEmbedding(userQuestion);

    // Step 2: Search similar PDF chunks in Supabase
    const { data, error } = await supabaseClient.rpc(
      "match_document_chunks",
      {
        query_embedding: queryEmbedding,
        match_count: matchCount,
      }
    );

    if (error) {
      throw error;
    }

    // Step 3: Return relevant chunks
    return data || [];

  } catch (error) {
    console.error("Document retrieval error:", error);
    throw error;
  }
}
