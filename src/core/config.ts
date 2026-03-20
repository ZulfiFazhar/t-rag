import * as fs from "fs";
import * as path from "path";
import color from "picocolors";

const configPath = path.resolve(process.cwd(), "config.json");

const DEFAULT_CONFIG = {
  lastActive: {
    configIdx: 0,
    modelIdx: 0,
  },
  configs: [
    {
      provider: "openai",
      baseurl: "https://api.openai.com/v1",
      apiKey: "",
      chatModels: ["gpt-4", "gpt-3.5-turbo"],
      customChatModels: [],
      embeddingModels: ["text-embedding-3-small", "text-embedding-3-large"],
      customEmbeddingModels: [],
      isCustom: false,
    },
    {
      provider: "google",
      baseurl: "https://generativelanguage.googleapis.com/v1beta",
      apiKey: "",
      chatModels: ["gemini-pro", "gemini-1.5-flash"],
      customChatModels: [],
      embeddingModels: [],
      customEmbeddingModels: [],
      isCustom: false,
    },
    {
      provider: "anthropic",
      baseurl: "https://api.anthropic.com/v1",
      apiKey: "",
      chatModels: ["claude-3-opus", "claude-3-sonnet"],
      customChatModels: [],
      embeddingModels: [],
      customEmbeddingModels: [],
      isCustom: false,
    },
    {
      provider: "mistral",
      baseurl: "https://api.mistral.ai/v1",
      apiKey: "",
      chatModels: ["mistral-large", "mistral-small"],
      customChatModels: [],
      embeddingModels: [],
      customEmbeddingModels: [],
      isCustom: false,
    },
  ],
};

export class ConfigManager {
  private static instance: ConfigManager;
  public data: any;

  private constructor() {
    this.load();
  }

  public static getInstance(): ConfigManager {
    if (!ConfigManager.instance) {
      ConfigManager.instance = new ConfigManager();
    }
    return ConfigManager.instance;
  }

  private load() {
    if (!fs.existsSync(configPath)) {
      console.log(
        color.green(
          `\n File config.json tidak ditemukan. Membuat file default baru...`,
        ),
      );
      try {
        fs.writeFileSync(
          configPath,
          JSON.stringify(DEFAULT_CONFIG, null, 2),
          "utf-8",
        );
        console.log(
          color.green(` File config.json berhasil dibuat di: ${configPath}\n`),
        );
      } catch (err) {
        console.error(
          color.red(
            `\n Gagal membuat file config.json secara otomatis: ${err}`,
          ),
        );
        process.exit(1);
      }
    }

    try {
      const rawData = fs.readFileSync(configPath, "utf-8");
      this.data = JSON.parse(rawData);

      // LOGIKA MIGRASI: Ubah struktur lama ke baru
      if (!this.data.lastActive.chatModelIdx) {
        this.data.lastActive.chatModelIdx = this.data.lastActive.modelIdx || 0;
        this.data.lastActive.embedModelIdx = 0;
      }

      this.data.configs.forEach((c: any) => {
        // 1. Migrasi array bawaan lama
        if (c.models) {
          c.chatModels = c.models;
          delete c.models;
        }

        // 2. Migrasi array custom lama ke customChatModels (DIPERBAIKI)
        if (c.customModels) {
          if (!c.customChatModels) c.customChatModels = [];
          // Gabungkan isi lama ke penampung baru agar tidak hilang
          c.customChatModels = [...c.customChatModels, ...c.customModels];
          // Hapus key lama
          delete c.customModels;
        }

        if (!c.embeddingModels) c.embeddingModels = [];
        if (!c.customEmbeddingModels) c.customEmbeddingModels = [];
      });

      this.save();
    } catch (err) {
      console.error(
        color.red(
          `\n Format config.json rusak atau tidak valid. Silakan perbaiki struktur JSON-nya atau hapus file tersebut agar sistem bisa membuat ulang yang baru.`,
        ),
      );
      process.exit(1);
    }
  }

  public save() {
    try {
      fs.writeFileSync(configPath, JSON.stringify(this.data, null, 2), "utf-8");
    } catch (err) {
      console.log(
        `${color.gray("│")}  ${color.red("Gagal menyimpan perubahan ke config.json")}`,
      );
    }
  }
}

export const configManager = ConfigManager.getInstance();
