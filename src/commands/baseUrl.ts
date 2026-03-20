import * as p from "@clack/prompts";
import color from "picocolors";
import { appState } from "../core/state";
import { configManager } from "../core/config"; // 1. IMPORT CONFIG MANAGER

export async function handleBaseUrlCommand(activeProvider: string) {
  const currentBaseUrl = appState.getActiveBaseUrl();
  const currentConfig = configManager.data.configs[appState.configIdx]; // Ambil akses ke config aktif

  const action = await p.select({
    message: `Base URL saat ini (${activeProvider}): ${currentBaseUrl}`,
    options: [
      { value: "change", label: color.yellow(" Ubah Base URL") },
      { value: "default", label: color.green(" Kembalikan ke Default") },
      { value: "cancel", label: color.dim(" Batal") },
    ],
  });

  if (p.isCancel(action) || action === "cancel") {
    console.log(
      `${color.gray("│")}  ${color.yellow("Perubahan Base URL dibatalkan.")}`,
    );
  } else if (action === "default") {
    // 2. Bersihkan dari state memory
    delete appState.customBaseUrls[appState.configIdx];

    // 3. Tentukan URL default berdasarkan nama provider
    let defaultUrl = "http://localhost:11434/v1"; // Fallback aman (misal Ollama)
    switch (currentConfig.provider.toLowerCase()) {
      case "openai":
        defaultUrl = "https://api.openai.com/v1";
        break;
      case "google":
        defaultUrl = "https://generativelanguage.googleapis.com/v1beta";
        break;
      case "anthropic":
        defaultUrl = "https://api.anthropic.com/v1";
        break;
      case "mistral":
        defaultUrl = "https://api.mistral.ai/v1";
        break;
    }

    // 4. Tulis ke file JSON dan simpan
    currentConfig.baseurl = defaultUrl;
    configManager.save();

    console.log(
      `${color.gray("│")}  ${color.green(` Base URL dikembalikan ke default: ${defaultUrl}`)}`,
    );
  } else if (action === "change") {
    const newUrl = await p.text({
      message: "Masukkan Base URL baru:",
      placeholder: currentBaseUrl,
    });

    if (!p.isCancel(newUrl) && (newUrl as string).trim() !== "") {
      const finalUrl = (newUrl as string).trim();

      // Bersihkan override di state agar sistem langsung membaca dari config JSON
      delete appState.customBaseUrls[appState.configIdx];

      // 5. Tulis pembaruan ke config dan SIMPAN secara permanen
      currentConfig.baseurl = finalUrl;
      configManager.save();

      console.log(
        `${color.gray("│")}  ${color.green(` Base URL berhasil diubah dan disimpan ke config.json.`)}`,
      );
    }
  }
}
