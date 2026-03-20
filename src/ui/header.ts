import color from "picocolors";
import { configManager } from "../core/config";
import { appState } from "../core/state";
import { ASCII_TITLE } from "./theme";
import { activeChatModel, activeDocumentName } from "../llm/engine";

export function renderHeader() {
  console.clear();
  console.log(color.green(ASCII_TITLE));

  const currentConfig = configManager.data.configs[appState.configIdx];
  const currentProvider = currentConfig.provider.toUpperCase();

  // --- RENDER HEADER BOX ---
  console.log(
    `${color.gray("┌")}${color.bgGreen(color.black(" Terminal RAG SYSTEM v1.0 "))}`,
  );
  console.log(`${color.gray("│")}`);

  // --- LOGIKA KONDISIONAL ---
  if (activeChatModel) {
    const currentChatModel =
      appState.getActiveChatModels()[appState.chatModelIdx] || "None";
    const currentEmbedModel =
      appState.getActiveEmbedModels()[appState.embedModelIdx] || "None";

    console.log(
      `${color.gray("│")}  ${color.dim("󰚩  Provider         : ")}${color.green(currentProvider)}`,
    );
    console.log(
      `${color.gray("│")}  ${color.dim("󰧑  Chat Model       : ")}${color.green(currentChatModel)}`,
    );
    console.log(
      `${color.gray("│")}  ${color.dim("󱡶  Embedding Model  : ")}${color.green(currentEmbedModel)}`,
    );

    const docStatus = activeDocumentName
      ? color.cyan(activeDocumentName)
      : color.dim("Kosong (Tidak ada RAG)");
    console.log(
      `${color.gray("│")}  ${color.dim("  Dokumen Aktif    : ")}${docStatus}`,
    );
  } else {
    console.log(
      `${color.gray("│")}  ${color.red(` Gagal terhubung ke ${currentProvider}`)}`,
    );
    console.log(
      `${color.gray("│")}  ${color.dim("Silakan cek API Key Anda via '/apikey' atau ganti provider via '/provider'.")}`,
    );
  }

  console.log(`${color.gray("│")}`);
  console.log(
    `${color.gray("│")}  ${color.dim("Ketik '/help' untuk melihat perintah sistem.")}`,
  );
}
