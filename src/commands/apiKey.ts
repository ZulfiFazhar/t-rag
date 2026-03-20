import * as p from "@clack/prompts";
import color from "picocolors";
import { configManager } from "../core/config";
import { appState } from "../core/state";

export async function handleApiKeyCommand(activeProvider: string) {
  const currentConfig = configManager.data.configs[appState.configIdx];
  const currentKey = currentConfig.apiKey;

  const displayKey = currentKey
    ? `********${currentKey.slice(-4)}`
    : color.dim("(Not set)");

  const action = await p.select({
    message: `Current API Key (${activeProvider}): ${displayKey}`,
    options: [
      { value: "change", label: color.yellow(" Set/Change API Key") },
      { value: "clear", label: color.red(" Delete API Key") },
      { value: "cancel", label: color.dim(" Cancel") },
    ],
  });

  if (p.isCancel(action) || action === "cancel") {
    console.log(
      `${color.gray("│")}  ${color.yellow("API Key change cancelled.")}`,
    );
  } else if (action === "clear") {
    currentConfig.apiKey = "";
    configManager.save();
    console.log(
      `${color.gray("│")}  ${color.green(` API Key successfully deleted.`)}`,
    );
  } else if (action === "change") {
    const newKey = await p.text({
      message: "Enter new API Key:",
      placeholder: "sk-...",
    });

    if (!p.isCancel(newKey) && (newKey as string).trim() !== "") {
      currentConfig.apiKey = (newKey as string).trim();
      configManager.save();
      console.log(
        `${color.gray("│")}  ${color.green(` API Key successfully saved to config.json.`)}`,
      );
    } else {
      console.log(
        `${color.gray("│")}  ${color.yellow("Empty input. API Key was not changed.")}`,
      );
    }
  }
}
