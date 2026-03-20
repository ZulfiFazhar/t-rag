import * as p from "@clack/prompts";
import color from "picocolors";
import { configManager } from "../core/config";
import { appState } from "../core/state";

export async function handleEmbeddingsCommand(
  activeProvider: string,
  currentConfig: any,
) {
  // Pastikan array customEmbeddingModels ada
  if (!currentConfig.customEmbeddingModels)
    currentConfig.customEmbeddingModels = [];

  const defaultModels = currentConfig.embeddingModels || [];
  const customModels = currentConfig.customEmbeddingModels;
  const allModels = appState.getActiveEmbedModels();

  const options: any[] = allModels.map((m, idx) => ({
    value: `select_${idx}`,
    label: idx < defaultModels.length ? m : `${m} ${color.dim("(Custom)")}`,
  }));

  options.push({
    value: "add",
    label: color.green(" Tambah Embedding Model"),
  });

  if (customModels.length > 0) {
    options.push({
      value: "edit",
      label: color.yellow(" Edit Embedding Model"),
    });
    options.push({
      value: "delete",
      label: color.red(" Hapus Embedding Model"),
    });
  }
  options.push({ value: "cancel", label: color.dim(" Batal") });

  const safeInitialValue = `select_${Math.min(appState.embedModelIdx, allModels.length - 1)}`;

  const action = await p.select({
    message: `Menu Embedding untuk ${activeProvider} (Aktif: ${allModels[appState.embedModelIdx]}):`,
    options: options,
    initialValue: safeInitialValue,
  });

  if (p.isCancel(action) || action === "cancel") {
    console.log(`${color.gray("│")}  ${color.yellow("Aksi dibatalkan.")}`);
  } else if (action === "add") {
    const newModelInput = await p.text({
      message: "Nama model embedding (cth: text-embedding-3):",
    });
    if (!p.isCancel(newModelInput) && (newModelInput as string).trim() !== "") {
      const customModelName = (newModelInput as string).trim();

      if (allModels.includes(customModelName)) {
        console.log(
          `${color.gray("│")}  ${color.yellow(`Model embedding sudah ada.`)}`,
        );
      } else {
        currentConfig.customEmbeddingModels.push(customModelName);

        const updatedModels = appState.getActiveEmbedModels();
        const newIdx = updatedModels.length - 1;

        // Update State & Persistensi
        appState.embedModelIdx = newIdx;
        configManager.data.lastActive.embedModelIdx = newIdx;

        configManager.save();
        console.log(
          `${color.gray("│")}  ${color.green(` Model embedding disimpan & diaktifkan!`)}`,
        );
      }
    }
  } else if (action === "edit") {
    const editOptions = customModels.map((m: string, idx: number) => ({
      value: idx,
      label: m,
    }));
    const toEdit = await p.select({
      message: "Pilih model embedding custom untuk DIEDIT:",
      options: editOptions,
    });

    if (!p.isCancel(toEdit)) {
      const oldName = customModels[toEdit as number];
      const newNameInput = await p.text({
        message: `Ubah "${oldName}" menjadi:`,
        initialValue: oldName,
      });
      if (!p.isCancel(newNameInput) && (newNameInput as string).trim() !== "") {
        currentConfig.customEmbeddingModels[toEdit as number] = (
          newNameInput as string
        ).trim();
        configManager.save();
        console.log(
          `${color.gray("│")}  ${color.green(` Model embedding berhasil diperbarui.`)}`,
        );
      }
    }
  } else if (action === "delete") {
    const delOptions = customModels.map((m: string, idx: number) => ({
      value: idx,
      label: m,
    }));
    const toDel = await p.select({
      message: "Pilih model embedding custom untuk DIHAPUS:",
      options: delOptions,
    });

    if (!p.isCancel(toDel)) {
      currentConfig.customEmbeddingModels.splice(toDel as number, 1);

      // Reset ke model pertama agar aman
      appState.embedModelIdx = 0;
      configManager.data.lastActive.embedModelIdx = 0;

      configManager.save();
      console.log(
        `${color.gray("│")}  ${color.green(` Model embedding berhasil dihapus.`)}`,
      );
    }
  } else if (typeof action === "string" && action.startsWith("select_")) {
    const newIdx = parseInt(action.replace("select_", ""));
    appState.embedModelIdx = newIdx;

    // Simpan Pilihan Terakhir
    configManager.data.lastActive.embedModelIdx = newIdx;
    configManager.save();

    console.log(
      `${color.gray("│")}  ${color.green(` Model embedding aktif disimpan: ${allModels[newIdx]}`)}`,
    );
  }
}
