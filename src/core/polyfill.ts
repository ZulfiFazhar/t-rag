// src/core/polyfill.ts

const _global = globalThis as any;

if (typeof _global.DOMMatrix === "undefined") {
  _global.DOMMatrix = class DOMMatrix {
    a = 1;
    b = 0;
    c = 0;
    d = 1;
    e = 0;
    f = 0;
  };
}

if (typeof _global.ImageData === "undefined") {
  _global.ImageData = class ImageData {};
}

if (typeof _global.Path2D === "undefined") {
  _global.Path2D = class Path2D {};
}

// --- TAMBAHAN BARU: Membungkam Console dari pdf2json ---
const originalWarn = console.warn;
console.warn = (...args: any[]) => {
  const msg = args.map(String).join(" ");
  // Jika pesan mengandung kata-kata spesifik dari pdf.js, abaikan (return)
  if (
    msg.includes("fake worker") ||
    msg.includes("Unsupported: field.type") ||
    msg.includes("NOT valid form element") ||
    msg.includes("Warning:")
  ) {
    return;
  }
  // Jika pesan normal, tampilkan seperti biasa
  originalWarn.apply(console, args);
};

// pdf.js kadang juga menggunakan console.log untuk warning-nya
const originalLog = console.log;
console.log = (...args: any[]) => {
  const msg = args.map(String).join(" ");
  if (
    msg.includes("fake worker") ||
    msg.includes("Unsupported: field.type") ||
    msg.includes("NOT valid form element")
  ) {
    return;
  }
  originalLog.apply(console, args);
};
