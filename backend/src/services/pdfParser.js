
import { PDFParse } from "pdf-parse";

export async function extractPDFText(buffer) {
  let parser;

  try {
    parser = new PDFParse({ data: buffer });

    const result = await parser.getText();

    if (!result.text || !result.text.trim()) {
      throw new Error("No readable text found in PDF");
    }

    return result.text;
  } catch (error) {
    console.error("PDF extraction error:", error);
    throw new Error("Unable to extract text from PDF");
  } finally {
    if (parser) {
      await parser.destroy();
    }
  }
}
