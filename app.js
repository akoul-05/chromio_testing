const paletteContainer = document.querySelector("#palette");
const regenBtn = document.querySelector("#regen-btn");
const copyBtn = document.querySelector("#copy-btn");
const exportBtn = document.querySelector("#export-btn");
const statusEl = document.querySelector("#status");
const canvas = document.querySelector("#paint-area");
const brushSizeInput = document.querySelector("#brush-size");
const clearCanvasBtn = document.querySelector("#clear-canvas");
const downloadCanvasBtn = document.querySelector("#download-canvas");
const activeColorEl = document.querySelector("#active-color");

const PALETTE_SIZE = 6;
let palette = [];
let selectedIndex = 0;
let selectedColor = null;

const ctx = canvas.getContext("2d");
let isDrawing = false;
let lastPoint = { x: 0, y: 0 };

const randomHex = () => {
  const value = Math.floor(Math.random() * 0xffffff);
  return `#${value.toString(16).padStart(6, "0").toUpperCase()}`;
};

const setStatus = (message) => {
  statusEl.textContent = message;
};

const buildSwatch = (color, index) => {
  const swatch = document.createElement("article");
  swatch.className = "swatch";
  swatch.dataset.index = index;
  if (index === selectedIndex) {
    swatch.classList.add("active");
  }

  const chip = document.createElement("div");
  chip.className = "color-chip";
  chip.style.backgroundColor = color.hex;
  chip.title = "Click to set brush color";
  chip.addEventListener("click", () => setActiveColor(index));

  const body = document.createElement("div");
  body.className = "swatch-body";

  const topRow = document.createElement("div");
  topRow.className = "swatch-top";

  const hex = document.createElement("span");
  hex.className = "hex";
  hex.textContent = color.hex;

  const pill = document.createElement("span");
  pill.className = "pill";
  pill.textContent = color.locked ? "Locked" : "Unlocked";

  topRow.append(hex, pill);

  const actions = document.createElement("div");
  actions.className = "swatch-actions";

  const lockBtn = document.createElement("button");
  lockBtn.className = `lock-btn${color.locked ? " locked" : ""}`;
  lockBtn.textContent = color.locked ? "Unlock" : "Lock";
  lockBtn.addEventListener("click", () => toggleLock(index));

  const copyBtn = document.createElement("button");
  copyBtn.textContent = "Copy";
  copyBtn.addEventListener("click", () => copyColor(color.hex));

  actions.append(lockBtn, copyBtn);

  body.append(topRow, actions);
  swatch.append(chip, body);
  return swatch;
};

const renderPalette = () => {
  paletteContainer.innerHTML = "";
  palette.forEach((color, index) => {
    paletteContainer.appendChild(buildSwatch(color, index));
  });
};

const generatePalette = (respectLocks = false) => {
  palette = palette.map((entry) => {
    if (respectLocks && entry.locked) return entry;
    return { ...entry, hex: randomHex() };
  });
  renderPalette();
  if (palette[selectedIndex]) {
    setActiveColor(selectedIndex, { skipRender: true });
  }
  setStatus(respectLocks ? "Regenerated unlocked colors." : "Generated new palette.");
};

const toggleLock = (index) => {
  palette[index].locked = !palette[index].locked;
  renderPalette();
  setStatus(palette[index].locked ? "Color locked." : "Color unlocked.");
};

const copyColor = async (hex) => {
  try {
    await navigator.clipboard.writeText(hex);
    setStatus(`Copied ${hex} to clipboard.`);
  } catch (err) {
    setStatus("Clipboard access is blocked. Please allow clipboard permissions.");
  }
};

const copyPalette = async () => {
  const text = palette.map((c) => c.hex).join("\n");
  try {
    await navigator.clipboard.writeText(text);
    setStatus("Copied palette to clipboard.");
  } catch (err) {
    setStatus("Clipboard access is blocked. Please allow clipboard permissions.");
  }
};

const exportPalette = () => {
  const payload = {
    exportedAt: new Date().toISOString(),
    colors: palette.map((c) => ({ hex: c.hex, locked: c.locked })),
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `palette-${Date.now()}.json`;
  link.click();
  URL.revokeObjectURL(url);
  setStatus("Exported palette to JSON file.");
};

const setActiveColor = (index, options = {}) => {
  if (!palette[index]) return;
  selectedIndex = index;
  selectedColor = palette[index].hex;
  activeColorEl.textContent = selectedColor;
  if (!options.skipRender) {
    renderPalette();
  }
  setStatus(`Brush set to ${selectedColor}.`);
};

const getCanvasPoint = (event) => {
  const rect = canvas.getBoundingClientRect();
  return {
    x: event.clientX - rect.left,
    y: event.clientY - rect.top,
  };
};

const drawLine = (x, y) => {
  ctx.strokeStyle = selectedColor || "#ffffff";
  ctx.lineWidth = Number(brushSizeInput.value);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(lastPoint.x, lastPoint.y);
  ctx.lineTo(x, y);
  ctx.stroke();
  lastPoint = { x, y };
};

const handlePointerDown = (event) => {
  isDrawing = true;
  lastPoint = getCanvasPoint(event);
  drawLine(lastPoint.x, lastPoint.y);
};

const handlePointerMove = (event) => {
  if (!isDrawing) return;
  const point = getCanvasPoint(event);
  drawLine(point.x, point.y);
};

const stopDrawing = () => {
  isDrawing = false;
};

const clearCanvas = () => {
  const rect = canvas.getBoundingClientRect();
  ctx.clearRect(0, 0, rect.width, rect.height);
  ctx.fillStyle = "#0b1220";
  ctx.fillRect(0, 0, rect.width, rect.height);
  setStatus("Canvas cleared.");
};

const downloadCanvas = () => {
  const dataUrl = canvas.toDataURL("image/png");
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = "palette-sketch.png";
  link.click();
  setStatus("Downloaded canvas as PNG.");
};

const setupCanvasSizing = () => {
  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    const ratio = window.devicePixelRatio || 1;
    canvas.width = rect.width * ratio;
    canvas.height = rect.height * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    clearCanvas();
  };
  resize();
  window.addEventListener("resize", resize);
};

const init = () => {
  palette = Array.from({ length: PALETTE_SIZE }, () => ({
    hex: randomHex(),
    locked: false,
  }));
  renderPalette();
  setActiveColor(0, { skipRender: true });
  setupCanvasSizing();
  canvas.addEventListener("pointerdown", handlePointerDown);
  canvas.addEventListener("pointermove", handlePointerMove);
  window.addEventListener("pointerup", stopDrawing);
  canvas.addEventListener("pointerleave", stopDrawing);
};

regenBtn.addEventListener("click", () => generatePalette(true));
copyBtn.addEventListener("click", copyPalette);
exportBtn.addEventListener("click", exportPalette);
brushSizeInput.addEventListener("input", () => setStatus(`Brush size: ${brushSizeInput.value}px.`));
clearCanvasBtn.addEventListener("click", clearCanvas);
downloadCanvasBtn.addEventListener("click", downloadCanvas);

init();

