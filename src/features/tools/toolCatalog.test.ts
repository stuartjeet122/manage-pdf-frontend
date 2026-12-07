import { describe, expect, it } from "vitest";
import { serializeToolParameter } from "./toolCatalog";

describe("tool parameter serialization", () => {
  it("converts scale percentage to the backend's factor", () => {
    expect(serializeToolParameter("scale", "scaleFactor", 100)).toBe("1");
    expect(serializeToolParameter("scale", "scaleFactor", 50)).toBe("0.5");
    expect(serializeToolParameter("rotate", "angle", 90)).toBe("90");
  });
});
