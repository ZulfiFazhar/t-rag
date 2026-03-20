import * as p from "@clack/prompts";
import color from "picocolors";
import * as fs from "fs";
import * as path from "path";
import { readFile } from "node:fs/promises";
// @ts-ignore
import { PDFParse } from "pdf-parse";
import { Document } from "@langchain/core/documents";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { MemoryVectorStore } from "@langchain/classic/vectorstores/memory";

import { activeEmbeddingModel, setActiveDocument } from "../llm/engine";

async function loadPDF(filePath: string): Promise<Document[]> {
  try {
    const dataBuffer = await readFile(filePath);
    
    // PERBAIKAN: Konversi Buffer bawaan Node.js menjadi tipe Uint8Array
    const uint8Array = new Uint8Array(dataBuffer);
    
    // Kembalikan ke format object { data: ... }
    const parser = new PDFParse({ data: uint8Array });
    const data = await parser.getText();
    
    return [
      new Document({
        pageContent: data.text,
        metadata: { source: filePath },
      }),
    ];
  } catch (e) {
    throw new Error(`Gagal membaca PDF: ${e}`);
  }
}

export async function handleScanCommand() {
  const docsPath = path.resolve(process.cwd(), "documents");

  // Buat folder jika belum ada
  if (!fs.existsSync(docsPath)) {
    fs.mkdirSync(docsPath, { recursive: true });
    console.log(
      `${color.gray("│")}  ${color.yellow(`Folder 'documents' dibuat. Silakan masukkan file PDF ke dalamnya.`)}`,
    );
    return;
  }

  // Cari semua file PDF
  const files = fs
    .readdirSync(docsPath)
    .filter((f) => f.toLowerCase().endsWith(".pdf"));

  if (files.length === 0) {
    console.log(
      `${color.gray("│")}  ${color.yellow(`Tidak ada file PDF ditemukan di folder 'documents'.`)}`,
    );
    return;
  }

  const options = files.map((f) => ({ value: f, label: f }));
  options.push({ value: "cancel", label: color.dim(" Batal") });

  const selectedFile = await p.select({
    message: "Pilih dokumen untuk di-embed (RAG):",
    options: options,
  });

  if (p.isCancel(selectedFile) || selectedFile === "cancel") {
    console.log(
      `${color.gray("│")}  ${color.yellow("Pemindaian dibatalkan.")}`,
    );
    return;
  }

  if (!activeEmbeddingModel) {
    console.log(
      `${color.gray("│")}  ${color.red("Embedding model belum siap. Periksa API Key / Base URL Anda.")}`,
    );
    return;
  }

  const targetPath = path.join(docsPath, selectedFile as string);
  const s = p.spinner();
  s.start(`Membaca dan memecah dokumen ${selectedFile}...`);

  try {
    const rawDocs = await loadPDF(targetPath);
    const splitter = new RecursiveCharacterTextSplitter({
      chunkSize: 800,
      chunkOverlap: 100,
    });
    const docs = await splitter.splitDocuments(rawDocs);

    s.message(`Membuat vektor embedding untuk ${docs.length} potongan teks...`);
    const vectorStore = await MemoryVectorStore.fromDocuments(
      docs,
      activeEmbeddingModel,
    );

    // Simpan ke state global
    setActiveDocument(vectorStore, selectedFile as string);

    s.stop(
      color.green(
        ` Dokumen ${selectedFile} berhasil di-embed dan siap digunakan!`,
      ),
    );
  } catch (err: any) {
    s.stop(color.red(` Gagal memproses dokumen.`));
    console.log(`${color.gray("│")}  ${color.red(err.message)}`);
  }
}
