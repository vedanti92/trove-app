import { useCallback, useEffect, useState } from "react";
import { getCurrentUser } from "../services/authService";

export default function useAuth() {
  const [token, setToken] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  // Restore and validate saved session
  useEffect(() => {
    async function restoreSession() {
      const savedToken = localStorage.getItem("trove-token");

      if (!savedToken) {
        setAuthLoading(false);
        return;
      }

      try {
        const response = await getCurrentUser(savedToken);

        if (!response.ok) {
          throw new Error("Session expired");
        }

        setToken(savedToken);
      } catch {
        localStorage.removeItem("trove-token");
      } finally {
        setAuthLoading(false);
      }
    }

    restoreSession();
  }, []);

  // Handle successful login or registration
  const handleAuthSuccess = useCallback((accessToken) => {
    localStorage.setItem("trove-token", accessToken);
    setToken(accessToken);
  }, []);

  // Handle logout
  const handleLogout = useCallback(() => {
    localStorage.removeItem("trove-token");
    setToken(null);
  }, []);

  return {
    token,
    authLoading,
    handleAuthSuccess,
    handleLogout,
  };
}
