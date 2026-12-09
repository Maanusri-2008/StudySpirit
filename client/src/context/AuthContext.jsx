import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import api from "../lib/api.js";

const AuthContext = createContext(null);

function getStoredUser() {
  const storedUser = localStorage.getItem("studysprint_user");
  if (!storedUser) return null;

  try {
    return JSON.parse(storedUser);
  } catch {
    localStorage.removeItem("studysprint_user");
    return null;
  }
}

export function AuthProvider({ children }) {
  const location = useLocation();
  const [token, setToken] = useState(() => localStorage.getItem("studysprint_token"));
  const [user, setUser] = useState(getStoredUser);
  const [isLoading, setIsLoading] = useState(() => Boolean(localStorage.getItem("studysprint_token")));
  const [sessionError, setSessionError] = useState("");
  const [loginRedirect, setLoginRedirect] = useState(null);

  useEffect(() => {
    const storedToken = localStorage.getItem("studysprint_token");
    if (!storedToken) {
      setIsLoading(false);
      return undefined;
    }

    let active = true;
    api
      .get("/auth/me")
      .then(({ data }) => {
        if (!active) return;
        setUser(data.user);
        localStorage.setItem("studysprint_user", JSON.stringify(data.user));
      })
      .catch((error) => {
        if (!active) return;
        if (error.response?.status === 401) {
          localStorage.removeItem("studysprint_token");
          localStorage.removeItem("studysprint_user");
          setToken(null);
          setUser(null);
        } else {
          setSessionError(
            error.response?.data?.message ||
              "Your saved session could not be checked. Some actions may be unavailable."
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (location.pathname !== "/login") setLoginRedirect(null);
  }, [location.pathname]);

  function login(nextToken, nextUser, redirectTo) {
    localStorage.setItem("studysprint_token", nextToken);
    localStorage.setItem("studysprint_user", JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
    setSessionError("");
    setLoginRedirect(redirectTo);
  }

  function logout() {
    localStorage.removeItem("studysprint_token");
    localStorage.removeItem("studysprint_user");
    setToken(null);
    setUser(null);
    setSessionError("");
  }

  function updateUser(nextUser) {
    localStorage.setItem("studysprint_user", JSON.stringify(nextUser));
    setUser(nextUser);
  }

  const value = useMemo(
    () => ({ user, token, login, logout, updateUser, isLoading, sessionError, loginRedirect }),
    [user, token, isLoading, sessionError, loginRedirect]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
