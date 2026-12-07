import { afterEach, describe, expect, it, vi } from "vitest";
import { apiClient } from "./apiClient";
import { executeOperation } from "./jobClient";

afterEach(() => vi.restoreAllMocks());

describe("executeOperation", () => {
  it("polls a job returned as a JSON blob and downloads its result", async () => {
    const blob = new Blob(['{"jobId":"job-1"}'], { type: "application/json" });
    Object.defineProperty(blob, "text", { value: async () => '{"jobId":"job-1"}' });
    vi.spyOn(apiClient, "post").mockResolvedValue({ data: blob, headers: { "content-type": "application/json" } });
    const get = vi.spyOn(apiClient, "get")
      .mockResolvedValueOnce({ data: { status: "completed" } })
      .mockResolvedValueOnce({ data: new Blob(["pdf"]), headers: { "content-disposition": 'attachment; filename="result.pdf"' } });

    const result = await executeOperation("/test", new FormData());
    expect(get).toHaveBeenCalledTimes(2);
    expect(result.status.status).toBe("completed");
    expect(result.fileName).toBe("result.pdf");
    expect(result.blob).toBeInstanceOf(Blob);
  });

  it("returns text for an asynchronous text result", async () => {
    vi.spyOn(apiClient, "post").mockResolvedValue({ data: '{"jobId":"job-2"}', headers: { "content-type": "application/json" } });
    vi.spyOn(apiClient, "get")
      .mockResolvedValueOnce({ data: { status: "completed" } })
      .mockResolvedValueOnce({ data: "extracted text", headers: {} });

    const result = await executeOperation("/test", new FormData(), { responseType: "text" });
    expect(result.data).toBe("extracted text");
  });

  it("rejects JSON instead of presenting it as a downloadable file", async () => {
    vi.spyOn(apiClient, "post").mockResolvedValue({ data: '{"message":"unexpected"}', headers: { "content-type": "application/json" } });
    await expect(executeOperation("/test", new FormData())).rejects.toThrow("JSON instead of a downloadable file");
  });
});
