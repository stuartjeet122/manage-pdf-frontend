const PREFIX = "stirling-pdf";

export type DownloadNameMode = "preserve" | "tool";

export type ClientPreferences = {
  language: string;
  compact: boolean;
  downloadName: DownloadNameMode;
  theme: "light" | "dark";
};

export type RecentTool = {
  id: string;
  route: string;
  title: string;
  usedAt: number;
};

export type RecentFile = {
  name: string;
  size: number;
  type: string;
  lastUsedAt: number;
};

const DEFAULT_PREFERENCES: ClientPreferences = {
  language: "English",
  compact: false,
  downloadName: "preserve",
  theme: "light",
};

function key(name: string) {
  return `${PREFIX}:${name}`;
}

export const browserStorage = {
  getPreferences(): ClientPreferences {
    const stored = readRecord(key("preferences"));
    return {
      language: typeof stored.language === "string" ? stored.language : DEFAULT_PREFERENCES.language,
      compact: typeof stored.compact === "boolean" ? stored.compact : DEFAULT_PREFERENCES.compact,
      downloadName: stored.downloadName === "tool" ? "tool" : "preserve",
      theme: stored.theme === "dark" ? "dark" : "light",
    };
  },

  setPreferences(preferences: ClientPreferences) {
    writeRecord(key("preferences"), preferences);
  },

  getRecentTools(limit = 8): RecentTool[] {
    const value = readArray(key("recent-tools"));
    return value
      .filter(isRecentTool)
      .sort((left, right) => right.usedAt - left.usedAt)
      .slice(0, limit);
  },

  recordRecentTool(tool: Omit<RecentTool, "usedAt">) {
    const recent = this.getRecentTools(20).filter((item) => item.id !== tool.id);
    recent.unshift({ ...tool, usedAt: Date.now() });
    writeRecord(key("recent-tools"), recent.slice(0, 20));
  },

  getToolParameters(toolId: string): Record<string, string | number | boolean> {
    const value = readRecord(key(`tool-parameters:${toolId}`));
    return Object.fromEntries(
      Object.entries(value).filter(([, entry]) =>
        typeof entry === "string" || typeof entry === "number" || typeof entry === "boolean",
      ),
    ) as Record<string, string | number | boolean>;
  },

  setToolParameters(toolId: string, parameters: Record<string, string | number | boolean>) {
    writeRecord(key(`tool-parameters:${toolId}`), parameters);
  },

  getRecentFiles(limit = 10): RecentFile[] {
    const value = readArray(key("recent-files"));
    return value
      .filter(isRecentFile)
      .sort((left, right) => right.lastUsedAt - left.lastUsedAt)
      .slice(0, limit);
  },

  recordRecentFiles(files: File[]) {
    const existing = this.getRecentFiles(20);
    const now = Date.now();
    const next = [...files.map((file) => ({ name: file.name, size: file.size, type: file.type, lastUsedAt: now })), ...existing]
      .filter((item, index, all) => all.findIndex((candidate) => candidate.name === item.name && candidate.size === item.size) === index)
      .slice(0, 20);
    writeRecord(key("recent-files"), next);
  },

  clearAll() {
    Object.keys(localStorage)
      .filter((name) => name.startsWith(PREFIX))
      .forEach((name) => localStorage.removeItem(name));
  },

  getItem<T>(name: string): T | null {
    try {
      const value = localStorage.getItem(key(name));
      return value ? JSON.parse(value) as T : null;
    } catch {
      return null;
    }
  },

  setItem(name: string, value: unknown) {
    if (Array.isArray(value) && value.some((item) => item instanceof File)) throw new Error("Files cannot be saved in browser preferences.");
    localStorage.setItem(key(name), JSON.stringify(value));
  },
};

function readRecord(storageKey: string): Record<string, unknown> {
  try {
    const value = localStorage.getItem(storageKey);
    if (!value) return {};
    const parsed: unknown = JSON.parse(value);
    return isRecord(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function readArray(storageKey: string): unknown[] {
  try {
    const value = localStorage.getItem(storageKey);
    if (!value) return [];
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeRecord(storageKey: string, value: unknown) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(value));
  } catch {
    // Storage can be unavailable or full; processing continues in memory.
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isRecentTool(value: unknown): value is RecentTool {
  if (!isRecord(value)) return false;
  return typeof value.id === "string" && typeof value.route === "string" && typeof value.title === "string" && typeof value.usedAt === "number";
}

function isRecentFile(value: unknown): value is RecentFile {
  if (!isRecord(value)) return false;
  return typeof value.name === "string" && typeof value.size === "number" && typeof value.type === "string" && typeof value.lastUsedAt === "number";
}
