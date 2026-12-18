export const LOGO_BASE = "./LLM-Chat-Logos/SVG/";

export const MODELS = [
  { name: "ChatGPT", file: "openai.svg" },
  { name: "Claude", file: "claude.svg" },
  { name: "Gemini", file: "gemini.svg" },
  { name: "DeepSeek", file: "deepseek.svg" },
  { name: "Grok", file: "grok.svg" },
  { name: "Qwen", file: "qwen.svg" },
  { name: "Mistral", file: "mistral.svg" },
  { name: "Kimi", file: "kimi.svg" },
  { name: "Gemma", file: "gemma.svg" },
  { name: "GLM", file: "glmv.svg" },
  { name: "MiniMax", file: "minimax.svg" },
  { name: "Command", file: "commanda.svg" },
  { name: "Doubao", file: "doubao.svg" },
  { name: "Hunyuan", file: "hunyuan.svg" },
  { name: "ERNIE", file: "wenxin.svg" },
  { name: "Spark", file: "spark.svg" },
  { name: "Nova", file: "nova.svg" }
];

const MODEL_IMAGES = new Map();

export function getModelEntry(model, onReady) {
  let entry = MODEL_IMAGES.get(model.file);
  if (!entry) {
    const img = new Image();
    img.decoding = "async";
    entry = { img, state: "loading", listeners: new Set() };
    img.addEventListener("load", () => {
      entry.state = "loaded";
      for (const cb of entry.listeners) cb();
      entry.listeners.clear();
    });
    img.addEventListener("error", () => {
      entry.state = "error";
      for (const cb of entry.listeners) cb();
      entry.listeners.clear();
    });
    img.src = `${LOGO_BASE}${model.file}`;
    img.decode?.().catch(() => {});
    MODEL_IMAGES.set(model.file, entry);
  }
  if (entry.state === "loading" && onReady) {
    entry.listeners.add(onReady);
  }
  return entry;
}

export function preloadModels() {
  for (let i = 0; i < MODELS.length; i++) {
    getModelEntry(MODELS[i]);
  }
}