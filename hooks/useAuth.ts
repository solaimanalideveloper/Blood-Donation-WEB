"use client";

import { useContext } from "react";
import {
  AuthContext,
  type AuthState,
  type User,
  type UserRole,
} from "../lib/auth-context";

export type { AuthState, User, UserRole };

export function useAuth(): AuthState {
  const auth = useContext(AuthContext);
  if (!auth) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return auth;
}
