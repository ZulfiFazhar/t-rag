import * as p from "@clack/prompts";
import color from "picocolors";
import { configManager } from "../core/config.js";
import { appState } from "../core/state.js";

export async function handleProviderCommand(activeProvider: string) {
  const allConfigs = configManager.data.configs;
  const customIndices = allConfigs
    .map((c: any, i: number) => (c.isCustom ? i : -1))
    .filter((i: number) => i !== -1);

  const options: any[] = allConfigs.map((c: any, idx: number) => ({
    value: `select_${idx}`,
    label: c.isCustom
      ? `${c.provider.toUpperCase()} ${color.dim("(Custom)")}`
      : c.provider.toUpperCase(),
  }));

  options.push({
    value: "add",
    label: color.green(" Tambah Provider Custom"),
  });

  if (customIndices.length > 0) {
    options.push({
      value: "edit",
      label: color.yellow(" Edit Provider Custom"),
    });
    options.push({
      value: "delete",
      label: color.red(" Hapus Provider Custom"),
    });
  }
  options.push({ value: "cancel", label: color.dim(" Batal") });

  const action = await p.select({
    message: `Menu Provider (Aktif: ${activeProvider}):`,
    options: options,
    initialValue: `select_${appState.configIdx}`,
  });

  if (p.isCancel(action) || action === "cancel") {
    console.log(`${color.gray("│")}  ${color.yellow("Aksi dibatalkan.")}`);
  } else if (action === "add") {
    // 1. Nama Provider (Wajib)
    const newProvName = await p.text({
      message: "Nama Provider Baru (cth: Ollama):",
    });
    if (p.isCancel(newProvName) || !(newProvName as string).trim()) {
      console.log(
        `${color.gray("│")}  ${color.yellow("Dibatalkan (Nama wajib diisi).")}`,
      );
      return;
    }

    // 2. Base URL (Wajib untuk custom provider biasanya)
    const newProvUrl = await p.text({
      message: "Base URL (cth: http://localhost:11434/v1):",
    });
    if (p.isCancel(newProvUrl) || !(newProvUrl as string).trim()) {
      console.log(
        `${color.gray("│")}  ${color.yellow("Dibatalkan (Base URL wajib diisi).")}`,
      );
      return;
    }

    // 3. API Key (Opsional)
    const newApiKey = await p.text({
      message: "API Key (Kosongkan jika tidak perlu):",
    });
    if (p.isCancel(newApiKey)) return; // Batal jika tekan Esc/Ctrl+C

    // 4. Chat Model (Opsional)
    const newChatModel = await p.text({
      message: "Nama Chat Model Pertama (Opsional, cth: llama3):",
    });
    if (p.isCancel(newChatModel)) return;

    // 5. Embedding Model (Opsional)
    const newEmbedModel = await p.text({
      message:
        "Nama Embedding Model Pertama (Opsional, cth: nomic-embed-text):",
    });
    if (p.isCancel(newEmbedModel)) return;

    // --- PROSES PENYIMPANAN ---
    const chatModelsArray = (newChatModel as string).trim()
      ? [(newChatModel as string).trim()]
      : [];
    const embedModelsArray = (newEmbedModel as string).trim()
      ? [(newEmbedModel as string).trim()]
      : [];
    const apiKeyString = (newApiKey as string).trim() || "";

    const newIdx = configManager.data.configs.length;

    // Sesuaikan dengan struktur JSON yang baru dipisah (Chat & Embed)
    configManager.data.configs.push({
      provider: (newProvName as string).trim(),
      baseurl: (newProvUrl as string).trim(),
      apiKey: apiKeyString,
      chatModels: [], // Default bawaan kosong untuk custom
      customChatModels: chatModelsArray,
      embeddingModels: [],
      customEmbeddingModels: embedModelsArray,
      isCustom: true,
    });

    // Update State & Persistensi
    appState.configIdx = newIdx;
    appState.chatModelIdx = 0;
    appState.embedModelIdx = 0;

    configManager.data.lastActive.configIdx = newIdx;
    configManager.data.lastActive.chatModelIdx = 0;
    configManager.data.lastActive.embedModelIdx = 0;

    configManager.save();

    console.log(
      `${color.gray("│")}  ${color.green(` Provider kustom berhasil ditambahkan & diaktifkan!`)}`,
    );
  } else if (action === "edit") {
    const editOpts = customIndices.map((idx: number) => ({
      value: idx,
      label: allConfigs[idx].provider.toUpperCase(),
    }));
    const toEdit = await p.select({
      message: "Pilih provider untuk DIEDIT NAMANYA:",
      options: editOpts,
    });

    if (!p.isCancel(toEdit)) {
      const oldName = allConfigs[toEdit as number].provider;
      const newNameInput = await p.text({
        message: `Ubah nama "${oldName}" menjadi:`,
        initialValue: oldName,
      });

      if (!p.isCancel(newNameInput) && (newNameInput as string).trim() !== "") {
        configManager.data.configs[toEdit as number].provider = (
          newNameInput as string
        ).trim();
        configManager.save();
        console.log(
          `${color.gray("│")}  ${color.green(` Nama provider berhasil diperbarui.`)}`,
        );
      }
    }
  } else if (action === "delete") {
    const delOpts = customIndices.map((idx: number) => ({
      value: idx,
      label: allConfigs[idx].provider.toUpperCase(),
    }));
    const toDel = await p.select({
      message: "Pilih provider untuk DIHAPUS:",
      options: delOpts,
    });

    if (!p.isCancel(toDel)) {
      const idxToDel = toDel as number;
      const delName = allConfigs[idxToDel].provider;

      configManager.data.configs.splice(idxToDel, 1);

      // Reset ke default jika yang dihapus sedang aktif
      if (appState.configIdx === idxToDel) {
        appState.configIdx = 0;
        appState.chatModelIdx = 0;
        appState.embedModelIdx = 0;
        configManager.data.lastActive.configIdx = 0;
        configManager.data.lastActive.chatModelIdx = 0;
        configManager.data.lastActive.embedModelIdx = 0;
      } else if (appState.configIdx > idxToDel) {
        appState.configIdx -= 1;
        configManager.data.lastActive.configIdx -= 1;
      }

      configManager.save();
      console.log(
        `${color.gray("│")}  ${color.green(` Provider "${delName}" berhasil dihapus.`)}`,
      );
    }
  } else if (typeof action === "string" && action.startsWith("select_")) {
    const newIdx = parseInt(action.replace("select_", ""));
    appState.configIdx = newIdx;

    // Saat ganti provider, reset indeks model agar tidak merujuk ke indeks yang tidak ada
    appState.chatModelIdx = 0;
    appState.embedModelIdx = 0;

    // Simpan Pilihan Terakhir
    configManager.data.lastActive.configIdx = newIdx;
    configManager.data.lastActive.chatModelIdx = 0;
    configManager.data.lastActive.embedModelIdx = 0;
    configManager.save();
  }
}
