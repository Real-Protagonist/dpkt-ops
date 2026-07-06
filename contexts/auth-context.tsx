/**
 * DPKT-TRANSITARIO — Contexto de Autenticação
 */

import React, { createContext, useCallback, useContext, useState } from "react";
import { apiFetch, ApiRequestError, ApiUtilizador, mapUtilizadorFromApi } from "../constants/api";

// ─────────────────────────────────────────────
// Tipos
// ─────────────────────────────────────────────

export type UserRole = "admin" | "operador" | "supervisor" | "terminal" | "fronteira";

export interface AuthUser {
  id: string;
  nome: string;
  username: string;
  email: string;
  role: UserRole;
  avatar?: string;
}

/** Utilizador completo para gestão (inclui estado e data de criação) */
export interface ManagedUser extends AuthUser {
  bloqueado: boolean;
  createdAt: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => void;
  deleteAccount: () => Promise<void>;
  clearError: () => void;
  // Gestão de utilizadores (admin)
  users: ManagedUser[];
  usersLoading: boolean;
  loadUsers: () => Promise<void>;
  addUser: (data: Omit<ManagedUser, "id" | "createdAt"> & { password: string }) => Promise<void>;
  toggleBlockUser: (userId: string) => Promise<void>;
}

// ─────────────────────────────────────────────
// Contexto
// ─────────────────────────────────────────────

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);

  // ── Login ──────────────────────────────────

  const login = useCallback(
    async (username: string, password: string): Promise<boolean> => {
      setIsLoading(true);
      setError(null);
      try {
        const data = await apiFetch<{
          id: string; nome: string; username: string; email: string;
          role: string; avatar: string | null;
        }>("login", {
          method: "POST",
          body: JSON.stringify({ username: username.trim(), senha: password }),
        });
        setUser({
          id: data.id,
          nome: data.nome,
          username: data.username,
          email: data.email,
          role: data.role as UserRole,
          avatar: data.avatar ?? undefined,
        });
        setIsLoading(false);
        return true;
      } catch (err) {
        const msg = err instanceof ApiRequestError
          ? err.message
          : "Erro de ligação ao servidor. Verifique a sua ligação.";
        setError(msg);
        setIsLoading(false);
        return false;
      }
    },
    []
  );

  const logout = useCallback(() => {
    setUser(null);
    setError(null);
    setUsers([]);
  }, []);

  const deleteAccount = useCallback(async (): Promise<void> => {
    if (!user) return;
    await apiFetch(`utilizadores/${user.id}`, { method: "DELETE" });
    setUser(null);
    setError(null);
    setUsers([]);
  }, [user]);

  const clearError = useCallback(() => setError(null), []);

  // ── Carregar lista de utilizadores ─────────

  const loadUsers = useCallback(async () => {
    setUsersLoading(true);
    try {
      const raw = await apiFetch<ApiUtilizador[]>("utilizadores");
      setUsers(raw.map(mapUtilizadorFromApi));
    } catch {
      // Silenciar — admin verá lista vazia
    } finally {
      setUsersLoading(false);
    }
  }, []);

  // ── Adicionar utilizador ────────────────────

  const addUser = useCallback(
    async (data: Omit<ManagedUser, "id" | "createdAt"> & { password: string }): Promise<void> => {
      const result = await apiFetch<{ id: string }>("utilizadores", {
        method: "POST",
        body: JSON.stringify({
          nome: data.nome,
          username: data.username,
          email: data.email,
          senha: data.password,
          role: data.role,
          avatar: data.avatar ?? data.nome.slice(0, 2).toUpperCase(),
        }),
      });
      const novoUser: ManagedUser = {
        id: result.id,
        nome: data.nome,
        username: data.username,
        email: data.email,
        role: data.role,
        avatar: data.avatar ?? data.nome.slice(0, 2).toUpperCase(),
        bloqueado: false,
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setUsers((prev) => [...prev, novoUser]);
    },
    []
  );

  // ── Bloquear / Desbloquear ──────────────────

  const toggleBlockUser = useCallback(async (userId: string): Promise<void> => {
    // Optimistic update
    setUsers((prev) =>
      prev.map((u) => u.id === userId ? { ...u, bloqueado: !u.bloqueado } : u)
    );
    try {
      await apiFetch<{ bloqueado: boolean }>(`utilizadores/${userId}`, { method: "PATCH" });
    } catch {
      // Reverter em caso de erro
      setUsers((prev) =>
        prev.map((u) => u.id === userId ? { ...u, bloqueado: !u.bloqueado } : u)
      );
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: user !== null,
        isLoading,
        error,
        login,
        logout,
        deleteAccount,
        clearError,
        users,
        usersLoading,
        loadUsers,
        addUser,
        toggleBlockUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth deve ser usado dentro de <AuthProvider>");
  }
  return ctx;
}

// Helpers
export const ROLE_LABELS: Record<UserRole, string> = {
  admin: "Administrador",
  operador: "Operador",
  supervisor: "Supervisor",
  terminal: "Operador Terminal",
  fronteira: "Func. da Fronteira",
};
