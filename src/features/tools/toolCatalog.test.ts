import { describe, expect, it } from "vitest";
import { serializeToolParameter, toolCatalog } from "./toolCatalog";

describe("tool parameter serialization", () => {
  it("converts scale percentage to the backend's factor", () => {
    expect(serializeToolParameter("scale", "scaleFactor", 100)).toBe("1");
    expect(serializeToolParameter("scale", "scaleFactor", 50)).toBe("0.5");
    expect(serializeToolParameter("rotate", "angle", 90)).toBe("90");
  });

  it("sends the formats required by the PDF conversion endpoints", () => {
    for (const [id, format] of [["pdf-text", "txt"], ["pdf-word", "docx"], ["pdf-presentation", "pptx"]]) {
      expect(toolCatalog.find((tool) => tool.id === id)?.parameters?.find((parameter) => parameter.name === "outputFormat")?.defaultValue).toBe(format);
    }
  });
});
