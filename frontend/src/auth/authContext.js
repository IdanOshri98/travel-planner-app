import { createContext, useContext } from "react";

// Shape: { session, user, loading, configured, signIn, signUp, signOut }
export const AuthContext = createContext(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
