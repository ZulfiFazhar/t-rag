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

  options.push({ value: "add", label: color.green(" Add Custom Model") });

  if (customModels.length > 0) {
    options.push({ value: "edit", label: color.yellow(" Edit Custom Model") });
    options.push({
      value: "delete",
      label: color.red(" Delete Custom Model"),
    });
  }
  options.push({ value: "cancel", label: color.dim(" Cancel") });

  const safeInitialValue = `select_${Math.min(appState.chatModelIdx, allModels.length - 1)}`;

  const action = await p.select({
    message: `Model Menu for ${activeProvider} (Active: ${allModels[appState.chatModelIdx]}):`,
    options: options,
    initialValue: safeInitialValue,
  });

  if (p.isCancel(action) || action === "cancel") {
    console.log(`${color.gray("│")}  ${color.yellow("Action cancelled.")}`);
  } else if (action === "add") {
    const newModelInput = await p.text({
      message: "Enter custom model name:",
    });
    if (!p.isCancel(newModelInput) && (newModelInput as string).trim() !== "") {
      const customModelName = (newModelInput as string).trim();

      if (allModels.includes(customModelName)) {
        console.log(
          `${color.gray("│")}  ${color.yellow(`Model already exists.`)}`,
        );
      } else {
        currentConfig.customChatModels.push(customModelName);

        const updatedModels = appState.getActiveChatModels();
        const newIdx = updatedModels.length - 1;
        appState.chatModelIdx = newIdx;
        configManager.data.lastActive.chatModelIdx = newIdx;

        configManager.save();
        console.log(
          `${color.gray("│")}  ${color.green(` Custom model saved & activated!`)}`,
        );
      }
    }
  } else if (action === "edit") {
    const editOptions = customModels.map((m: string, idx: number) => ({
      value: idx,
      label: m,
    }));
    const toEdit = await p.select({
      message: "Select the custom model to EDIT:",
      options: editOptions,
    });

    if (!p.isCancel(toEdit)) {
      const oldName = customModels[toEdit as number];
      const newNameInput = await p.text({
        message: `Rename "${oldName}" to:`,
        initialValue: oldName,
      });
      if (!p.isCancel(newNameInput) && (newNameInput as string).trim() !== "") {
        currentConfig.customChatModels[toEdit as number] = (
          newNameInput as string
        ).trim();
        configManager.save();
        console.log(
          `${color.gray("│")}  ${color.green(` Model updated successfully.`)}`,
        );
      }
    }
  } else if (action === "delete") {
    const delOptions = customModels.map((m: string, idx: number) => ({
      value: idx,
      label: m,
    }));
    const toDel = await p.select({
      message: "Select the custom model to DELETE:",
      options: delOptions,
    });

    if (!p.isCancel(toDel)) {
      currentConfig.customChatModels.splice(toDel as number, 1);

      appState.chatModelIdx = 0;
      configManager.data.lastActive.chatModelIdx = 0;

      configManager.save();
      console.log(
        `${color.gray("│")}  ${color.green(` Model deleted successfully.`)}`,
      );
    }
  } else if (typeof action === "string" && action.startsWith("select_")) {
    const newIdx = parseInt(action.replace("select_", ""));
    appState.chatModelIdx = newIdx;

    configManager.data.lastActive.chatModelIdx = newIdx;
    configManager.save();

    console.log(
      `${color.gray("│")}  ${color.green(` Active model saved: ${allModels[newIdx]}`)}`,
    );
  }
}
