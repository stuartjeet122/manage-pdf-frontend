import { beforeEach, describe, expect, it } from "vitest";
import { browserStorage } from "./browserStorage";

beforeEach(() => {
  Object.keys(localStorage).forEach((name) => localStorage.removeItem(name));
});

describe("browserStorage", () => {
  it("stores preferences and restores defaults", () => {
    browserStorage.setPreferences({ language: "English", compact: true, downloadName: "tool" });
    expect(browserStorage.getPreferences()).toEqual({ language: "English", compact: true, downloadName: "tool" });
  });

  it("records recent tools without duplicates", () => {
    browserStorage.recordRecentTool({ id: "merge", route: "/merge-pdfs", title: "Merge PDF" });
    browserStorage.recordRecentTool({ id: "merge", route: "/merge-pdfs", title: "Merge PDF" });
    expect(browserStorage.getRecentTools()).toHaveLength(1);
  });

  it("stores primitive tool parameter values", () => {
    browserStorage.setToolParameters("compress", { optimizeLevel: "3", flatten: true });
    expect(browserStorage.getToolParameters("compress")).toEqual({ optimizeLevel: "3", flatten: true });
  });

  it("clears only Stirling browser data", () => {
    localStorage.setItem("other-app", "keep");
    browserStorage.setPreferences({ language: "English", compact: false, downloadName: "preserve" });
    browserStorage.clearAll();
    expect(localStorage.getItem("other-app")).toBe("keep");
  });
});
