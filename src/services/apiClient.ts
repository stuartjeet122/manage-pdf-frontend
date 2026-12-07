import axios from "axios";

export const apiClient = axios.create({
  baseURL: "/api/v1",
  withCredentials: false,
  timeout: 0,
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (axios.isCancel(error)) return Promise.reject(new Error("Operation cancelled."));
    const status = error?.response?.status;
    const data = error?.response?.data;

    if (data instanceof Blob) {
      try {
        const text = await data.text();
        return Promise.reject(new Error(text || `Request failed (${status ?? "unknown"}).`));
      } catch {
        return Promise.reject(new Error(`Request failed (${status ?? "unknown"}).`));
      }
    }

    const message = typeof data === "string"
      ? data
      : data?.message || data?.error || (status ? `Request failed (${status}).` : "Unable to reach the server.");
    return Promise.reject(new Error(message));
  },
);
