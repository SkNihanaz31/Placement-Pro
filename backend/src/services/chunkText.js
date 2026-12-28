
export function chunkText(text, chunkSize = 1000, overlap = 200) {
  if (!text || typeof text !== "string") {
    return [];
  }

  if (chunkSize <= 0 || overlap < 0 || overlap >= chunkSize) {
    throw new Error("Invalid chunk size or overlap.");
  }

  // Clean unnecessary spaces and line breaks
  const cleanText = text.replace(/\s+/g, " ").trim();

  if (!cleanText) {
    return [];
  }

  const chunks = [];
  let start = 0;

  // Divide text into smaller overlapping chunks
  while (start < cleanText.length) {
    const end = Math.min(start + chunkSize, cleanText.length);

    const chunk = cleanText.slice(start, end).trim();

    if (chunk) {
      chunks.push(chunk);
    }

    if (end === cleanText.length) {
      break;
    }

    start += chunkSize - overlap;
  }

  return chunks;
}
