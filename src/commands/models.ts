import * as p from "@clack/prompts";
import color from "picocolors";
import { configManager } from "../core/config";
import { appState } from "../core/state";

export async function handleModelsCommand(
  activeProvider: string,
  currentConfig: any,
) {
  if (!currentConfig.customChatModels) currentConfig.customChatModels = [];
  const defaultModels = currentConfig.chatModels || [];
  const customModels = currentConfig.customChatModels;
  const allModels = appState.getActiveChatModels();

  const options: any[] = allModels.map((m, idx) => ({
    value: `select_${idx}`,
    label: idx < defaultModels.length ? m : `${m} ${color.dim("(Custom)")}`,
  }));

  options.push({ value: "add", label: color.green(" Tambah Model Custom") });

  if (customModels.length > 0) {
    options.push({ value: "edit", label: color.yellow(" Edit Model Custom") });
    options.push({ value: "delete", label: color.red(" Hapus Model Custom") });
  }
  options.push({ value: "cancel", label: color.dim(" Batal") });

  const safeInitialValue = `select_${Math.min(appState.chatModelIdx, allModels.length - 1)}`;

  const action = await p.select({
    message: `Menu Model untuk ${activeProvider} (Aktif: ${allModels[appState.chatModelIdx]}):`,
    options: options,
    initialValue: safeInitialValue,
  });

  if (p.isCancel(action) || action === "cancel") {
    console.log(`${color.gray("│")}  ${color.yellow("Aksi dibatalkan.")}`);
  } else if (action === "add") {
    const newModelInput = await p.text({
      message: "Masukkan nama model custom:",
    });
    if (!p.isCancel(newModelInput) && (newModelInput as string).trim() !== "") {
      const customModelName = (newModelInput as string).trim();

      if (allModels.includes(customModelName)) {
        console.log(`${color.gray("│")}  ${color.yellow(`Model sudah ada.`)}`);
      } else {
        // DIPERBAIKI DI SINI: Gunakan customChatModels
        currentConfig.customChatModels.push(customModelName);

        // Update State & Persistensi ke model baru
        const updatedModels = appState.getActiveChatModels();
        const newIdx = updatedModels.length - 1;
        appState.chatModelIdx = newIdx;
        configManager.data.lastActive.chatModelIdx = newIdx;

        configManager.save();
        console.log(
          `${color.gray("│")}  ${color.green(` Model kustom disimpan & diaktifkan!`)}`,
        );
      }
    }
  } else if (action === "edit") {
    const editOptions = customModels.map((m: string, idx: number) => ({
      value: idx,
      label: m,
    }));
    const toEdit = await p.select({
      message: "Pilih model custom yang ingin DIEDIT:",
      options: editOptions,
    });

    if (!p.isCancel(toEdit)) {
      const oldName = customModels[toEdit as number];
      const newNameInput = await p.text({
        message: `Ubah "${oldName}" menjadi:`,
        initialValue: oldName,
      });
      if (!p.isCancel(newNameInput) && (newNameInput as string).trim() !== "") {
        // DIPERBAIKI DI SINI: Gunakan customChatModels
        currentConfig.customChatModels[toEdit as number] = (
          newNameInput as string
        ).trim();
        configManager.save();
        console.log(
          `${color.gray("│")}  ${color.green(` Model berhasil diperbarui.`)}`,
        );
      }
    }
  } else if (action === "delete") {
    const delOptions = customModels.map((m: string, idx: number) => ({
      value: idx,
      label: m,
    }));
    const toDel = await p.select({
      message: "Pilih model custom yang ingin DIHAPUS:",
      options: delOptions,
    });

    if (!p.isCancel(toDel)) {
      // DIPERBAIKI DI SINI: Gunakan customChatModels
      currentConfig.customChatModels.splice(toDel as number, 1);

      // Reset ke model pertama jika yang dihapus sedang aktif
      appState.chatModelIdx = 0;
      configManager.data.lastActive.chatModelIdx = 0;

      configManager.save();
      console.log(
        `${color.gray("│")}  ${color.green(` Model berhasil dihapus.`)}`,
      );
    }
  } else if (typeof action === "string" && action.startsWith("select_")) {
    const newIdx = parseInt(action.replace("select_", ""));
    appState.chatModelIdx = newIdx;

    // Simpan Pilihan Terakhir
    configManager.data.lastActive.chatModelIdx = newIdx;
    configManager.save();

    console.log(
      `${color.gray("│")}  ${color.green(` Model aktif disimpan: ${allModels[newIdx]}`)}`,
    );
  }
}
