import { afterEach, describe, expect, it, vi } from "vitest";
import { apiClient } from "./apiClient";
import { endpointDiscovery } from "./endpointDiscovery";

describe("endpoint discovery", () => {
  afterEach(() => vi.restoreAllMocks());

  it.each([
    ["/general/merge-pdfs", "merge-pdfs"],
    ["/convert/img/pdf", "img-to-pdf"],
  ])("checks the backend key for %s", async (path, key) => {
    const get = vi.spyOn(apiClient, "get").mockResolvedValue({ data: { enabled: false } });
    expect(await endpointDiscovery.isAvailable(path)).toBe(false);
    expect(get).toHaveBeenCalledWith("/config/endpoint-enabled", expect.objectContaining({ params: { endpoint: key } }));
  });

  it("reports an unknown status when the server cannot be reached", async () => {
    vi.spyOn(apiClient, "get").mockRejectedValue(new Error("offline"));
    vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(await endpointDiscovery.isAvailable("/general/merge-pdfs")).toBeNull();
  });
});
