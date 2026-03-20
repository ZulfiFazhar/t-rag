import color from "picocolors";
import * as fs from "fs";
import * as path from "path";

import { BaseChatModel } from "@langchain/core/language_models/chat_models";
import { Embeddings } from "@langchain/core/embeddings";
import { ChatOpenAI, OpenAIEmbeddings } from "@langchain/openai";
import { ChatGoogle } from "@langchain/google";
import { ChatAnthropic } from "@langchain/anthropic";
import { MemoryVectorStore } from "@langchain/classic/vectorstores/memory";

import { configManager } from "../core/config";
import { appState } from "../core/state";

const VECTOR_CACHE_PATH = path.resolve(
  process.cwd(),
  "documents",
  ".vector_cache.json",
);

export let activeChatModel: BaseChatModel | null = null;
export let activeEmbeddingModel: Embeddings | null = null;

export let activeVectorStore: MemoryVectorStore | null = null;
export let activeDocumentName: string | null = null;

export function setActiveDocument(
  store: MemoryVectorStore | null,
  name: string | null,
) {
  activeVectorStore = store;
  activeDocumentName = name;

  configManager.data.lastActive.documentName = name;
  configManager.save();

  if (store && name) {
    try {
      const dataToSave = JSON.stringify(store.memoryVectors);
      fs.writeFileSync(VECTOR_CACHE_PATH, dataToSave, "utf-8");
    } catch (e) {
      console.log(
        `${color.gray("│")}  ${color.yellow(" Failed to save vector cache to disk.")}`,
      );
    }
  } else {
    // Jika dikosongkan, hapus file cache-nya
    if (fs.existsSync(VECTOR_CACHE_PATH)) {
      fs.unlinkSync(VECTOR_CACHE_PATH);
    }
  }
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

    activeEmbeddingModel = createEmbeddingClient(
      provider,
      embedModel,
      apiKey,
      baseUrl,
    );

    const savedDocName = configManager.data.lastActive.documentName;

    if (savedDocName && fs.existsSync(VECTOR_CACHE_PATH)) {
      try {
        const rawVectors = fs.readFileSync(VECTOR_CACHE_PATH, "utf-8");
        const parsedVectors = JSON.parse(rawVectors);

        const store = new MemoryVectorStore(activeEmbeddingModel);
        store.memoryVectors = parsedVectors;

        activeVectorStore = store;
        activeDocumentName = savedDocName;
      } catch (err) {
        activeVectorStore = null;
        activeDocumentName = null;
      }
    } else {
      activeVectorStore = null;
      activeDocumentName = null;
    }
  } catch (err) {
    activeChatModel = null;
    activeEmbeddingModel = null;
    console.log(
      `${color.gray("│")}  ${color.red(" Failed to initialize LLM/Embedding Client.")}`,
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
      return new OpenAIEmbeddings({
        modelName: model,
        apiKey: apiKey,
        configuration: baseUrl ? { baseURL: baseUrl } : undefined,
      });
    default:
      return new OpenAIEmbeddings({
        modelName: model,
        apiKey: apiKey || "not-needed",
        configuration: baseUrl ? { baseURL: baseUrl } : undefined,
      });
  }
}
