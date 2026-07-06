/**
 * DPKT-TRANSITARIO — API Client
 * Helper apiFetch + mapeadores snake_case → camelCase
 */

import type {
    AprovacaoStatus,
    Carga,
    Cliente,
    Contato,
    Documento,
    DocumentoDesembaraco,
    EventoTracking,
    Incoterm,
    ModoTransporte,
    Processo,
    StatusDocumento,
    StatusProcesso,
    TipoCarga,
    TipoContentor,
    TipoDocumento,
    TipoProcesso,
} from "../types/logistics";

import type { ManagedUser, UserRole } from "../contexts/auth-context";

// ─────────────────────────────────────────────
// Base URL
// ─────────────────────────────────────────────

export const API_BASE = "https://dpkttransitario.com/dpkt-ops/api";

// ─────────────────────────────────────────────
// Resposta genérica da API
// ─────────────────────────────────────────────

interface ApiResponse<T> {
  sucesso: boolean;
  mensagem?: string;
  dados: T;
}

interface ApiError {
  sucesso: false;
  erro: string;
  campos?: Record<string, string>;
}

// ─────────────────────────────────────────────
// apiFetch — helper tipado
// ─────────────────────────────────────────────

export class ApiRequestError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE}/${path}`;

  const res = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(options.headers ?? {}),
    },
    ...options,
  });

  // 204 No Content — sem corpo
  if (res.status === 204) return undefined as unknown as T;

  const json = await res.json();

  if (!res.ok) {
    const err = json as ApiError;
    throw new ApiRequestError(err.erro ?? "Erro desconhecido", res.status);
  }

  const body = json as ApiResponse<T>;
  return body.dados;
}

// ─────────────────────────────────────────────
// Tipos brutos da API (snake_case)
// ─────────────────────────────────────────────

/** Processo retornado pelo endpoint de lista */
export interface ApiProcessoList {
  id: string;
  numero: string;
  tipo: string;
  modo: string;
  status: string;
  urgente: 0 | 1;
  cliente_id: string;
  razao_social: string;
  nome_fantasia: string | null;
  origem_pais: string;
  origem_porto: string | null;
  destino_pais: string;
  destino_porto: string | null;
  fronteira: string | null;
  armador: string | null;
  eta: string | null;
  ata: string | null;
  bl: string | null;
  responsavel: string | null;
  aprovacao_status: string;
  created_at: string;
  updated_at: string;
  carga_descricao: string | null;
  quantidade: number | null;
  unidade: string | null;
  valor: number | null;
  moeda: string | null;
}

/** Processo retornado pelo endpoint de detalhe */
export interface ApiProcessoDetail extends ApiProcessoList {
  incoterm: string | null;
  origem_cidade: string | null;
  destino_cidade: string | null;
  fronteira: string | null;
  navio: string | null;
  voyage: string | null;
  agencia: string | null;
  etd: string | null;
  atd: string | null;
  atracacao_data: string | null;
  descarga_data: string | null;
  terminal_descarga: string | null;
  observacoes: string | null;
  nif: string | null;
  cliente_pais: string | null;
  carga: ApiCarga | null;
  documentos: ApiDocumento[];
  documentos_desembaraco: ApiDocDesembaraco[];
  eventos: ApiEvento[];
}

export interface ApiCarga {
  id?: string;
  processo_id?: string;
  descricao: string;
  ncm?: string | null;
  hs?: string | null;
  quantidade: number;
  unidade: string;
  peso_bruto_kg?: number | null;
  peso_liquido_kg?: number | null;
  volume_cbm?: number | null;
  containers?: string[];
  valor?: number | null;
  moeda?: string | null;
  tipo_carga?: string | null;
  tipo_contentor?: string | null;
}

export interface ApiDocumento {
  id: string;
  processo_id: string;
  tipo: string;
  numero: string;
  descricao: string | null;
  status: string;
  data_emissao: string | null;
  data_validade: string | null;
  data_recebimento: string | null;
  emitido_por: string | null;
  observacoes: string | null;
  arquivo: string | null;
}

export interface ApiDocDesembaraco {
  id: string;
  processo_id: string;
  nome: string;
  recebido: 0 | 1;
  data_recebimento: string | null;
  observacao: string | null;
}

export interface ApiEvento {
  id: string;
  processo_id: string;
  data: string;
  local: string;
  descricao: string;
  status: string;
  concluido: 0 | 1;
  created_at?: string;
}

export interface ApiCliente {
  id: string;
  razao_social: string;
  nome_fantasia: string | null;
  nif: string | null;
  tipo_cliente: string;
  pais: string;
  cidade: string | null;
  ativo: 0 | 1;
  created_at: string;
  total_processos?: number;
  contatos?: ApiContato[];
  processos?: Array<{ id: string; numero: string; tipo: string; status: string; updated_at: string }>;
}

export interface ApiContato {
  id?: string;
  cliente_id?: string;
  nome: string;
  cargo: string | null;
  email: string | null;
  telefone: string | null;
  whatsapp: string | null;
}

export interface ApiUtilizador {
  id: string;
  nome: string;
  username: string;
  email: string;
  role: string;
  avatar: string | null;
  bloqueado: 0 | 1;
  created_at: string;
  updated_at?: string;
}

// ─────────────────────────────────────────────
// Mapeadores snake_case → camelCase
// ─────────────────────────────────────────────

export function mapCargaFromApi(c: ApiCarga): Carga {
  return {
    descricao: c.descricao,
    ncm: c.ncm ?? undefined,
    hs: c.hs ?? undefined,
    quantidade: c.quantidade,
    unidade: c.unidade,
    pesobruto: c.peso_bruto_kg ?? undefined,
    pesolution: c.peso_liquido_kg ?? undefined,
    volumeCbm: c.volume_cbm ?? undefined,
    containers: c.containers ?? undefined,
    valor: c.valor ?? undefined,
    moeda: c.moeda ?? undefined,
    tipoCarga: (c.tipo_carga as TipoCarga) ?? undefined,
    tipoContentor: (c.tipo_contentor as TipoContentor) ?? undefined,
  };
}

export function mapDocumentoFromApi(d: ApiDocumento): Documento {
  return {
    id: d.id,
    processoId: d.processo_id,
    tipo: d.tipo as TipoDocumento,
    numero: d.numero,
    descricao: d.descricao ?? undefined,
    status: d.status as StatusDocumento,
    dataEmissao: d.data_emissao ?? undefined,
    dataValidade: d.data_validade ?? undefined,
    dataRecebimento: d.data_recebimento ?? undefined,
    emitidoPor: d.emitido_por ?? undefined,
    observacoes: d.observacoes ?? undefined,
    arquivo: d.arquivo ?? undefined,
  };
}

export function mapDocDesembaracoFromApi(d: ApiDocDesembaraco): DocumentoDesembaraco {
  return {
    id: d.id,
    nome: d.nome,
    recebido: Boolean(d.recebido),
    dataRecebimento: d.data_recebimento ?? undefined,
    observacao: d.observacao ?? undefined,
  };
}

export function mapEventoFromApi(e: ApiEvento): EventoTracking {
  return {
    id: e.id,
    data: e.data,
    local: e.local,
    descricao: e.descricao,
    status: e.status as StatusProcesso,
    concluido: Boolean(e.concluido),
  };
}

/** Mapeia processo do endpoint de lista (sem carga/eventos completos) */
export function mapProcessoFromApiList(p: ApiProcessoList): Processo {
  return {
    id: p.id,
    numero: p.numero,
    tipo: p.tipo as TipoProcesso,
    modo: p.modo as ModoTransporte,
    status: p.status as StatusProcesso,
    urgente: Boolean(p.urgente),
    clienteId: p.cliente_id,
    origem: { pais: p.origem_pais, porto: p.origem_porto ?? undefined },
    destino: { pais: p.destino_pais, porto: p.destino_porto ?? undefined },
    fronteira: (p as any).fronteira ?? undefined,
    armador: p.armador ?? undefined,
    eta: p.eta ?? undefined,
    ata: p.ata ?? undefined,
    bl: p.bl ?? undefined,
    responsavel: p.responsavel ?? undefined,
    aprovacaoStatus: (p.aprovacao_status as AprovacaoStatus) ?? "aprovado",
    createdAt: p.created_at,
    updatedAt: p.updated_at,
    carga: {
      descricao: p.carga_descricao ?? "",
      quantidade: p.quantidade ?? 0,
      unidade: p.unidade ?? "UN",
      valor: p.valor ?? undefined,
      moeda: p.moeda ?? undefined,
    },
    documentos: [],
    eventos: [],
  };
}

/** Mapeia processo do endpoint de detalhe (completo) */
export function mapProcessoFromApiDetail(p: ApiProcessoDetail): Processo {
  const base = mapProcessoFromApiList(p);
  return {
    ...base,
    incoterm: (p.incoterm as Incoterm) ?? undefined,
    origem: {
      pais: p.origem_pais,
      porto: p.origem_porto ?? undefined,
      cidade: p.origem_cidade ?? undefined,
    },
    destino: {
      pais: p.destino_pais,
      porto: p.destino_porto ?? undefined,
      cidade: p.destino_cidade ?? undefined,
    },
    fronteira: p.fronteira ?? undefined,
    navio: p.navio ?? undefined,
    voyage: p.voyage ?? undefined,
    agencia: p.agencia ?? undefined,
    etd: p.etd ?? undefined,
    atd: p.atd ?? undefined,
    atracacaoData: p.atracacao_data ?? undefined,
    descargaData: p.descarga_data ?? undefined,
    terminalDescarga: p.terminal_descarga ?? undefined,
    observacoes: p.observacoes ?? undefined,
    carga: p.carga ? mapCargaFromApi(p.carga) : base.carga,
    documentos: (p.documentos ?? []).map(mapDocumentoFromApi),
    documentosDesembaraco: Array.isArray(p.documentos_desembaraco) && p.documentos_desembaraco.length > 0
      ? p.documentos_desembaraco.map(mapDocDesembaracoFromApi)
      : undefined,
    eventos: (p.eventos ?? []).map(mapEventoFromApi),
  };
}

export function mapContatoFromApi(c: ApiContato): Contato {
  return {
    nome: c.nome,
    cargo: c.cargo ?? undefined,
    email: c.email ?? undefined,
    telefone: c.telefone ?? undefined,
    whatsapp: c.whatsapp ?? undefined,
  };
}

export function mapClienteFromApi(c: ApiCliente): Cliente {
  return {
    id: c.id,
    razaoSocial: c.razao_social,
    nomeFantasia: c.nome_fantasia ?? undefined,
    nif: c.nif ?? undefined,
    tipoCliente: c.tipo_cliente as Cliente["tipoCliente"],
    pais: c.pais,
    endereco: c.cidade ? { cidade: c.cidade, pais: c.pais } : undefined,
    contatos: (c.contatos ?? []).map(mapContatoFromApi),
    processos: c.processos?.map((p) => p.id) ?? undefined,
    ativo: Boolean(c.ativo),
    createdAt: c.created_at,
  };
}

export function mapUtilizadorFromApi(u: ApiUtilizador): ManagedUser {
  return {
    id: u.id,
    nome: u.nome,
    username: u.username,
    email: u.email,
    role: u.role as UserRole,
    avatar: u.avatar ?? undefined,
    bloqueado: Boolean(u.bloqueado),
    createdAt: u.created_at,
  };
}
