import axios from "axios";
import { apiClient } from "./apiClient";

export type JobStatus = {
  jobId: string;
  status: "queued" | "running" | "completed" | "failed" | "cancelled";
  progress?: number;
  message?: string;
};

export type JobResult = {
  status: JobStatus;
  blob?: Blob;
  data?: unknown;
  fileName?: string;
};

export async function executeOperation(
  endpoint: string,
  formData: FormData,
  options: {
    signal?: AbortSignal;
    responseType?: "blob" | "text";
    onProgress?: (progress: number, message?: string) => void;
  } = {},
): Promise<JobResult> {
  try {
    const response = await apiClient.post(endpoint, formData, {
      signal: options.signal,
      responseType: options.responseType ?? "blob",
      headers: { "Content-Type": "multipart/form-data" },
      params: { async: true },
      onUploadProgress: (event) => {
        if (event.total) options.onProgress?.(Math.min(90, Math.round((event.loaded / event.total) * 90)), "Uploading files");
      },
    });

    const contentType = typeof response.headers["content-type"] === "string" ? response.headers["content-type"] : "";
    if (contentType.includes("application/json") || (response.data instanceof Object && !(response.data instanceof Blob))) {
      let data: unknown = response.data;
      if (data instanceof Blob) data = await data.text();
      if (typeof data === "string") {
        try {
          data = JSON.parse(data) as unknown;
        } catch {
          throw new Error("The server returned invalid JSON.");
        }
      }
      const jobId = typeof data === "object" && data !== null
        ? (data as Record<string, unknown>).jobId ?? (data as Record<string, unknown>).id
        : undefined;
      if (typeof jobId === "string") return pollJob(jobId, options.signal, options.onProgress, options.responseType);
      if (options.responseType === "text") {
        options.onProgress?.(100, "Complete");
        return { status: { jobId: "sync", status: "completed", progress: 100 }, data: typeof response.data === "string" ? response.data : JSON.stringify(data, null, 2) };
      }
      throw new Error("The server returned JSON instead of a downloadable file.");
    }

    if (options.responseType === "text" || contentType.includes("text/")) {
      options.onProgress?.(100, "Complete");
      return { status: { jobId: "sync", status: "completed", progress: 100 }, data: response.data };
    }

    const blob = response.data instanceof Blob ? response.data : new Blob([response.data]);
    options.onProgress?.(100, "Complete");
    return {
      status: { jobId: "sync", status: "completed", progress: 100 },
      blob,
      fileName: fileNameFromHeaders(response.headers["content-disposition"]),
    };
  } catch (error) {
    if (axios.isCancel(error) || options.signal?.aborted) throw new Error("Operation cancelled.");
    throw error;
  }
}

export async function pollJob(
  jobId: string,
  signal?: AbortSignal,
  onProgress?: (progress: number, message?: string) => void,
  responseType?: "blob" | "text",
): Promise<JobResult> {
  while (!signal?.aborted) {
    const response = await apiClient.get(`/general/job/${encodeURIComponent(jobId)}`, { signal, suppressErrorToast: true } as never);
    const data = response.data as Record<string, unknown>;
    const rawStatus = String(data.status ?? data.state ?? "running").toLowerCase();
    const status: JobStatus["status"] = rawStatus.includes("complete") || rawStatus.includes("success")
      ? "completed"
      : rawStatus.includes("fail") || rawStatus.includes("error")
        ? "failed"
        : rawStatus.includes("cancel")
          ? "cancelled"
          : rawStatus.includes("queue")
            ? "queued"
            : "running";
    const progress = typeof data.progress === "number" ? data.progress : undefined;
    if (progress !== undefined) onProgress?.(progress, typeof data.message === "string" ? data.message : undefined);

    if (status === "failed") throw new Error(typeof data.message === "string" ? data.message : "Processing job failed.");
    if (status === "cancelled") throw new Error("Operation cancelled.");
    if (status === "completed") {
      const resultResponse = await apiClient.get(`/general/job/${encodeURIComponent(jobId)}/result`, { signal, responseType: responseType ?? "blob" });
      onProgress?.(100, "Complete");
      if (responseType === "text") {
        return { status: { jobId, status: "completed", progress: 100 }, data: resultResponse.data };
      }
      return {
        status: { jobId, status: "completed", progress: 100 },
        blob: resultResponse.data instanceof Blob ? resultResponse.data : new Blob([resultResponse.data]),
        fileName: fileNameFromHeaders(resultResponse.headers["content-disposition"]),
      };
    }

    await wait(700, signal);
  }

  throw new Error("Operation cancelled.");
}

export async function cancelJob(jobId: string) {
  await apiClient.post(`/general/job/${encodeURIComponent(jobId)}/cancel`, undefined, { suppressErrorToast: true } as never);
}

function wait(milliseconds: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) { reject(new Error("Operation cancelled.")); return; }
    const abort = () => {
      window.clearTimeout(timeout);
      reject(new Error("Operation cancelled."));
    };
    const timeout = window.setTimeout(() => {
      signal?.removeEventListener("abort", abort);
      resolve();
    }, milliseconds);
    signal?.addEventListener("abort", abort, { once: true });
  });
}

function fileNameFromHeaders(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const match = /filename(?:\*=UTF-8''|=)?(?:"([^"]+)"|([^;]+))/i.exec(value);
  const name = (match?.[1] ?? match?.[2] ?? "").trim();
  try { return decodeURIComponent(name); } catch { return name; }
}
