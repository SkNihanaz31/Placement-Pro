
import { chunkText } from "./chunkText.js";
import { generateEmbedding } from "./embeddings.js";

export async function saveDocumentChunks(
  supabaseClient,
  userId,
  fileName,
  pdfText
) {
  try {
    const chunks = chunkText(pdfText);

    if (chunks.length === 0) {
      throw new Error("No readable text found in PDF");
    }

    const records = [];

    for (const chunk of chunks) {
      const embedding = await generateEmbedding(chunk);

      records.push({
        user_id: userId,
        file_name: fileName,
        chunk_text: chunk,
        embedding
      });
    }

    const { data, error } = await supabaseClient
      .from("document_chunks")
      .insert(records)
      .select("id");

    if (error) {
      throw error;
    }

    return {
      success: true,
      totalChunks: data.length
    };
  } catch (error) {
    console.error("Document processing error:", error);
    throw error;
  }
}
