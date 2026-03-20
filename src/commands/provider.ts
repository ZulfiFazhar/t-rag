import * as p from "@clack/prompts";
import color from "picocolors";
import { configManager } from "../core/config";
import { appState } from "../core/state";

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
    label: color.green(" Add Custom Provider"),
  });

  if (customIndices.length > 0) {
    options.push({
      value: "edit",
      label: color.yellow(" Edit Custom Provider"),
    });
    options.push({
      value: "delete",
      label: color.red(" Delete Custom Provider"),
    });
  }
  options.push({ value: "cancel", label: color.dim(" Cancel") });

  const action = await p.select({
    message: `Provider Menu (Active: ${activeProvider}):`,
    options: options,
    initialValue: `select_${appState.configIdx}`,
  });

  if (p.isCancel(action) || action === "cancel") {
    console.log(`${color.gray("│")}  ${color.yellow("Action cancelled.")}`);
  } else if (action === "add") {
    // 1. Nama Provider (Wajib)
    const newProvName = await p.text({
      message: "New Provider Name (e.g.: Ollama):",
    });
    if (p.isCancel(newProvName) || !(newProvName as string).trim()) {
      console.log(
        `${color.gray("│")}  ${color.yellow("Cancelled (Name is required).")}`,
      );
      return;
    }

    // 2. Base URL (Wajib untuk custom provider biasanya)
    const newProvUrl = await p.text({
      message: "Base URL (e.g.: http://localhost:11434/v1):",
    });
    if (p.isCancel(newProvUrl) || !(newProvUrl as string).trim()) {
      console.log(
        `${color.gray("│")}  ${color.yellow("Cancelled (Base URL is required).")}`,
      );
      return;
    }

    // 3. API Key (Opsional)
    const newApiKey = await p.text({
      message: "API Key (Leave empty if not needed):",
    });
    if (p.isCancel(newApiKey)) return; // Cancel if Esc/Ctrl+C is pressed

    // 4. Chat Model (Opsional)
    const newChatModel = await p.text({
      message: "First Chat Model Name (Optional, e.g.: llama3):",
    });
    if (p.isCancel(newChatModel)) return;

    // 5. Embedding Model (Opsional)
    const newEmbedModel = await p.text({
      message: "First Embedding Model Name (Optional, e.g.: nomic-embed-text):",
    });
    if (p.isCancel(newEmbedModel)) return;

    // --- SAVE PROCESS ---
    const chatModelsArray = (newChatModel as string).trim()
      ? [(newChatModel as string).trim()]
      : [];
    const embedModelsArray = (newEmbedModel as string).trim()
      ? [(newEmbedModel as string).trim()]
      : [];
    const apiKeyString = (newApiKey as string).trim() || "";

    const newIdx = configManager.data.configs.length;

    // Align with the new separated JSON structure (Chat & Embed)
    configManager.data.configs.push({
      provider: (newProvName as string).trim(),
      baseurl: (newProvUrl as string).trim(),
      apiKey: apiKeyString,
      chatModels: [], // Default empty for custom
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
      `${color.gray("│")}  ${color.green(` Custom provider successfully added & activated!`)}`,
    );
  } else if (action === "edit") {
    const editOpts = customIndices.map((idx: number) => ({
      value: idx,
      label: allConfigs[idx].provider.toUpperCase(),
    }));
    const toEdit = await p.select({
      message: "Select provider to EDIT ITS NAME:",
      options: editOpts,
    });

    if (!p.isCancel(toEdit)) {
      const oldName = allConfigs[toEdit as number].provider;
      const newNameInput = await p.text({
        message: `Rename "${oldName}" to:`,
        initialValue: oldName,
      });

      if (!p.isCancel(newNameInput) && (newNameInput as string).trim() !== "") {
        configManager.data.configs[toEdit as number].provider = (
          newNameInput as string
        ).trim();
        configManager.save();
        console.log(
          `${color.gray("│")}  ${color.green(` Provider name successfully updated.`)}`,
        );
      }
    }
  } else if (action === "delete") {
    const delOpts = customIndices.map((idx: number) => ({
      value: idx,
      label: allConfigs[idx].provider.toUpperCase(),
    }));
    const toDel = await p.select({
      message: "Select provider to DELETE:",
      options: delOpts,
    });

    if (!p.isCancel(toDel)) {
      const idxToDel = toDel as number;
      const delName = allConfigs[idxToDel].provider;

      configManager.data.configs.splice(idxToDel, 1);

      // Reset to default if the deleted one is currently active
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
        `${color.gray("│")}  ${color.green(` Provider "${delName}" successfully deleted.`)}`,
      );
    }
  } else if (typeof action === "string" && action.startsWith("select_")) {
    const newIdx = parseInt(action.replace("select_", ""));
    appState.configIdx = newIdx;

    // When switching provider, reset model indices to avoid referencing non-existent indices
    appState.chatModelIdx = 0;
    appState.embedModelIdx = 0;

    // Save Last Selection
    configManager.data.lastActive.configIdx = newIdx;
    configManager.data.lastActive.chatModelIdx = 0;
    configManager.data.lastActive.embedModelIdx = 0;
    configManager.save();
  }
}
