import apiClient from "./apiClient";

export const authService = {
  login: (email, password) => apiClient.post("/api/auth/login", { email, password }),
  revoke: (refreshToken) =>
    apiClient.post("/api/auth/revoke", { refreshToken }),
};
