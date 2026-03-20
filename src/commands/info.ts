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
    ? color.green(" Set")
    : color.yellow(" Empty (Not Set)");

  const infoText = [
    color.green("Current System Information:"),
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
    "System Commands:",
    "/info       - View current configuration status",
    "/provider   - Switch, add, edit, or delete an LLM Provider",
    "/models     - Switch, add, edit, or delete a custom Chat Model",
    "/embeddings - Switch, add, edit, or delete an Embedding Model",
    "/baseurl    - Check and change the API endpoint target",
    "/scan       - Upload a PDF file and process it for RAG",
    "/apikey     - Set or clear the API Key",
    "/help       - Show this help message",
    "/exit       - Exit the chat session",
  ].join("\n");
  console.log(
    helpText
      .split("\n")
      .map((line) => `${color.gray("│")}  ${line}`)
      .join("\n"),
  );
}
