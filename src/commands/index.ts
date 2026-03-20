import color from "picocolors";
import * as p from "@clack/prompts";
import { configManager } from "../core/config";
import { appState } from "../core/state";
import { handleProviderCommand } from "./provider";
import { handleModelsCommand } from "./models";
import { handleEmbeddingsCommand } from "./embeddings";
import { handleBaseUrlCommand } from "./baseUrl";
import { handleApiKeyCommand } from "./apiKey";
import { handleInfoCommand, handleHelpCommand } from "./info";
import { handleScanCommand } from "./scan";
import { initializeClients, activeChatModel } from "../llm/engine";
import { renderHeader } from "../ui/header";

export async function processCommand(command: string) {
  const lowerCommand = command.toLowerCase().trim();
  const currentConfig = configManager.data.configs[appState.configIdx];
  const activeProvider = currentConfig.provider.toUpperCase();

  let needsReconnect = true;

  switch (lowerCommand) {
    case "/provider":
      await handleProviderCommand(activeProvider);
      break;
    case "/models":
      await handleModelsCommand(activeProvider, currentConfig);
      break;
    case "/embeddings":
      await handleEmbeddingsCommand(activeProvider, currentConfig);
      break;
    case "/baseurl":
      await handleBaseUrlCommand(activeProvider);
      break;
    case "/apikey":
      await handleApiKeyCommand(activeProvider);
      break;
    case "/scan":
      await handleScanCommand();
      needsReconnect = false;
      break;
    case "/info":
      handleInfoCommand(activeProvider);
      needsReconnect = false;
      break;
    case "/help":
      handleHelpCommand();
      needsReconnect = false;
      break;
    default:
      console.log(
        `${color.gray("│")}  ${color.red(" Perintah tidak dikenal. Ketik /help.")}`,
      );
      return;
  }

  if (!needsReconnect) return;

  // --- LOGIKA AUTO-RETRY ---
  const s = p.spinner();
  s.start(color.dim("Menyelaraskan konfigurasi..."));

  await initializeClients();

  const updatedProvider =
    configManager.data.configs[appState.configIdx].provider.toUpperCase();

  if (activeChatModel) {
    s.stop(color.green(` Sistem berhasil terhubung ke ${updatedProvider}`));

    // --- LOGIKA RESTART UI (RELOADING) ---
    const r = p.spinner();
    r.start(color.dim("Reloading antarmuka..."));

    await new Promise((resolve) => setTimeout(resolve, 2000));

    r.stop();

    // PANGGIL FUNGSI REUSABLE DI SINI
    renderHeader();
  } else {
    s.stop(
      color.yellow(
        ` Konfigurasi diperbarui, namun ${updatedProvider} belum terhubung.`,
      ),
    );
  }
}
