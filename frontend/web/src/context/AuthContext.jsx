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
  return import.meta.env.DEV && localStorage.getItem(PREVIEW_ACCESS_KEY) === "true";
}

function readUser() {
  try {
    return JSON.parse(localStorage.getItem("currentUser") || "null");
  } catch {
    localStorage.removeItem("currentUser");
    return null;
  }
}

export function AuthProvider({ children }) {
  const [previewAccess, setPreviewAccess] = useState(isPreviewAccessEnabled);
  const [user, setUser] = useState(() => (
    isPreviewAccessEnabled() ? previewUser : readUser()
  ));
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    const handleExpired = () => {
      setUser(null);
      setPreviewAccess(false);
      localStorage.removeItem("currentUser");
      localStorage.removeItem(PREVIEW_ACCESS_KEY);
      window.location.assign("/login");
    };
    window.addEventListener("auth:expired", handleExpired);
    setInitializing(false);
    return () => window.removeEventListener("auth:expired", handleExpired);
  }, []);

  const login = async (email, password) => {
    const { data } = await authService.login(email, password);
    localStorage.removeItem(PREVIEW_ACCESS_KEY);
    localStorage.setItem("accessToken", data.accessToken);
    localStorage.setItem("refreshToken", data.refreshToken);
    const nextUser = {
      userName: data.userName,
      email: data.email,
      roles: data.roles || [],
    };
    localStorage.setItem("currentUser", JSON.stringify(nextUser));
    setPreviewAccess(false);
    setUser(nextUser);
  };

  const enterPreview = () => {
    if (!import.meta.env.DEV) return;
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    localStorage.setItem(PREVIEW_ACCESS_KEY, "true");
    localStorage.setItem("currentUser", JSON.stringify(previewUser));
    setPreviewAccess(true);
    setUser(previewUser);
  };

  const logout = async () => {
    const refreshToken = localStorage.getItem("refreshToken");
    try {
      if (refreshToken) await authService.revoke(refreshToken);
    } finally {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("refreshToken");
      localStorage.removeItem("currentUser");
      localStorage.removeItem(PREVIEW_ACCESS_KEY);
      setPreviewAccess(false);
      setUser(null);
    }
  };

  const value = useMemo(
    () => ({
      user,
      initializing,
      isAuthenticated: Boolean(previewAccess || (user && localStorage.getItem("accessToken"))),
      login,
      enterPreview,
      logout,
    }),
    [user, initializing, previewAccess],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
