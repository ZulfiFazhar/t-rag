import * as p from "@clack/prompts";
import color from "picocolors";
import { configManager } from "../core/config";
import { appState } from "../core/state";

export async function handleEmbeddingsCommand(
  activeProvider: string,
  currentConfig: any,
) {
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
    label: color.green(" Add Embedding Model"),
  });

  if (customModels.length > 0) {
    options.push({
      value: "edit",
      label: color.yellow(" Edit Embedding Model"),
    });
    options.push({
      value: "delete",
      label: color.red(" Delete Embedding Model"),
    });
  }
  options.push({ value: "cancel", label: color.dim(" Cancel") });

  const safeInitialValue = `select_${Math.min(appState.embedModelIdx, allModels.length - 1)}`;

  const action = await p.select({
    message: `Embedding Menu for ${activeProvider} (Active: ${allModels[appState.embedModelIdx]}):`,
    options: options,
    initialValue: safeInitialValue,
  });

  if (p.isCancel(action) || action === "cancel") {
    console.log(`${color.gray("│")}  ${color.yellow("Action cancelled.")}`);
  } else if (action === "add") {
    const newModelInput = await p.text({
      message: "Embedding model name (e.g.: text-embedding-3):",
    });
    if (!p.isCancel(newModelInput) && (newModelInput as string).trim() !== "") {
      const customModelName = (newModelInput as string).trim();

      if (allModels.includes(customModelName)) {
        console.log(
          `${color.gray("│")}  ${color.yellow(`Embedding model already exists.`)}`,
        );
      } else {
        currentConfig.customEmbeddingModels.push(customModelName);

        const updatedModels = appState.getActiveEmbedModels();
        const newIdx = updatedModels.length - 1;

        appState.embedModelIdx = newIdx;
        configManager.data.lastActive.embedModelIdx = newIdx;

        configManager.save();
        console.log(
          `${color.gray("│")}  ${color.green(` Embedding model saved & activated!`)}`,
        );
      }
    }
  } else if (action === "edit") {
    const editOptions = customModels.map((m: string, idx: number) => ({
      value: idx,
      label: m,
    }));
    const toEdit = await p.select({
      message: "Select a custom embedding model to EDIT:",
      options: editOptions,
    });

    if (!p.isCancel(toEdit)) {
      const oldName = customModels[toEdit as number];
      const newNameInput = await p.text({
        message: `Rename "${oldName}" to:`,
        initialValue: oldName,
      });
      if (!p.isCancel(newNameInput) && (newNameInput as string).trim() !== "") {
        currentConfig.customEmbeddingModels[toEdit as number] = (
          newNameInput as string
        ).trim();
        configManager.save();
        console.log(
          `${color.gray("│")}  ${color.green(` Embedding model successfully updated.`)}`,
        );
      }
    }
  } else if (action === "delete") {
    const delOptions = customModels.map((m: string, idx: number) => ({
      value: idx,
      label: m,
    }));
    const toDel = await p.select({
      message: "Select a custom embedding model to DELETE:",
      options: delOptions,
    });

    if (!p.isCancel(toDel)) {
      currentConfig.customEmbeddingModels.splice(toDel as number, 1);

      appState.embedModelIdx = 0;
      configManager.data.lastActive.embedModelIdx = 0;

      configManager.save();
      console.log(
        `${color.gray("│")}  ${color.green(` Embedding model successfully deleted.`)}`,
      );
    }
  } else if (typeof action === "string" && action.startsWith("select_")) {
    const newIdx = parseInt(action.replace("select_", ""));
    appState.embedModelIdx = newIdx;

    configManager.data.lastActive.embedModelIdx = newIdx;
    configManager.save();

    console.log(
      `${color.gray("│")}  ${color.green(` Active embedding model saved: ${allModels[newIdx]}`)}`,
    );
  }
}
