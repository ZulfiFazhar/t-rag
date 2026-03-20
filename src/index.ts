import "./core/polyfill";

import * as p from "@clack/prompts";
import color from "picocolors";
import { SystemMessage, HumanMessage } from "@langchain/core/messages";

import { configManager } from "./core/config";
import { appState } from "./core/state";
import { getLiveInput } from "./ui/live-prompt";
import { streamLLMResponse } from "./ui/typewriter";
import { processCommand } from "./commands/index";
import {
  initializeClients,
  activeChatModel,
  activeVectorStore,
} from "./llm/engine";
import { renderHeader } from "./ui/header";

async function main() {
  // 1. Inisialisasi client
  await initializeClients();

  // 2. Render Header UI
  renderHeader();

  let continueChat = true;

  while (continueChat) {
    const userInput = await getLiveInput();

    if (userInput.toLowerCase() === "keluar") {
      continueChat = false;
      continue;
    }

    if (userInput.startsWith("/")) {
      console.log(`${color.green("◇")}  ${color.green("T-RAG System:")}`);
      await processCommand(userInput);
      continue;
    }

    if (!activeChatModel) {
      const currentProvider =
        configManager.data.configs[appState.configIdx].provider.toUpperCase();
      console.log(
        `${color.gray("│")}  ${color.red(` Client tidak terhubung ke ${currentProvider}.`)}`,
      );
      console.log(
        `${color.gray("│")}  ${color.dim("Gunakan /apikey atau cek konfigurasi Base URL Anda.")}`,
      );
      continue;
    }

    const s = p.spinner();
    s.start(`Sedang berpikir...`);

    try {
      let promptMessages: any[] = [];
      let contextText = "";

      // LOGIKA RAG (RETRIEVAL)
      if (activeVectorStore) {
        s.message("Mencari referensi dokumen yang relevan...");
        // Cari 3 potongan teks paling relevan
        const results = await activeVectorStore.similaritySearch(userInput, 3);

        if (results.length > 0) {
          contextText = results
            .map((r, i) => `[Referens ${i + 1}]:\n${r.pageContent}`)
            .join("\n\n");

          const ragSystemPrompt = `Gunakan konteks dokumen berikut untuk menjawab pertanyaan pengguna secara akurat. Jika jawaban tidak ada di dalam konteks, katakan bahwa Anda tidak mengetahuinya berdasarkan dokumen, lalu jawab dengan pengetahuan umum Anda.\n\nKONTEKS DOKUMEN:\n${contextText}`;

          promptMessages.push(new SystemMessage(ragSystemPrompt));
        }
      }

      // Masukkan pertanyaan pengguna
      promptMessages.push(new HumanMessage(userInput));

      s.message("Menghasilkan jawaban...");
      const stream = await activeChatModel.stream(promptMessages);

      s.stop(color.dim(`Respon diterima`));

      // Render jawaban utama
      await streamLLMResponse(stream);

      // BONUS: Tampilkan sumber jika RAG aktif
      if (contextText !== "") {
        console.log(
          `\n${color.gray("│")}  ${color.dim("💡 Bersumber dari dokumen yang di-scan.")}`,
        );
      }
    } catch (error: any) {
      s.stop(color.red("Request Gagal"));
      console.log(
        `${color.gray("│")}  ${color.red(` Error: ${error.message}`)}`,
      );
    }
  }

  p.outro(color.green("Koneksi ditutup. Sampai jumpa!"));
}

main().catch((err) => {
  console.error(color.red("System Failure:"), err);
  // process.exit(1);
});
