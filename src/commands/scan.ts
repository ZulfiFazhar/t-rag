import * as fs from "fs";
import * as path from "path";

import * as p from "@clack/prompts";
import color from "picocolors";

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

  if (!fs.existsSync(docsPath)) {
    fs.mkdirSync(docsPath, { recursive: true });
    console.log(
      `${color.gray("│")}  ${color.yellow(`Folder 'documents' created. Please add PDF files to it.`)}`,
    );
    return;
  }

  const files = fs
    .readdirSync(docsPath)
    .filter((f) => f.toLowerCase().endsWith(".pdf"));

  if (files.length === 0) {
    console.log(
      `${color.gray("│")}  ${color.yellow(`No PDF files found in the 'documents' folder.`)}`,
    );
    return;
  }

  const options = files.map((f) => ({ value: f, label: f }));
  options.push({ value: "cancel", label: color.dim(" Cancel") });

  const selectedFile = await p.select({
    message: "Select a document to embed (RAG):",
    options: options,
  });

  if (p.isCancel(selectedFile) || selectedFile === "cancel") {
    console.log(`${color.gray("│")}  ${color.yellow("Scan cancelled.")}`);
    return;
  }

  if (!activeEmbeddingModel) {
    console.log(
      `${color.gray("│")}  ${color.red("Embedding model is not ready. Please check your API Key / Base URL.")}`,
    );
    return;
  }

  const targetPath = path.join(docsPath, selectedFile as string);
  const s = p.spinner();
  s.start(`Reading and splitting document ${selectedFile}...`);

  try {
    const rawDocs = await loadPDF(targetPath);
    const splitter = new RecursiveCharacterTextSplitter({
      chunkSize: 800,
      chunkOverlap: 100,
    });
    const docs = await splitter.splitDocuments(rawDocs);

    s.message(`Creating embedding vectors for ${docs.length} text chunks...`);
    const vectorStore = await MemoryVectorStore.fromDocuments(
      docs,
      activeEmbeddingModel,
    );

    // Save to global state
    setActiveDocument(vectorStore, selectedFile as string);

    s.stop(
      color.green(
        ` Document ${selectedFile} successfully embedded and ready to use!`,
      ),
    );
  } catch (err: any) {
    s.stop(color.red(` Failed to process document.`));
    console.log(`${color.gray("│")}  ${color.red(err.message)}`);
  }
}
