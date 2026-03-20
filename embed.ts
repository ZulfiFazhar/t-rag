import { OpenAIEmbeddings, ChatOpenAI } from "@langchain/openai";
import { MemoryVectorStore } from "@langchain/classic/vectorstores/memory";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { Document } from "@langchain/core/documents";
import { readFile } from "node:fs/promises";
import { PDFParse } from "pdf-parse";
import { RetrievalQAChain } from "@langchain/classic/chains";

// 1. Konfigurasi Embeddings (Gunakan model embedding Anda)
const embeddings = new OpenAIEmbeddings({
  modelName: "text-embedding-qwen3-embedding-0.6b",
  configuration: {
    baseURL: "http://localhost:1234/v1",
    apiKey: "lm-studio",
  },
});

// 2. Konfigurasi LLM Chat (Gunakan model chat baru Anda)
const model = new ChatOpenAI({
  modelName: "qwen3.5-0.8b-claude-4.6-opus-reasoning-distilled",
  temperature: 0.7, // Biar lebih kreatif tapi tetap akurat
  configuration: {
    baseURL: "http://localhost:1234/v1",
    apiKey: "lm-studio",
  },
});

// --- BAGIAN LOADING PDF (Sama seperti sebelumnya) ---
async function loadPDF(path: string): Promise<Document[]> {
  try {
    const dataBuffer = await readFile(path);
    const parser = new PDFParse({ data: dataBuffer });
    const data = await parser.getText();
    await parser.destroy();
    return [
      new Document({ pageContent: data.text, metadata: { source: path } }),
    ];
  } catch (e) {
    return [];
  }
}

const rawDocs = await loadPDF("./documents/aaa_ollama3.pdf");
const splitter = new RecursiveCharacterTextSplitter({
  chunkSize: 800,
  chunkOverlap: 100,
});
const docs = await splitter.splitDocuments(rawDocs);

console.log("🛠️  Sedang melakukan embedding...");
const vectorStore = await MemoryVectorStore.fromDocuments(docs, embeddings);
console.log("✅ Embedding selesai.");

// --- BAGIAN CHAT / RAG ---

// 3. Buat Retrieval Chain
// Chain ini akan otomatis:
// a. Cari chunk yang relevan di vectorStore
// b. Mengirimkan context tersebut ke model chat Anda
const chain = RetrievalQAChain.fromLLM(model, vectorStore.asRetriever());

// 4. Tanya sesuatu!
const userQuestion =
  "Apa poin utama dari penelitian tentang On-Premises RAG di dokumen ini?";

console.log(`\n🤔 Pertanyaan: ${userQuestion}`);
console.log("🤖 Berpikir...");

const response = await chain.call({
  query: userQuestion,
});

console.log("\n--- Jawaban AI ---");
console.log(response.text);

// Bonus: Jika ingin melihat sumber dokumen yang dipakai
/*
const searchResults = await vectorStore.similaritySearch(userQuestion, 2);
console.log("\n--- Sumber Potongan Teks ---");
searchResults.forEach((d, i) => console.log(`[${i+1}] ${d.pageContent.substring(0, 100)}...`));
*/
