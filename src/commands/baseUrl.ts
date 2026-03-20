import * as p from "@clack/prompts";
import color from "picocolors";
import { appState } from "../core/state";

export async function handleBaseUrlCommand(activeProvider: string) {
  const currentBaseUrl = appState.getActiveBaseUrl();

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
    delete appState.customBaseUrls[appState.configIdx];
    console.log(
      `${color.gray("│")}  ${color.green(` Base URL dikembalikan ke default.`)}`,
    );
  } else if (action === "change") {
    const newUrl = await p.text({
      message: "Masukkan Base URL baru:",
      placeholder: currentBaseUrl,
    });
    if (!p.isCancel(newUrl) && (newUrl as string).trim() !== "") {
      appState.customBaseUrls[appState.configIdx] = (newUrl as string).trim();
      console.log(
        `${color.gray("│")}  ${color.green(` Base URL berhasil diubah.`)}`,
      );
    }
  }
}
