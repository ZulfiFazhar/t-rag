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

  console.log(
    `${color.gray("┌")}${color.bgGreen(color.black(" Terminal RAG SYSTEM v1.0 "))}`,
  );
  console.log(`${color.gray("│")}`);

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
      : color.dim("Empty (No RAG)");
    console.log(
      `${color.gray("│")}  ${color.dim("󱪙  Active Document  : ")}${docStatus}`,
    );
  } else {
    console.log(
      `${color.gray("│")}  ${color.red(` Failed to connect to ${currentProvider}`)}`,
    );
    console.log(
      `${color.gray("│")}  ${color.dim("Please check your API Key via '/apikey' or change provider via '/provider'.")}`,
    );
  }

  console.log(`${color.gray("│")}`);
  console.log(
    `${color.gray("│")}  ${color.dim("Type '/help' to see available system commands.")}`,
  );

  console.log(
    `${color.gray("│")}  ${color.dim("Save PDF files in the 'documents' folder and type '/scan' for AI RAG.")}`,
  );
}
