/**
 * DPKT-TRANSITARIO — Contexto de Notificações
 *
 * Polling a cada 30 s contra GET /api/notificacoes.
 * Expõe:
 *   - notificacoes       lista completa (últimas 50)
 *   - naoLidas           contagem de não lidas
 *   - marcarTodasLidas() marca todas como lidas no servidor
 *   - marcarLida(id)     marca uma como lida no servidor
 */

import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useRef,
    useState,
} from "react";
import { apiFetch } from "../constants/api";
import { useAuth } from "./auth-context";

// ── Tipo ─────────────────────────────────────────────────

export interface Notificacao {
  id: string;
  processo_id: string | null;
  processo_numero: string | null;
  tipo: string;
  mensagem: string;
  lida: 0 | 1;
  created_at: string;
}

interface ApiNotificacoesResponse {
  notificacoes: Notificacao[];
  nao_lidas: number;
}

interface NotificacoesContextValue {
  notificacoes: Notificacao[];
  naoLidas: number;
  marcarTodasLidas: () => Promise<void>;
  marcarLida: (id: string) => Promise<void>;
}

const NotificacoesContext = createContext<NotificacoesContextValue | null>(null);

export function NotificacoesProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [notificacoes, setNotificacoes] = useState<Notificacao[]>([]);
  const [naoLidas, setNaoLidas] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchNotificacoes = useCallback(async () => {
    if (!user?.id) return;
    try {
      const data = await apiFetch<ApiNotificacoesResponse>(
        `notificacoes?utilizador_id=${user.id}&todas=1`
      );
      setNotificacoes(data.notificacoes ?? []);
      setNaoLidas(data.nao_lidas ?? 0);
    } catch {
      // Silencioso — tabela pode ainda não ter sido migrada
    }
  }, [user?.id]);

  // Polling a cada 30 segundos
  useEffect(() => {
    if (!user?.id) return;

    fetchNotificacoes();

    intervalRef.current = setInterval(fetchNotificacoes, 30_000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [user?.id, fetchNotificacoes]);

  const marcarTodasLidas = useCallback(async () => {
    if (!user?.id) return;
    try {
      await apiFetch("notificacoes/marcar-lidas", {
        method: "PATCH",
        body: JSON.stringify({ utilizador_id: user.id }),
      });
      setNotificacoes((prev) => prev.map((n) => ({ ...n, lida: 1 as const })));
      setNaoLidas(0);
    } catch {
      // ignorar
    }
  }, [user?.id]);

  const marcarLida = useCallback(
    async (notifId: string) => {
      if (!user?.id) return;
      try {
        await apiFetch(`notificacoes/${notifId}`, {
          method: "PATCH",
          body: JSON.stringify({ utilizador_id: user.id }),
        });
        setNotificacoes((prev) =>
          prev.map((n) => (n.id === notifId ? { ...n, lida: 1 as const } : n))
        );
        setNaoLidas((prev) => Math.max(0, prev - 1));
      } catch {
        // ignorar
      }
    },
    [user?.id]
  );

  return (
    <NotificacoesContext.Provider value={{ notificacoes, naoLidas, marcarTodasLidas, marcarLida }}>
      {children}
    </NotificacoesContext.Provider>
  );
}

export function useNotificacoes(): NotificacoesContextValue {
  const ctx = useContext(NotificacoesContext);
  if (!ctx) throw new Error("useNotificacoes must be used inside NotificacoesProvider");
  return ctx;
}
