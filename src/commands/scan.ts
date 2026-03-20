import * as p from "@clack/prompts";
import color from "picocolors";
import * as fs from "fs";
import * as path from "path";
import { readFile } from "node:fs/promises";
// @ts-ignore
import PDFParser from "pdf2json";
import { Document } from "@langchain/core/documents";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { MemoryVectorStore } from "@langchain/classic/vectorstores/memory";

import { activeEmbeddingModel, setActiveDocument } from "../llm/engine";

async function loadPDF(filePath: string): Promise<Document[]> {
  return new Promise((resolve, reject) => {
    const pdfParser = new PDFParser(null, true);

    pdfParser.on("pdfParser_dataError", (errData: any) => {
      reject(new Error(errData.parserError));
    });

    pdfParser.on("pdfParser_dataReady", () => {
      const text = pdfParser.getRawTextContent();
      resolve([
        new Document({
          pageContent: text,
          metadata: { source: filePath },
        }),
      ]);
    });

    pdfParser.loadPDF(filePath);
  });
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
