import "./core/polyfill";
import * as fs from "fs";
import * as path from "path";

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
  const docsPath = path.resolve(process.cwd(), "documents");
  if (!fs.existsSync(docsPath)) {
    fs.mkdirSync(docsPath, { recursive: true });
  }

  await initializeClients();

  renderHeader();

  let continueChat = true;

  while (continueChat) {
    const userInput = await getLiveInput();

    if (userInput.toLowerCase() === "/exit") {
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
        `${color.gray("│")}  ${color.red(` Client not connected to ${currentProvider}.`)}`,
      );
      console.log(
        `${color.gray("│")}  ${color.dim("Use /apikey or check your Base URL configuration.")}`,
      );
      continue;
    }

    const s = p.spinner();
    s.start(`Thinking...`);

    try {
      let promptMessages: any[] = [];
      let contextText = "";

      if (activeVectorStore) {
        s.message("Searching for relevant document references...");
        const results = await activeVectorStore.similaritySearch(userInput, 3);

        if (results.length > 0) {
          contextText = results
            .map((r, i) => `[Reference ${i + 1}]:\n${r.pageContent}`)
            .join("\n\n");

          const ragSystemPrompt = `Use the following document context to accurately answer the user's question. If the answer is not found in the context, state that you do not know based on the document, then answer using your general knowledge.\n\nDOCUMENT CONTEXT:\n${contextText}`;

          promptMessages.push(new SystemMessage(ragSystemPrompt));
        }
      }

      promptMessages.push(new HumanMessage(userInput));

      s.message("Generating response...");
      const stream = await activeChatModel.stream(promptMessages);

      s.stop(color.dim(`Response received`));

      await streamLLMResponse(stream);

      if (contextText !== "") {
        console.log(
          `\n${color.gray("│")}  ${color.dim("💡 Sourced from the scanned document.")}`,
        );
      }
    } catch (error: any) {
      s.stop(color.red("Request Failed"));
      console.log(
        `${color.gray("│")}  ${color.red(` Error: ${error.message}`)}`,
      );
    }
  }

  p.outro(color.green("Connection closed. Goodbye!"));
  process.exit();
}

main().catch((err) => {
  console.error(color.red("System Failure:"), err);
  process.exit(1);
});
