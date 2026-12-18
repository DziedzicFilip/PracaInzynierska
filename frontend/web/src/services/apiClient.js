import axios from "axios";

const apiClient = axios.create({
  baseURL: import.meta.env?.VITE_API_URL ?? "",
  headers: { "Content-Type": "application/json" },
});

apiClient.interceptors.request.use((config) => {
  const token = sessionStorage.getItem("accessToken");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let refreshRequest;

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const request = error.config;
    const refreshToken = sessionStorage.getItem("refreshToken");

    if (
      error.response?.status !== 401 ||
      !refreshToken ||
      request?._retry ||
      request?.url?.includes("/api/auth/")
    ) {
      if (error.response?.status === 401 && !request?.url?.includes("/api/auth/")) {
        sessionStorage.removeItem("accessToken");
        sessionStorage.removeItem("refreshToken");
        window.dispatchEvent(new Event("auth:expired"));
      }
      return Promise.reject(error);
    }

    request._retry = true;
    try {
      if (!refreshRequest) {
        refreshRequest = axios
          .post(`${apiClient.defaults.baseURL}/api/auth/refresh`, { refreshToken })
          .then(({ data }) => {
            sessionStorage.setItem("accessToken", data.accessToken);
            sessionStorage.setItem("refreshToken", data.refreshToken);
            return data.accessToken;
          })
          .finally(() => {
            refreshRequest = undefined;
          });
      }
      const token = await refreshRequest;
      request.headers.Authorization = `Bearer ${token}`;
      return apiClient(request);
    } catch (refreshError) {
      sessionStorage.removeItem("accessToken");
      sessionStorage.removeItem("refreshToken");
      window.dispatchEvent(new Event("auth:expired"));
      return Promise.reject(refreshError);
    }
  },
);

export default apiClient;
