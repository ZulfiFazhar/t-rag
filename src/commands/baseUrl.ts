import * as p from "@clack/prompts";
import color from "picocolors";
import { appState } from "../core/state";
import { configManager } from "../core/config";

export async function handleBaseUrlCommand(activeProvider: string) {
  const currentBaseUrl = appState.getActiveBaseUrl();
  const currentConfig = configManager.data.configs[appState.configIdx];

  const action = await p.select({
    message: `Current Base URL (${activeProvider}): ${currentBaseUrl}`,
    options: [
      { value: "change", label: color.yellow(" Change Base URL") },
      { value: "default", label: color.green(" Reset to Default") },
      { value: "cancel", label: color.dim(" Cancel") },
    ],
  });

  if (p.isCancel(action) || action === "cancel") {
    console.log(
      `${color.gray("│")}  ${color.yellow("Base URL change cancelled.")}`,
    );
  } else if (action === "default") {
    delete appState.customBaseUrls[appState.configIdx];

    let defaultUrl = "http://localhost:11434/v1";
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

    currentConfig.baseurl = defaultUrl;
    configManager.save();

    console.log(
      `${color.gray("│")}  ${color.green(` Base URL reset to default: ${defaultUrl}`)}`,
    );
  } else if (action === "change") {
    const newUrl = await p.text({
      message: "Enter new Base URL:",
      placeholder: currentBaseUrl,
    });

    if (!p.isCancel(newUrl) && (newUrl as string).trim() !== "") {
      const finalUrl = (newUrl as string).trim();

      delete appState.customBaseUrls[appState.configIdx];

      currentConfig.baseurl = finalUrl;
      configManager.save();

      console.log(
        `${color.gray("│")}  ${color.green(` Base URL successfully changed and saved to config.json.`)}`,
      );
    }
  }
}
