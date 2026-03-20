import { configManager } from "./config";

class GlobalState {
  private static instance: GlobalState;

  public configIdx: number = configManager.data.lastActive.configIdx || 0;
  public chatModelIdx: number = configManager.data.lastActive.chatModelIdx || 0;
  public embedModelIdx: number =
    configManager.data.lastActive.embedModelIdx || 0;
  public customBaseUrls: Record<number, string> = {};

  private constructor() {}

  public static getInstance(): GlobalState {
    if (!GlobalState.instance) {
      GlobalState.instance = new GlobalState();
    }
    return GlobalState.instance;
  }

  public getActiveBaseUrl(): string {
    const custom = this.customBaseUrls[this.configIdx];
    const def = configManager.data.configs[this.configIdx].baseurl;
    return custom !== undefined ? custom : def;
  }

  public getActiveChatModels(): string[] {
    const conf = configManager.data.configs[this.configIdx];
    return [...(conf.chatModels || []), ...(conf.customChatModels || [])];
  }

  public getActiveEmbedModels(): string[] {
    const conf = configManager.data.configs[this.configIdx];
    return [
      ...(conf.embeddingModels || []),
      ...(conf.customEmbeddingModels || []),
    ];
  }
}

export const appState = GlobalState.getInstance();
