/**
 * DPKT-TRANSITARIO — Contexto de Clientes
 */

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { ApiCliente, apiFetch, mapClienteFromApi } from "../constants/api";
import type { Cliente } from "../types/logistics";

// ─────────────────────────────────────────────
// Tipos de dados para criar / actualizar
// ─────────────────────────────────────────────

export interface NovoClienteData {
  razaoSocial: string;
  nomeFantasia?: string;
  nif?: string;
  tipoCliente: "importador" | "exportador" | "ambos" | "agente";
  pais: string;
  cidade?: string;
  contatos?: Array<{
    nome: string;
    cargo?: string;
    email?: string;
    telefone?: string;
    whatsapp?: string;
  }>;
}

// ─────────────────────────────────────────────
// Interface do contexto
// ─────────────────────────────────────────────

interface ClientesContextValue {
  clientes: Cliente[];
  isLoading: boolean;
  error: string | null;
  refreshClientes: () => Promise<void>;
  createCliente: (data: NovoClienteData) => Promise<string>;
  updateCliente: (id: string, data: Partial<NovoClienteData>) => Promise<void>;
}

const ClientesContext = createContext<ClientesContextValue | null>(null);

// ─────────────────────────────────────────────
// Provider
// ─────────────────────────────────────────────

export function ClientesProvider({ children }: { children: React.ReactNode }) {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchClientes = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const raw = await apiFetch<ApiCliente[]>("clientes");
      setClientes(raw.map(mapClienteFromApi));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao carregar clientes.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchClientes();
  }, [fetchClientes]);

  // ── Criar cliente ───────────────────────

  const createCliente = useCallback(
    async (data: NovoClienteData): Promise<string> => {
      const result = await apiFetch<{ id: string }>("clientes", {
        method: "POST",
        body: JSON.stringify({
          razao_social: data.razaoSocial,
          nome_fantasia: data.nomeFantasia,
          nif: data.nif,
          tipo_cliente: data.tipoCliente,
          pais: data.pais,
          cidade: data.cidade,
          contatos: (data.contatos ?? []).map((c) => ({
            nome: c.nome,
            cargo: c.cargo,
            email: c.email,
            telefone: c.telefone,
            whatsapp: c.whatsapp,
          })),
        }),
      });
      await fetchClientes();
      return result.id;
    },
    [fetchClientes]
  );

  // ── Actualizar cliente ───────────────────

  const updateCliente = useCallback(
    async (id: string, data: Partial<NovoClienteData>): Promise<void> => {
      await apiFetch(`clientes/${id}`, {
        method: "PUT",
        body: JSON.stringify({
          razao_social: data.razaoSocial,
          nome_fantasia: data.nomeFantasia,
          nif: data.nif,
          tipo_cliente: data.tipoCliente,
          pais: data.pais,
          cidade: data.cidade,
        }),
      });
      await fetchClientes();
    },
    [fetchClientes]
  );

  return (
    <ClientesContext.Provider
      value={{
        clientes,
        isLoading,
        error,
        refreshClientes: fetchClientes,
        createCliente,
        updateCliente,
      }}
    >
      {children}
    </ClientesContext.Provider>
  );
}

export function useClientes(): ClientesContextValue {
  const ctx = useContext(ClientesContext);
  if (!ctx) {
    throw new Error("useClientes deve ser usado dentro de <ClientesProvider>");
  }
  return ctx;
}
