import { afterEach, describe, expect, it, vi } from "vitest";
import { apiClient } from "./apiClient";
import { executeOperation, pollJob } from "./jobClient";

afterEach(() => vi.restoreAllMocks());

describe("executeOperation", () => {
  it("polls a job returned as a JSON blob and downloads its result", async () => {
    const blob = new Blob(['{"jobId":"job-1"}'], { type: "application/json" });
    Object.defineProperty(blob, "text", { value: async () => '{"jobId":"job-1"}' });
    vi.spyOn(apiClient, "post").mockResolvedValue({ data: blob, headers: { "content-type": "application/json" } });
    const get = vi.spyOn(apiClient, "get")
      .mockResolvedValueOnce({ data: { jobId: "job-1", complete: true, error: null } })
      .mockResolvedValueOnce({ data: new Blob(["pdf"]), headers: { "content-disposition": 'attachment; filename="result.pdf"' } });

    const result = await executeOperation("/test", new FormData());
    expect(get).toHaveBeenCalledTimes(2);
    expect(result.status.status).toBe("completed");
    expect(result.fileName).toBe("result.pdf");
    expect(result.blob).toBeInstanceOf(Blob);
  });

  describe("pollJob", () => {
    it("waits for queued jobs and then downloads the completed result", async () => {
      vi.useFakeTimers();
      try {
        const progress = vi.fn();
        const get = vi.spyOn(apiClient, "get")
          .mockResolvedValueOnce({ data: { jobResult: { jobId: "job-1", complete: false, error: null }, queueInfo: { inQueue: true, position: 1 } } })
          .mockResolvedValueOnce({ data: { jobId: "job-1", complete: true, error: null } })
          .mockResolvedValueOnce({ data: new Blob(["pdf"]), headers: {} });

        const result = pollJob("job-1", undefined, progress);
        await vi.advanceTimersByTimeAsync(700);
        expect((await result).blob).toBeInstanceOf(Blob);
        expect(get).toHaveBeenCalledTimes(3);
        expect(progress).toHaveBeenCalledWith(90, "Waiting in queue");
      } finally {
        vi.useRealTimers();
      }
    });

    it("reports backend job errors instead of polling forever", async () => {
      const get = vi.spyOn(apiClient, "get").mockResolvedValue({ data: { complete: true, error: "Conversion failed" } });
      await expect(pollJob("job-1")).rejects.toThrow("Conversion failed");
      expect(get).toHaveBeenCalledOnce();
    });

    it("does not treat a failed completed job as successful", async () => {
      vi.spyOn(apiClient, "get").mockResolvedValue({ data: { complete: true, status: "failed", message: "Failed" } });
      await expect(pollJob("job-1")).rejects.toThrow("Failed");
    });

    it("rejects malformed job status responses", async () => {
      vi.spyOn(apiClient, "get").mockResolvedValue({ data: {} });
      await expect(pollJob("job-1")).rejects.toThrow("invalid job status");
    });

    it("rejects multi-file job metadata rather than downloading it as a file", async () => {
      vi.spyOn(apiClient, "get")
        .mockResolvedValueOnce({ data: { complete: true } })
        .mockResolvedValueOnce({ data: new Blob(['{"hasMultipleFiles":true}'], { type: "application/json" }), headers: { "content-type": "application/json" } });
      await expect(pollJob("job-1")).rejects.toThrow("multi-file");
    });
  });

  it("returns text for an asynchronous text result", async () => {
    vi.spyOn(apiClient, "post").mockResolvedValue({ data: '{"jobId":"job-2"}', headers: { "content-type": "application/json" } });
    vi.spyOn(apiClient, "get")
      .mockResolvedValueOnce({ data: { status: "completed" } })
      .mockResolvedValueOnce({ data: "extracted text", headers: { "content-disposition": 'attachment; filename="result.txt"' } });

    const result = await executeOperation("/test", new FormData(), { responseType: "text" });
    expect(result.data).toBe("extracted text");
    expect(result.fileName).toBe("result.txt");
  });

  it("rejects JSON instead of presenting it as a downloadable file", async () => {
    vi.spyOn(apiClient, "post").mockResolvedValue({ data: '{"message":"unexpected"}', headers: { "content-type": "application/json" } });
    await expect(executeOperation("/test", new FormData())).rejects.toThrow("JSON instead of a downloadable file");
  });

  it("can request synchronous results for archive-producing operations", async () => {
    const post = vi.spyOn(apiClient, "post").mockResolvedValue({ data: new Blob(["zip"], { type: "application/zip" }), headers: {} });
    await executeOperation("/test", new FormData(), { async: false });
    expect(post).toHaveBeenCalledWith("/test", expect.any(FormData), expect.objectContaining({ params: { async: false } }));
  });

  it("preserves text-typed downloadable files as blobs when a file was requested", async () => {
    const blob = new Blob(["<p>result</p>"], { type: "text/html" });
    vi.spyOn(apiClient, "post").mockResolvedValue({ data: blob, headers: { "content-type": "text/html" } });
    expect((await executeOperation("/test", new FormData())).blob).toBe(blob);
  });

  it("cancels the server job when polling is aborted", async () => {
    const controller = new AbortController();
    vi.spyOn(apiClient, "post").mockResolvedValue({ data: '{"jobId":"job-1"}', headers: { "content-type": "application/json" } });
    vi.spyOn(apiClient, "get").mockImplementation(async () => {
      controller.abort();
      throw new Error("aborted");
    });
    const cancel = vi.spyOn(apiClient, "delete").mockResolvedValue({ data: {} });
    await expect(executeOperation("/test", new FormData(), { signal: controller.signal })).rejects.toThrow("cancelled on the server");
    expect(cancel).toHaveBeenCalledWith("/general/job/job-1", expect.any(Object));
  });

  it("reports failed server cancellation", async () => {
    const controller = new AbortController();
    vi.spyOn(apiClient, "post").mockResolvedValue({ data: '{"jobId":"job-1"}', headers: { "content-type": "application/json" } });
    vi.spyOn(apiClient, "get").mockImplementation(async () => { controller.abort(); throw new Error("aborted"); });
    vi.spyOn(apiClient, "delete").mockRejectedValue(new Error("not permitted"));
    await expect(executeOperation("/test", new FormData(), { signal: controller.signal })).rejects.toThrow("Could not cancel the server job: not permitted");
  });
});
