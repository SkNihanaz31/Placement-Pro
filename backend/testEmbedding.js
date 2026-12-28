
import dotenv from "dotenv";
import { generateEmbedding } from "./src/services/embeddings.js";

dotenv.config();

async function testEmbedding() {
  try {
    const embedding = await generateEmbedding(
      "Artificial Intelligence helps students prepare for placements."
    );

    console.log("\nEMBEDDING TEST SUCCESS!");
    console.log("Embedding dimensions:", embedding.length);
    console.log("First 5 values:", embedding.slice(0, 5));
  } catch (error) {
    console.error("\nEMBEDDING TEST FAILED!");
    console.error(error.message);
  }
}

testEmbedding();
