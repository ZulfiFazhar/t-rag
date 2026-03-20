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

const originalWarn = console.warn;
console.warn = (...args: any[]) => {
  const msg = args.map(String).join(" ");
  if (
    msg.includes("fake worker") ||
    msg.includes("Unsupported: field.type") ||
    msg.includes("NOT valid form element") ||
    msg.includes("Warning:")
  ) {
    return;
  }
  originalWarn.apply(console, args);
};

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
