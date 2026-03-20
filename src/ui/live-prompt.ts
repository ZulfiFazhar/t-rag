import color from "picocolors";
import { COMMANDS_LIST } from "./theme";

export async function getLiveInput(): Promise<string> {
  return new Promise((resolve) => {
    let input = "";
    process.stdin.setRawMode(true);
    process.stdin.resume();
    process.stdin.setEncoding("utf8");

    process.stdout.write(`${color.gray("│")}\n${color.green("◇")}  You:\n`);

    const render = () => {
      process.stdout.write("\x1b[2K\r");
      let suggestionText = "";
      let unstyledLength = 0;

      if (input.length === 0) {
        const placeholder = 'Type a message... (or type "/help" for commands)';
        suggestionText = color.dim(placeholder);
        unstyledLength = placeholder.length;
      } else if (input.startsWith("/")) {
        const suggestions = COMMANDS_LIST.filter((cmd) =>
          cmd.startsWith(input.toLowerCase()),
        );
        if (suggestions.length > 0 && input !== suggestions[0]) {
          const rawSuggestion = `  (Suggestions: ${suggestions.join(", ")} - Press Tab)`;
          suggestionText = color.dim(rawSuggestion);
          unstyledLength = rawSuggestion.length;
        } else if (suggestions.length === 0 && input.length > 1) {
          const rawError = `  (Command not found)`;
          suggestionText = color.dim(rawError);
          unstyledLength = rawError.length;
        }
      }

      process.stdout.write(`${color.gray("│")}  ${input}${suggestionText}`);
      if (unstyledLength > 0) process.stdout.write(`\x1b[${unstyledLength}D`);
    };

    const onData = (key: string) => {
      if (key === "\r" || key === "\n") {
        if (input.trim().length === 0) return;
        process.stdout.write("\x1b[2K\r");
        process.stdout.write(
          `${color.gray("│")}  ${color.dim(input)}\n${color.gray("│")}\n`,
        );
        cleanup();
        resolve(input.trim());
        return;
      }
      if (key === "\u0003") {
        process.stdout.write("\n");
        cleanup();
        process.exit(0);
      }
      if (key === "\t" && input.startsWith("/")) {
        const suggestions = COMMANDS_LIST.filter((cmd) =>
          cmd.startsWith(input.toLowerCase()),
        );
        if (suggestions.length > 0 && suggestions[0] !== undefined)
          input = suggestions[0];
      } else if (key === "\x7f" || key === "\b") input = input.slice(0, -1);
      else if (key.length === 1 && key.charCodeAt(0) >= 32) input += key;

      render();
    };

    const cleanup = () => {
      process.stdin.removeListener("data", onData);
      process.stdin.setRawMode(false);
      process.stdin.pause();
    };

    process.stdin.on("data", onData);
    render();
  });
}
