import color from "picocolors";
import { BaseChatModel } from "@langchain/core/language_models/chat_models";
import { ChatOpenAI, OpenAIEmbeddings } from "@langchain/openai";
import { ChatGoogle } from "@langchain/google";
import { ChatAnthropic } from "@langchain/anthropic";

import { configManager } from "../core/config";
import { appState } from "../core/state";

export let activeChatModel: BaseChatModel | null = null;

export async function initializeClients() {
  const currentConfig = configManager.data.configs[appState.configIdx];
  const provider = currentConfig.provider;
  const model = appState.getActiveChatModels()[appState.chatModelIdx] || "";
  const apiKey = currentConfig.apiKey || "";
  const baseUrl = appState.getActiveBaseUrl();

  const isLocal =
    baseUrl && (baseUrl.includes("localhost") || baseUrl.includes("127.0.0.1"));

  if (!apiKey && !isLocal) {
    activeChatModel = null;
    return; // Biarkan null, error akan ditangani saat Chat jika user belum set API Key
  }

  const lowerProvider = provider.toLowerCase().trim();

  try {
    switch (lowerProvider) {
      case "openai":
        activeChatModel = new ChatOpenAI({
          modelName: model,
          apiKey: apiKey,
          configuration: baseUrl ? { baseURL: baseUrl } : undefined,
        });
        break;

      case "google":
        activeChatModel = new ChatGoogle({
          model: model,
          apiKey: apiKey,
          ...(baseUrl && { baseUrl: baseUrl }),
        });
        break;

      case "anthropic":
        activeChatModel = new ChatAnthropic({
          modelName: model,
          apiKey: apiKey,
          clientOptions: baseUrl ? { baseURL: baseUrl } : undefined,
        });
        break;

      default:
        activeChatModel = new ChatOpenAI({
          model: model,
          apiKey: apiKey || "not-needed",
          configuration: baseUrl ? { baseURL: baseUrl } : undefined,
        });
    }
  } catch (err) {
    activeChatModel = null;
    console.log(
      `${color.gray("│")}  ${color.red(" Gagal menginisialisasi LLM Client.")}`,
    );
  }
}

export function createEmbeddingClient(
  provider: string,
  model: string,
  apiKey: string,
  baseUrl?: string,
) {
  const lowerProvider = provider.toLowerCase();

  switch (lowerProvider) {
    case "openai":
      return new OpenAIEmbeddings({ modelName: model, apiKey });
    default:
      // Fallback ke OpenAI kompatibel (untuk Ollama/Local)
      return new OpenAIEmbeddings({
        modelName: model,
        apiKey: "not-needed",
        configuration: baseUrl ? { baseURL: baseUrl } : undefined,
      });
  }
}
