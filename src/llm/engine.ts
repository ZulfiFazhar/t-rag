import color from "picocolors";
import { BaseChatModel } from "@langchain/core/language_models/chat_models";
import { Embeddings } from "@langchain/core/embeddings";
import { ChatOpenAI, OpenAIEmbeddings } from "@langchain/openai";
import { ChatGoogle } from "@langchain/google";
import { ChatAnthropic } from "@langchain/anthropic";
import { MemoryVectorStore } from "@langchain/classic/vectorstores/memory";

import { configManager } from "../core/config";
import { appState } from "../core/state";

export let activeChatModel: BaseChatModel | null = null;
export let activeEmbeddingModel: Embeddings | null = null;

// State untuk menyimpan dokumen yang sedang aktif
export let activeVectorStore: MemoryVectorStore | null = null;
export let activeDocumentName: string | null = null;

// Fungsi helper untuk mengatur Vector Store dari perintah /scan
export function setActiveDocument(
  store: MemoryVectorStore | null,
  name: string | null,
) {
  activeVectorStore = store;
  activeDocumentName = name;
}

export async function initializeClients() {
  const currentConfig = configManager.data.configs[appState.configIdx];
  const provider = currentConfig.provider;
  const chatModel = appState.getActiveChatModels()[appState.chatModelIdx] || "";
  const embedModel =
    appState.getActiveEmbedModels()[appState.embedModelIdx] || "";
  const apiKey = currentConfig.apiKey || "";
  const baseUrl = appState.getActiveBaseUrl();

  const isLocal =
    baseUrl && (baseUrl.includes("localhost") || baseUrl.includes("127.0.0.1"));

  if (!apiKey && !isLocal) {
    activeChatModel = null;
    activeEmbeddingModel = null;
    return;
  }

  const lowerProvider = provider.toLowerCase().trim();

  // Inisialisasi Chat Model (Kode Anda yang sudah ada)
  try {
    switch (lowerProvider) {
      case "openai":
        activeChatModel = new ChatOpenAI({
          modelName: chatModel,
          apiKey: apiKey,
          configuration: baseUrl ? { baseURL: baseUrl } : undefined,
        });
        break;
      case "google":
        activeChatModel = new ChatGoogle({
          model: chatModel,
          apiKey: apiKey,
          ...(baseUrl && { baseUrl: baseUrl }),
        });
        break;
      case "anthropic":
        activeChatModel = new ChatAnthropic({
          modelName: chatModel,
          apiKey: apiKey,
          clientOptions: baseUrl ? { baseURL: baseUrl } : undefined,
        });
        break;
      default:
        activeChatModel = new ChatOpenAI({
          model: chatModel,
          apiKey: apiKey || "not-needed",
          configuration: baseUrl ? { baseURL: baseUrl } : undefined,
        });
    }

    // Inisialisasi Embedding Model
    activeEmbeddingModel = createEmbeddingClient(
      provider,
      embedModel,
      apiKey,
      baseUrl,
    );
  } catch (err) {
    activeChatModel = null;
    activeEmbeddingModel = null;
    console.log(
      `${color.gray("│")}  ${color.red(" Gagal menginisialisasi LLM/Embedding Client.")}`,
    );
  }
}

// PASTIKAN ADA PARAMETER baseUrl DI SINI
export function createEmbeddingClient(
  provider: string,
  model: string,
  apiKey: string,
  baseUrl?: string, // <--- WAJIB ADA
) {
  const lowerProvider = provider.toLowerCase();

  switch (lowerProvider) {
    case "openai":
      return new OpenAIEmbeddings({
        modelName: model,
        apiKey: apiKey,
        configuration: baseUrl ? { baseURL: baseUrl } : undefined, // <--- WAJIB ADA
      });
    default:
      // Fallback ke OpenAI kompatibel (untuk Ollama/LM Studio)
      return new OpenAIEmbeddings({
        modelName: model,
        apiKey: apiKey || "not-needed",
        configuration: baseUrl ? { baseURL: baseUrl } : undefined, // <--- WAJIB ADA
      });
  }
}
