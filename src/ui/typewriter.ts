import color from "picocolors";

export async function typewriteMessage(text: string, baseSpeedMs: number = 20) {
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    process.stdout.write(`${color.gray("│")}  `);
    for (const char of lines[i] || []) {
      process.stdout.write(char);
      await new Promise((resolve) =>
        setTimeout(resolve, baseSpeedMs + Math.random() * 15),
      );
    }
    process.stdout.write("\n");
  }
}

export async function streamLLMResponse(
  stream: AsyncGenerator<any, any, unknown>,
) {
  process.stdout.write(
    `${color.gray("│")}  ${color.green("T-RAG AI: ")}\n${color.gray("│")}  `,
  );

  let currentLineRaw = "";

  for await (const chunk of stream) {
    const content = chunk?.content || "";

    for (let i = 0; i < content.length; i++) {
      const char = content[i];

      if (char === "\n") {
        // Kalkulasi berapa baris visual yang digunakan terminal akibat word-wrap (teks panjang)
        const columns = process.stdout.columns || 80;
        const prefixLength = 3; // "│  " panjangnya 3 karakter
        const visualLength = currentLineRaw.length + prefixLength;
        const rows = Math.ceil(visualLength / columns);

        // Hapus baris yang ter-wrap dari bawah ke atas menggunakan ANSI Escape Codes
        for (let r = 1; r < rows; r++) {
          process.stdout.write("\x1b[2K\r\x1b[1A"); // Hapus baris, ke kiri, naik 1 baris
        }
        process.stdout.write("\x1b[2K\r"); // Hapus baris paling atas

        // Cetak ulang baris yang sama, tetapi kali ini melewati fungsi styleMarkdownLine
        process.stdout.write(
          `${color.gray("│")}  ${styleMarkdownLine(currentLineRaw)}\n${color.gray("│")}  `,
        );
        currentLineRaw = "";
      } else {
        currentLineRaw += char;
        // Cetak karakter mentah untuk mempertahankan animasi streaming real-time
        process.stdout.write(char);
      }
    }
  }

  // Bersihkan dan format sisa baris terakhir jika LLM berhenti tanpa memberikan newline (\n)
  if (currentLineRaw) {
    const columns = process.stdout.columns || 80;
    const visualLength = currentLineRaw.length + 3;
    const rows = Math.ceil(visualLength / columns);

    for (let r = 1; r < rows; r++) {
      process.stdout.write("\x1b[2K\r\x1b[1A");
    }
    process.stdout.write("\x1b[2K\r");
    process.stdout.write(
      `${color.gray("│")}  ${styleMarkdownLine(currentLineRaw)}\n`,
    );
  }

  // Tambahkan padding kosong di bawah balasan
  process.stdout.write(`${color.gray("│")}  \n`);
}

// FUNGSI HELPER: Regex Sederhana untuk Styling Markdown di Terminal
function styleMarkdownLine(line: string): string {
  let styled = line;

  // 1. DETEKSI & HANDLING TABEL (FORMAT KHUSUS)
  if (styled.includes("|")) {
    // A. Handling Baris Separator: |---|---| menjadi ┼┄┄┄┄┄┼
    if (/^\s*\|?[\s-|-]+\|?\s*$/.test(styled)) {
      const separator = styled
        .replace(/\s/g, "") // Hapus spasi
        .replace(/-/g, "┄") // Ganti dash ke garis putus-putus
        .replace(/\|/g, "┼"); // Ganti pipe ke junction cross
      return color.dim(separator);
    }

    // B. Handling Baris Konten: | Cell | Cell |
    // Kita pecah, bersihkan, lalu gabungkan dengan pipe standar yang tipis
    const cells = styled.split("|");

    // Jika baris diawali dan diakhiri dengan |, buang elemen kosong di ujungnya
    const cleanCells = cells
      .map((cell, idx) => {
        if ((idx === 0 || idx === cells.length - 1) && cell.trim() === "")
          return null;

        let content = cell.trim();
        // Render style di dalam cell (Bold/Code)
        content = content.replace(/\*\*(.*?)\*\*/g, (_, p1) => color.bold(p1));
        content = content.replace(/`([^`]+)`/g, (_, p1) => color.yellow(p1));

        return ` ${content} `;
      })
      .filter((c) => c !== null);

    return color.dim("│") + cleanCells.join(color.dim("│")) + color.dim("│");
  }

  // 2. RENDER HEADERS (H1 - H3)
  const headerMatch = styled.match(/^(#{1,6})\s+(.*)$/);
  if (headerMatch && headerMatch[2]) {
    // Menghapus '#' dan membuat teks jadi Bold + Uppercase
    return color.bold(color.white(headerMatch[2].toUpperCase()));
  }

  // 3. RENDER HORIZONTAL RULES (---)
  if (/^\s*[-*_]{3,}\s*$/.test(styled)) {
    const width = process.stdout.columns ? process.stdout.columns - 10 : 60;
    return color.dim("─".repeat(width));
  }

  // 4. CLEANUP BOLD & ITALIC
  styled = styled.replace(/\*\*(.*?)\*\*/g, (_, p1) => color.bold(p1));
  styled = styled.replace(/\*(.*?)\*/g, (_, p1) => color.italic(p1));

  // 5. CLEANUP INLINE CODE
  styled = styled.replace(/`([^`]+)`/g, (_, p1) => color.yellow(p1));

  // 6. RENDER LISTS & ICONS
  // Ganti peluru list (-) menjadi icon 󰄾
  styled = styled.replace(
    /^(\s*)[-*+]\s+(.*)/,
    (_, p1, p2) => `${p1}${color.magenta("󰄾")} ${p2}`,
  );

  // Render Checkmark/Cross
  styled = styled.replace(/✅/g, color.green("✔"));
  styled = styled.replace(/❌/g, color.red("✘"));
  styled = styled.replace(/⚠️/g, color.yellow("⚠"));

  return styled;
}
