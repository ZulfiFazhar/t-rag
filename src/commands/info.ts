import color from "picocolors";
import { configManager } from "../core/config";
import { appState } from "../core/state";

export function handleInfoCommand(activeProvider: string) {
  const allActiveModels = appState.getActiveChatModels();
  const currentChatModel = allActiveModels[appState.chatModelIdx];
  const currentEmbed = appState.getActiveEmbedModels()[appState.embedModelIdx];
  const currentBaseUrl = appState.getActiveBaseUrl();
  const currentKey = configManager.data.configs[appState.configIdx].apiKey;

  const apiKeyStatus = currentKey
    ? color.green(" Terisi")
    : color.yellow(" Kosong (Not Set)");

  const infoText = [
    color.green(" Informasi Sistem Saat Ini:"),
    `Provider     : ${color.green(activeProvider)}`,
    `Chat Model   : ${color.green(currentChatModel)}`,
    `Embed Model  : ${color.green(currentEmbed)}`,
    `Base URL     : ${color.green(currentBaseUrl)}`,
    `API Key      : ${apiKeyStatus}`,
  ].join("\n");

  console.log(
    infoText
      .split("\n")
      .map((line) => `${color.gray("│")}  ${line}`)
      .join("\n"),
  );
}

export function handleHelpCommand() {
  const helpText = [
    "Daftar Perintah Sistem:",
    "/info       - Melihat status konfigurasi saat ini",
    "/provider   - Mengganti, menambah, edit, hapus Provider LLM",
    "/models     - Mengganti, menambah, edit, hapus Model kustom",
    "/embeddings - Mengganti, menambah, edit, hapus Model Embedding",
    "/baseurl    - Mengecek dan mengubah target API endpoint",
    "/scan       - Mengunggah file PDF dan memprosesnya",
    "/apikey     - Menyetel atau menghapus API Key",
    "/help       - Menampilkan bantuan ini",
  ].join("\n");
  console.log(
    helpText
      .split("\n")
      .map((line) => `${color.gray("│")}  ${line}`)
      .join("\n"),
  );
}
