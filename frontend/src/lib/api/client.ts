import axios, { type AxiosResponse } from "axios";
import { getApiBaseUrl } from "./config";

export const apiClient = axios.create({
  baseURL: getApiBaseUrl(),
  headers: { "Content-Type": "application/json" },
  // Sends the httpOnly auth cookie with every request (backend CORS must allow credentials).
  withCredentials: true,
});

/**
 * Express answers errors with 4xx/5xx + { success:false, message, errors? }, which axios throws on.
 * Convert every failure into a normal response with that same shape so services and callers can
 * simply check `res.success` instead of wrapping each call in try/catch.
 */
apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (!axios.isAxiosError(error)) return Promise.reject(error);

    const response = error.response;
    const body = response?.data as
      | { success?: boolean; message?: string; errors?: Record<string, string> }
      | undefined;

    const data =
      body && typeof body === "object" && typeof body.success === "boolean"
        ? body
        : {
            success: false,
            message: response
              ? `Request failed (${response.status})`
              : "Cannot reach the server. Is the backend running?",
          };

    return Promise.resolve({
      ...(response ?? { status: 0, statusText: "", headers: {}, config: error.config }),
      data,
    } as AxiosResponse);
  }
);
