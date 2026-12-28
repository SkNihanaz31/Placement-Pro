
import { chunkText } from "./chunkText.js";
import { generateEmbedding } from "./embeddings.js";

export async function saveDocumentChunks(
  supabaseClient,
  userId,
  fileName,
  pdfText
) {
  try {
    // Step 1: Divide PDF text into smaller chunks
    const chunks = chunkText(pdfText);

    if (!chunks || chunks.length === 0) {
      throw new Error("No readable text found in PDF.");
    }

    // Step 2: Prepare database records
    const records = [];

    // Step 3: Generate embedding for each chunk
    for (const chunk of chunks) {
      const embedding = await generateEmbedding(chunk);

      if (!embedding || !Array.isArray(embedding)) {
        throw new Error("Failed to generate embedding for PDF text.");
      }

      records.push({
        user_id: userId,
        file_name: fileName,
        chunk_text: chunk,
        embedding: embedding,
      });
    }

    // Step 4: Save chunks and embeddings in Supabase
    const { data, error } = await supabaseClient
      .from("document_chunks")
      .insert(records)
      .select("id");

    if (error) {
      throw error;
    }

    // Step 5: Return upload information
    return {
      success: true,
      totalChunks: data?.length || 0,
      fileName: fileName,
    };

  } catch (error) {
    console.error("Document processing error:", error);
    throw error;
  }
}
