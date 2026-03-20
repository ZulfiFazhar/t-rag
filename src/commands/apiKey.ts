import * as p from "@clack/prompts";
import color from "picocolors";
import { configManager } from "../core/config";
import { appState } from "../core/state";

export async function handleApiKeyCommand(activeProvider: string) {
  const currentConfig = configManager.data.configs[appState.configIdx];
  const currentKey = currentConfig.apiKey;

  // Sensor API Key demi keamanan (Hanya tampilkan 4 digit terakhir jika ada)
  const displayKey = currentKey
    ? `********${currentKey.slice(-4)}`
    : color.dim("(Belum disetel)");

  const action = await p.select({
    message: `API Key saat ini (${activeProvider}): ${displayKey}`,
    options: [
      { value: "change", label: color.yellow(" Setel/Ubah API Key") },
      { value: "clear", label: color.red(" Hapus API Key") },
      { value: "cancel", label: color.dim(" Batal") },
    ],
  });

  if (p.isCancel(action) || action === "cancel") {
    console.log(
      `${color.gray("│")}  ${color.yellow("Perubahan API Key dibatalkan.")}`,
    );
  } else if (action === "clear") {
    currentConfig.apiKey = "";
    configManager.save();
    console.log(
      `${color.gray("│")}  ${color.green(` API Key berhasil dihapus.`)}`,
    );
  } else if (action === "change") {
    const newKey = await p.text({
      message: "Masukkan API Key baru:",
      placeholder: "sk-...",
    });

    if (!p.isCancel(newKey) && (newKey as string).trim() !== "") {
      currentConfig.apiKey = (newKey as string).trim();
      configManager.save();
      console.log(
        `${color.gray("│")}  ${color.green(` API Key berhasil disimpan dengan aman ke config.json.`)}`,
      );
    } else {
      console.log(
        `${color.gray("│")}  ${color.yellow("Input kosong. API Key tidak diubah.")}`,
      );
    }
  }
}
