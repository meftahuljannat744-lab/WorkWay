import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { setUnauthorizedHandler, tokenStore } from "../api/client";
import { authApi, profileApi, type User } from "../api/services";

type AuthState = {
  user: User | null;
  loading: boolean;
  photoUrl: string | null;
  login: (email: string, password: string, remember: boolean) => Promise<User>;
  loginWithGoogle: (credential: string) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  refreshPhoto: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(Boolean(tokenStore.get()));
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);

  const clearSession = useCallback(() => {
    tokenStore.clear();
    setUser(null);
    setPhotoUrl((old) => {
      if (old) URL.revokeObjectURL(old);
      return null;
    });
  }, []);

  const refreshPhoto = useCallback(async () => {
    try {
      // Only ask for the image when the profile says there is one (avoids a 404 in the console).
      const profile = await profileApi.get();
      if (!profile.has_profile_photo) {
        setPhotoUrl(null);
        return;
      }
      const blob = await profileApi.photo();
      const url = URL.createObjectURL(blob);
      setPhotoUrl((old) => {
        if (old) URL.revokeObjectURL(old);
        return url;
      });
    } catch {
      setPhotoUrl(null); // 404 = no photo uploaded
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const { user: me } = await authApi.me();
    setUser((old) => ({ ...(old || {}), ...me }) as User);
  }, []);

  // Restore the session when the app loads.
  useEffect(() => {
    setUnauthorizedHandler(clearSession);
    if (!tokenStore.get()) return;
    authApi
      .me()
      .then(({ user: me }) => {
        setUser(me);
        if (me.role === "USER") refreshPhoto();
      })
      .catch(clearSession)
      .finally(() => setLoading(false));
  }, [clearSession, refreshPhoto]);

  const login = useCallback(async (email: string, password: string, remember: boolean) => {
    const result = await authApi.login(email, password, remember);
    tokenStore.set(result.token, remember);
    setUser(result.user);
    if (result.user.role === "USER") refreshPhoto();
    return result.user;
  }, [refreshPhoto]);

  const loginWithGoogle = useCallback(async (credential: string) => {
    const result = await authApi.google(credential);
    tokenStore.set(result.token, true);
    setUser(result.user);
    if (result.user.role === "USER") refreshPhoto();
    return result.user;
  }, [refreshPhoto]);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // The session may already be gone; log out locally anyway.
    }
    clearSession();
  }, [clearSession]);

  const value = useMemo(
    () => ({ user, loading, photoUrl, login, loginWithGoogle, logout, refreshUser, refreshPhoto }),
    [user, loading, photoUrl, login, loginWithGoogle, logout, refreshUser, refreshPhoto]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
