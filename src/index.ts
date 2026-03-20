import * as p from "@clack/prompts";
import color from "picocolors";
import { HumanMessage } from "@langchain/core/messages";

import { configManager } from "./core/config";
import { appState } from "./core/state";
import { getLiveInput } from "./ui/live-prompt";
import { streamLLMResponse } from "./ui/typewriter";
import { processCommand } from "./commands/index";
import { initializeClients, activeChatModel } from "./llm/engine";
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
      const stream = await activeChatModel.stream([
        new HumanMessage(userInput),
      ]);

      s.stop(color.dim(`Respon diterima`));
      await streamLLMResponse(stream);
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
  process.exit(1);
});
