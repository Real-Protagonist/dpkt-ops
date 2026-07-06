/**
 * DPKT-TRANSITARIO — Contexto de Processos
 */

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type {
    AprovacaoStatus,
    DashboardStats,
    ModoTransporte,
    Processo,
    StatusProcesso,
    TipoCarga,
    TipoContentor,
    TipoProcesso,
} from "../types/logistics";
import { DOCUMENTOS_DESEMBARACO_TEMPLATE } from "../types/logistics";

import {
    apiFetch,
    ApiProcessoList,
    mapProcessoFromApiList,
} from "../constants/api";

// ─────────────────────────────────────────────
// Transições de Estado Permitidas
// ─────────────────────────────────────────────

export const STATUS_TRANSITIONS: Record<StatusProcesso, StatusProcesso[]> = {
  aguardando_embarque:    ["em_transito", "cancelado"],
  em_transito:            ["aguardando_chegada", "problema"],
  aguardando_chegada:     ["em_desembaraco", "problema"],
  em_desembaraco:         ["aguardando_entrega", "problema"],
  aguardando_entrega:     ["entregue", "problema"],
  problema:               ["em_transito", "em_desembaraco", "aguardando_entrega", "cancelado"],
  entregue:               [],
  concluido:              [],
  cancelado:              [],
  // Trânsito — não usados no fluxo padrão
  aguardando_legalizacao: [],
  aguardando_navio:       [],
  submissao_agt:          [],
  legalizacao:            [],
  atracacao_navio:        [],
  descarga_navio:         [],
};

const TRANSITO_TRANSITIONS: Record<StatusProcesso, StatusProcesso[]> = {
  // ── Novo fluxo de Trânsito ──────────────────────────────────────
  aguardando_embarque:    ["aguardando_legalizacao", "cancelado"],
  aguardando_legalizacao: ["aguardando_navio", "problema", "cancelado"],
  aguardando_navio:       ["submissao_agt", "problema"],
  submissao_agt:          ["em_desembaraco", "problema"],
  em_desembaraco:         ["em_transito", "problema"],
  em_transito:            ["entregue", "problema"],
  entregue:               ["concluido"],
  concluido:              [],
  cancelado:              [],
  problema:               ["aguardando_legalizacao", "aguardando_navio", "submissao_agt",
                           "em_desembaraco", "em_transito", "cancelado"],
  // ── Legados (compatibilidade com dados existentes) ──────────────
  legalizacao:            ["aguardando_legalizacao", "aguardando_navio", "problema"],
  atracacao_navio:        ["aguardando_navio", "submissao_agt", "problema"],
  descarga_navio:         ["submissao_agt", "em_desembaraco", "problema"],
  // ── Não usados no trânsito ───────────────────────────────────────
  aguardando_chegada:     [],
  aguardando_entrega:     [],
};

export function getStatusTransitions(processo: Processo): StatusProcesso[] {
  const map = processo.tipo === "transito" ? TRANSITO_TRANSITIONS : STATUS_TRANSITIONS;
  return map[processo.status] ?? [];
}

/**
 * Retorna as transições permitidas filtrando pelo papel do utilizador.
 * Restrições do fluxo Trânsito:
 *   em_desembaraco → em_transito : terminal, supervisor, admin
 *   em_transito → entregue       : fronteira, supervisor, admin
 *   entregue → concluido         : supervisor, admin
 * Recuperação de problema: sem restrições de papel.
 */
export function getStatusTransitionsForRole(
  processo: Processo,
  role?: string
): StatusProcesso[] {
  const transitions = getStatusTransitions(processo);

  if (processo.tipo === "transito") {
    // Fronteira: apenas em_transito → entregue no fluxo trânsito
    if (role === "fronteira") {
      return processo.status === "em_transito" ? ["entregue"] : [];
    }
    // Ao recuperar de problema, qualquer papel autorizado pode retroceder
    if (processo.status === "problema") return transitions;

    // em_desembaraco → em_transito: terminal (só com todos os docs completos), supervisor, admin
    if (processo.status === "em_desembaraco") {
      if (role === "terminal") {
        const docs = processo.documentosDesembaraco ?? [];
        const allComplete = docs.length > 0 && docs.every((d) => d.recebido);
        return allComplete ? ["em_transito"] : [];
      }
      if (role !== "supervisor" && role !== "admin") {
        return transitions.filter((s) => s === "problema");
      }
    }
    // em_transito → entregue: fronteira, supervisor, admin (terminal e operador excluídos)
    if (processo.status === "em_transito") {
      if (role === "terminal" || role === "operador") {
        return transitions.filter((s) => s !== "entregue");
      }
    }
    // entregue → concluido: supervisor, admin
    if (processo.status === "entregue") {
      if (role !== "supervisor" && role !== "admin") return [];
    }
    return transitions;
  }

  // Fluxo não-trânsito: fronteira só pode marcar em_transito → entregue
  if (role === "fronteira") {
    return processo.status === "em_transito" ? ["entregue"] : [];
  }
  return transitions;
}

export function isProcessoAtivo(p: Processo): boolean {
  if (p.status === "cancelado" || p.status === "concluido") return false;
  // Para processos não-trânsito, "entregue" é o estado final
  if (p.status === "entregue" && p.tipo !== "transito") return false;
  return true;
}

/** Processo visível no fluxo operacional — aprovado ou sem fluxo de aprovação */
export function isProcessoAprovado(p: Processo): boolean {
  return !p.aprovacaoStatus || p.aprovacaoStatus === "aprovado";
}

// ─────────────────────────────────────────────
// Dados para novo processo
// ─────────────────────────────────────────────

export interface TransitoData {
  atracacaoData?: string;
  descargaData?: string;
  terminalDescarga?: string;
}

export interface NovoProcessoData {
  tipo: TipoProcesso;
  modo: ModoTransporte;
  clienteId: string;
  origemPais: string;
  origemCidade: string;
  destinoPais: string;
  destinoCidade: string;
  bl?: string;
  agencia?: string;
  fronteira?: string;
  cargaDescricao: string;
  cargaQuantidade: number;
  cargaUnidade: string;
  tipoCarga: TipoCarga;
  tipoContentor?: TipoContentor;
  urgente: boolean;
  eta?: string;
  observacoes?: string;
}

const TIPO_PREFIX: Record<TipoProcesso, string> = {
  importacao: "IMP",
  exportacao: "EXP",
  transito: "TRN",
  cabotagem: "CAB",
};

// ─────────────────────────────────────────────
// Contexto
// ─────────────────────────────────────────────

interface ProcessosContextValue {
  processos: Processo[];
  processosAtivos: Processo[];
  processosParaAprovar: Processo[];
  processosAguardandoAprovacaoCount: number;
  isLoading: boolean;
  error: string | null;
  refreshProcessos: () => Promise<void>;
  updateStatus: (id: string, newStatus: StatusProcesso, observacao?: string, transitoData?: TransitoData, utilizadorId?: string) => Promise<void>;
  toggleDocumentoDesembaraco: (processoId: string, documentoId: string) => Promise<void>;
  getDashboardStats: () => DashboardStats;
  getProcessoById: (id: string) => Processo | undefined;
  // Admin / Supervisor
  addProcesso: (data: NovoProcessoData, aprovacaoStatus: AprovacaoStatus, submittedBy: string, utilizadorId?: string) => Promise<string>;
  editProcesso: (id: string, data: Partial<NovoProcessoData>) => Promise<void>;
  submitForApproval: (id: string, submittedBy: string) => Promise<void>;
  approveProcesso: (id: string, nota?: string) => Promise<void>;
  rejectProcesso: (id: string, nota: string) => Promise<void>;
}

const ProcessosContext = createContext<ProcessosContextValue | null>(null);

export function ProcessosProvider({ children }: { children: React.ReactNode }) {
  const [processos, setProcessos] = useState<Processo[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // ── Carregar todos os processos ────────────

  const fetchProcessos = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const raw = await apiFetch<ApiProcessoList[]>("processos");
      setProcessos(raw.map(mapProcessoFromApiList));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao carregar processos.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProcessos();
  }, [fetchProcessos]);

  // ── Actualizar status ───────────────────────

  const updateStatus = useCallback(
    async (
      id: string,
      newStatus: StatusProcesso,
      observacao?: string,
      transitoData?: TransitoData,
      utilizadorId?: string
    ): Promise<void> => {
      const agora = new Date().toISOString().slice(0, 10);

      // Optimistic update
      setProcessos((prev) =>
        prev.map((p) => {
          if (p.id !== id) return p;
          return {
            ...p,
            status: newStatus,
            urgente: newStatus === "problema" ? true : p.urgente,
            updatedAt: agora,
            ...(transitoData?.atracacaoData && { atracacaoData: transitoData.atracacaoData }),
            ...(transitoData?.descargaData && { descargaData: transitoData.descargaData }),
            ...(transitoData?.terminalDescarga && { terminalDescarga: transitoData.terminalDescarga }),
            // Gerar checklist de desembaraço se ainda não existir
            ...(newStatus === "em_desembaraco" && !p.documentosDesembaraco && {
              documentosDesembaraco: DOCUMENTOS_DESEMBARACO_TEMPLATE.map((d) => ({
                ...d,
                recebido: false,
              })),
            }),
          };
        })
      );

      // Persistir na API e obter documentosDesembaraco reais do servidor
      const result = await apiFetch<{
        id: string;
        status_anterior: string;
        status_novo: string;
        documentos_desembaraco?: Array<{
          id: string;
          nome: string;
          recebido: number | boolean;
          data_recebimento?: string | null;
          observacao?: string | null;
        }>;
      }>(`processos/${id}`, {
        method: "PATCH",
        body: JSON.stringify({
          status: newStatus,
          observacao,
          utilizador_id: utilizadorId,
          ...(transitoData?.atracacaoData && { atracacao_data: transitoData.atracacaoData }),
          ...(transitoData?.descargaData && { descarga_data: transitoData.descargaData }),
          ...(transitoData?.terminalDescarga && { terminal_descarga: transitoData.terminalDescarga }),
        }),
      });

      // Substituir checklist optimista pelos dados reais retornados pelo backend
      if (result?.documentos_desembaraco?.length) {
        setProcessos((prev) =>
          prev.map((p) => {
            if (p.id !== id) return p;
            return {
              ...p,
              documentosDesembaraco: result.documentos_desembaraco!.map((d) => ({
                id: d.id,
                nome: d.nome,
                recebido: Boolean(d.recebido),
                dataRecebimento: d.data_recebimento ?? undefined,
                observacao: d.observacao ?? undefined,
              })),
            };
          })
        );
      }
    },
    []
  );

  // ── Toggle documento de desembaraço ────────

  const toggleDocumentoDesembaraco = useCallback(
    async (processoId: string, documentoId: string): Promise<void> => {
      const agora = new Date().toISOString().slice(0, 10);

      // Optimistic update
      setProcessos((prev) =>
        prev.map((p) => {
          if (p.id !== processoId || !p.documentosDesembaraco) return p;
          return {
            ...p,
            updatedAt: agora,
            documentosDesembaraco: p.documentosDesembaraco.map((d) => {
              if (d.id !== documentoId) return d;
              const novoRecebido = !d.recebido;
              return {
                ...d,
                recebido: novoRecebido,
                dataRecebimento: novoRecebido ? agora : undefined,
              };
            }),
          };
        })
      );

      // Persistir na API
      await apiFetch(`desembaraco/${processoId}/${documentoId}`, { method: "PATCH" });
    },
    []
  );

  // ── Adicionar novo processo ─────────────────

  const addProcesso = useCallback(
    async (
      data: NovoProcessoData,
      aprovacaoStatus: AprovacaoStatus,
      submittedBy: string,
      utilizadorId?: string
    ): Promise<string> => {
      const ano = new Date().getFullYear();
      const seq = String(Date.now()).slice(-4);
      const numero = `DPKT-${TIPO_PREFIX[data.tipo]}-${ano}-${seq}`;

      const result = await apiFetch<{ id: string }>("processos", {
        method: "POST",
        body: JSON.stringify({
          numero,
          tipo: data.tipo,
          modo: data.modo,
          status: "aguardando_embarque",
          cliente_id: data.clienteId,
          incoterm: "FOB",
          origem_pais: data.origemPais,
          origem_cidade: data.origemCidade,
          destino_pais: data.destinoPais,
          destino_cidade: data.destinoCidade,
          bl: data.bl,
          agencia: data.agencia,
          fronteira: data.fronteira,
          eta: data.eta,
          responsavel: submittedBy,
          observacoes: data.observacoes,
          urgente: data.urgente ? 1 : 0,
          aprovacao_status: aprovacaoStatus,
          submitted_by: submittedBy,
          utilizador_id: utilizadorId,
          carga: {
            descricao: data.cargaDescricao,
            quantidade: data.cargaQuantidade,
            unidade: data.cargaUnidade,
            tipo_carga: data.tipoCarga,
            tipo_contentor: data.tipoContentor,
          },
        }),
      });

      await fetchProcessos();
      return result.id;
    },
    [fetchProcessos]
  );
  // ── Submeter para aprovação ─────────────────

  const editProcesso = useCallback(
    async (id: string, data: Partial<NovoProcessoData>): Promise<void> => {
      // Optimistic update local
      setProcessos((prev) =>
        prev.map((p) => {
          if (p.id !== id) return p;
          return {
            ...p,
            tipo:    data.tipo    ?? p.tipo,
            modo:    data.modo    ?? p.modo,
            bl:      data.bl      ?? p.bl,
            agencia: data.agencia ?? p.agencia,
            fronteira: data.fronteira ?? p.fronteira,
            urgente: data.urgente ?? p.urgente,
            eta:     data.eta     ?? p.eta,
            observacoes: data.observacoes ?? p.observacoes,
            origem: {
              ...p.origem,
              pais:   data.origemPais   ?? p.origem.pais,
              cidade: data.origemCidade ?? p.origem.cidade,
            },
            destino: {
              ...p.destino,
              pais:   data.destinoPais   ?? p.destino.pais,
              cidade: data.destinoCidade ?? p.destino.cidade,
            },
            carga: {
              ...p.carga,
              descricao:    data.cargaDescricao  ?? p.carga.descricao,
              quantidade:   data.cargaQuantidade ?? p.carga.quantidade,
              unidade:      data.cargaUnidade    ?? p.carga.unidade,
              tipoCarga:    data.tipoCarga       ?? p.carga.tipoCarga,
              tipoContentor: data.tipoContentor  ?? p.carga.tipoContentor,
            },
            updatedAt: new Date().toISOString().slice(0, 10),
          };
        })
      );

      // Persistir na API
      await apiFetch(`processos/${id}`, {
        method: "PUT",
        body: JSON.stringify({
          tipo:           data.tipo,
          modo:           data.modo,
          cliente_id:     data.clienteId,
          origem_pais:    data.origemPais,
          origem_cidade:  data.origemCidade,
          destino_pais:   data.destinoPais,
          destino_cidade: data.destinoCidade,
          bl:             data.bl,
          agencia:        data.agencia,
          urgente:        data.urgente ? 1 : 0,
          eta:            data.eta,
          observacoes:    data.observacoes,
          carga: {
            descricao:     data.cargaDescricao,
            quantidade:    data.cargaQuantidade,
            unidade:       data.cargaUnidade,
            tipo_carga:    data.tipoCarga,
            tipo_contentor: data.tipoContentor,
          },
        }),
      });
    },
    []
  );

  const submitForApproval = useCallback(
    async (id: string, submittedBy: string): Promise<void> => {
      setProcessos((prev) =>
        prev.map((p) =>
          p.id === id
            ? { ...p, aprovacaoStatus: "pendente_aprovacao", submittedBy }
            : p
        )
      );
      await apiFetch(`processos/${id}`, {
        method: "PUT",
        body: JSON.stringify({ aprovacao_status: "pendente_aprovacao", submitted_by: submittedBy }),
      });
    },
    []
  );

  // ── Aprovar processo ───────────────────────

  const approveProcesso = useCallback(
    async (id: string, nota?: string): Promise<void> => {
      const agora = new Date().toISOString().slice(0, 10);
      setProcessos((prev) =>
        prev.map((p) =>
          p.id === id
            ? { ...p, aprovacaoStatus: "aprovado", aprovacaoNota: nota, updatedAt: agora }
            : p
        )
      );
      await apiFetch(`processos/${id}`, {
        method: "PUT",
        body: JSON.stringify({ aprovacao_status: "aprovado", aprovacao_nota: nota }),
      });
    },
    []
  );

  // ── Rejeitar processo ──────────────────────

  const rejectProcesso = useCallback(
    async (id: string, nota: string): Promise<void> => {
      const agora = new Date().toISOString().slice(0, 10);
      setProcessos((prev) =>
        prev.map((p) =>
          p.id === id
            ? { ...p, aprovacaoStatus: "rejeitado", aprovacaoNota: nota, updatedAt: agora }
            : p
        )
      );
      await apiFetch(`processos/${id}`, {
        method: "PUT",
        body: JSON.stringify({ aprovacao_status: "rejeitado", aprovacao_nota: nota }),
      });
    },
    []
  );

  // ── Derivados ─────────────────────────────

  // Só processos aprovados (ou sem fluxo de aprovação) contam como activos
  const processosAtivos = processos.filter(
    (p) => isProcessoAtivo(p) && isProcessoAprovado(p)
  );

  const processosParaAprovar = processos.filter(
    (p) => p.aprovacaoStatus === "pendente_aprovacao"
  );

  const processosAguardandoAprovacaoCount = processosParaAprovar.length;

  const getDashboardStats = useCallback((): DashboardStats => {
    // Apenas processos aprovados entram nas estatísticas
    const ativos = processos.filter((p) => isProcessoAtivo(p) && isProcessoAprovado(p));
    const hoje = new Date().toISOString().slice(0, 10);
    return {
      totalAtivos: ativos.length,
      emTransito: processos.filter((p) => p.status === "em_transito").length,
      emDesembaraco: processos.filter((p) => p.status === "em_desembaraco").length,
      entreguesHoje: processos.filter((p) => p.status === "entregue" && p.updatedAt === hoje).length,
      urgentes: ativos.filter((p) => p.urgente || p.status === "problema").length,
      problemasAtivos: ativos.filter((p) => p.status === "problema").length,
      processosSemanais: processos.length,
    };
  }, [processos]);

  const getProcessoById = useCallback(
    (id: string) => processos.find((p) => p.id === id),
    [processos]
  );

  return (
    <ProcessosContext.Provider
      value={{
        processos,
        processosAtivos,
        processosParaAprovar,
        processosAguardandoAprovacaoCount,
        isLoading,
        error,
        refreshProcessos: fetchProcessos,
        updateStatus,
        toggleDocumentoDesembaraco,
        getDashboardStats,
        getProcessoById,
        addProcesso,
        editProcesso,
        submitForApproval,
        approveProcesso,
        rejectProcesso,
      }}
    >
      {children}
    </ProcessosContext.Provider>
  );
}

export function useProcessos(): ProcessosContextValue {
  const ctx = useContext(ProcessosContext);
  if (!ctx) {
    throw new Error("useProcessos deve ser usado dentro de <ProcessosProvider>");
  }
  return ctx;
}
