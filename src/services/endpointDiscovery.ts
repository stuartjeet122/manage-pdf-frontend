import { apiClient } from "./apiClient";

export type EndpointAvailability = Record<string, boolean>;

export const endpointDiscovery = {
  async isAvailable(endpoint: string): Promise<boolean | null> {
    const parts = endpoint.split("/").filter(Boolean);
    const key = parts[0] === "convert" && parts.length > 2 ? `${parts[1]}-to-${parts[2]}` : parts[1] ?? endpoint;
    try {
      const response = await apiClient.get("/config/endpoint-enabled", {
        params: { endpoint: key },
        suppressErrorToast: true,
      } as never);
      return response.data?.enabled === true || response.data === true;
    } catch (error) {
      console.warn("Unable to check whether the operation is enabled:", error);
      return null;
    }
  },

  async getAvailableEndpoints(): Promise<EndpointAvailability> {
    try {
      const response = await apiClient.get("/config/endpoints-availability", { suppressErrorToast: true } as never);
      if (Array.isArray(response.data)) {
        return Object.fromEntries(response.data.map((item: unknown) => {
          if (typeof item === "string") return [item, true];
          if (typeof item === "object" && item !== null) {
            const record = item as Record<string, unknown>;
            const endpoint = record.endpoint ?? record.path ?? record.url;
            return [String(endpoint), record.enabled !== false];
          }
          return [String(item), false];
        }));
      }
      if (typeof response.data === "object" && response.data !== null) {
        return response.data as EndpointAvailability;
      }
      return {};
    } catch {
      return {};
    }
  },
};
