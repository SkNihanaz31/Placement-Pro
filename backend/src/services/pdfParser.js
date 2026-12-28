
import { PDFParse } from "pdf-parse";

export async function extractPDFText(buffer) {
  let parser;

  try {
    if (!buffer || !Buffer.isBuffer(buffer) || buffer.length === 0) {
      throw new Error("Invalid or empty PDF file.");
    }

    // Create PDF parser
    parser = new PDFParse({ data: buffer });

    // Extract text from PDF
    const result = await parser.getText();

    if (!result.text || !result.text.trim()) {
      throw new Error("No readable text found in PDF.");
    }

    return result.text;

  } catch (error) {
    console.error("PDF extraction error:", error);

    throw new Error(
      error instanceof Error
        ? error.message
        : "Unable to extract text from PDF."
    );

  } finally {
    if (parser) {
      await parser.destroy();
    }
  }
}
