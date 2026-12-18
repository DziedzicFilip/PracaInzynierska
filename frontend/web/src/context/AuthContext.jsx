import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { authService } from "../services/authService";

const AuthContext = createContext(null);
const PREVIEW_ACCESS_KEY = "previewAccess";
const previewUser = {
  userName: "Podgląd lokalny",
  email: "",
  roles: ["Administrator"],
};

function isPreviewAccessEnabled() {
  return Boolean(import.meta.env?.DEV) && sessionStorage.getItem(PREVIEW_ACCESS_KEY) === "true";
}

function readUser() {
  try {
    return JSON.parse(sessionStorage.getItem("currentUser") || "null");
  } catch {
    sessionStorage.removeItem("currentUser");
    return null;
  }
}

function clearLegacyLocalStorage() {
  localStorage.removeItem("accessToken");
  localStorage.removeItem("refreshToken");
  localStorage.removeItem("currentUser");
  localStorage.removeItem(PREVIEW_ACCESS_KEY);
}

export function AuthProvider({ children }) {
  const [previewAccess, setPreviewAccess] = useState(isPreviewAccessEnabled);
  const [user, setUser] = useState(() => (
    isPreviewAccessEnabled() ? previewUser : readUser()
  ));
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    clearLegacyLocalStorage();
    const handleExpired = () => {
      setUser(null);
      setPreviewAccess(false);
      sessionStorage.removeItem("currentUser");
      sessionStorage.removeItem(PREVIEW_ACCESS_KEY);
      window.location.assign("/login");
    };
    window.addEventListener("auth:expired", handleExpired);
    setInitializing(false);
    return () => window.removeEventListener("auth:expired", handleExpired);
  }, []);

  const login = async (email, password) => {
    const { data } = await authService.login(email, password);
    sessionStorage.removeItem(PREVIEW_ACCESS_KEY);
    sessionStorage.setItem("accessToken", data.accessToken);
    sessionStorage.setItem("refreshToken", data.refreshToken);
    const nextUser = {
      userName: data.userName,
      email: data.email,
      roles: data.roles || [],
    };
    sessionStorage.setItem("currentUser", JSON.stringify(nextUser));
    setPreviewAccess(false);
    setUser(nextUser);
  };

  const enterPreview = () => {
    if (!import.meta.env?.DEV) return;
    sessionStorage.removeItem("accessToken");
    sessionStorage.removeItem("refreshToken");
    sessionStorage.setItem(PREVIEW_ACCESS_KEY, "true");
    sessionStorage.setItem("currentUser", JSON.stringify(previewUser));
    setPreviewAccess(true);
    setUser(previewUser);
  };

  const logout = async () => {
    const refreshToken = sessionStorage.getItem("refreshToken");
    try {
      if (refreshToken) await authService.revoke(refreshToken);
    } finally {
      sessionStorage.removeItem("accessToken");
      sessionStorage.removeItem("refreshToken");
      sessionStorage.removeItem("currentUser");
      sessionStorage.removeItem(PREVIEW_ACCESS_KEY);
      clearLegacyLocalStorage();
      setPreviewAccess(false);
      setUser(null);
    }
  };

  const value = useMemo(
    () => ({
      user,
      initializing,
      isAuthenticated: Boolean(previewAccess || (user && sessionStorage.getItem("accessToken"))),
      login,
      enterPreview,
      logout,
    }),
    [user, initializing, previewAccess],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
