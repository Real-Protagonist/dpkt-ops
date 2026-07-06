/**
 * DPKT-TRANSITARIO — Tipos do Domínio Logístico
 */

// ─────────────────────────────────────────────
// Enums / Union Types
// ─────────────────────────────────────────────

export type ModoTransporte = "maritimo" | "aereo" | "rodoviario" | "multimodal";
export type TipoProcesso = "importacao" | "exportacao" | "transito" | "cabotagem";

/** Tipo de carga: carga geral (break bulk/RoRo) ou contentor */
export type TipoCarga = "carga_geral" | "contentor";

/** Tamanho do contentor — apenas quando tipoCarga === "contentor" */
export type TipoContentor = "20" | "40hc";

export type StatusProcesso =
  | "aguardando_embarque"     // Aguardando Embarque
  | "em_transito"             // Em Trânsito
  | "aguardando_chegada"      // Aguardando Chegada
  | "em_desembaraco"          // Em Desembaraço Aduaneiro
  | "aguardando_entrega"      // Aguardando Entrega
  | "entregue"                // Entregue
  | "concluido"               // Concluído (estado final do fluxo Trânsito)
  | "cancelado"               // Cancelado
  | "problema"                // Problema / Alerta
  // ── Fases do novo fluxo Trânsito (Angola → RDC) ──
  | "aguardando_legalizacao"  // Aguardando Legalização
  | "aguardando_navio"        // Aguardando Navio
  | "submissao_agt"           // Submissão AGT
  // ── Fases legadas (mantidas para compatibilidade com dados existentes) ──
  | "legalizacao"             // Legalização (legado)
  | "atracacao_navio"         // Atracação do Navio (legado)
  | "descarga_navio";         // Descarga do Navio (legado)

export type StatusDocumento =
  | "pendente"              // Pendente de recebimento
  | "recebido"              // Recebido
  | "em_analise"            // Em análise
  | "aprovado"              // Aprovado
  | "rejeitado";            // Rejeitado

/** Estado de aprovação de um processo (fluxo admin/supervisor) */
export type AprovacaoStatus =
  | "rascunho"              // Criado mas não submetido
  | "pendente_aprovacao"    // Submetido pelo supervisor, aguardando admin
  | "aprovado"              // Aprovado pelo admin
  | "rejeitado";            // Rejeitado pelo admin

export type TipoDocumento =
  | "bl"                    // Bill of Lading
  | "awb"                   // Air Waybill
  | "invoice"               // Fatura Comercial
  | "packing_list"          // Packing List
  | "certificado_origem"    // Certificado de Origem
  | "di"                    // Declaração de Importação
  | "due"                   // Declaração Única de Exportação
  | "licenca"               // Licença de importação
  | "certificado_sanidade"  // Certificado sanitário
  | "outros";               // Outros

export type Incoterm =
  | "EXW" | "FCA" | "FAS" | "FOB" | "CFR" | "CIF"
  | "CPT" | "CIP" | "DAP" | "DPU" | "DDP";

// ─────────────────────────────────────────────
// Entidades
// ─────────────────────────────────────────────

export interface Endereco {
  rua?: string;
  cidade: string;
  estado?: string;
  pais: string;
  codigoPostal?: string;
}

export interface Contato {
  nome: string;
  cargo?: string;
  email?: string;
  telefone?: string;
  whatsapp?: string;
}

export interface Cliente {
  id: string;
  razaoSocial: string;
  nomeFantasia?: string;
  cnpj?: string;           // Brasil
  nif?: string;            // Portugal / Moçambique
  tipoCliente: "importador" | "exportador" | "ambos" | "agente";
  pais: string;
  endereco?: Endereco;
  contatos: Contato[];
  processos?: string[];    // IDs de processos
  ativo: boolean;
  createdAt: string;
}

export interface Documento {
  id: string;
  processoId: string;
  tipo: TipoDocumento;
  numero: string;          // Número do documento (ex: MSKU1234567)
  descricao?: string;
  status: StatusDocumento;
  dataEmissao?: string;
  dataValidade?: string;
  dataRecebimento?: string;
  emitidoPor?: string;     // Armador, Cia aérea, etc.
  observacoes?: string;
  arquivo?: string;        // URL do arquivo
}

// ─────────────────────────────────────────────
// Documentos de Desembaraço Aduaneiro
// Sub-estados do processo "Em Desembaraço"
// ─────────────────────────────────────────────

export interface DocumentoDesembaraco {
  id: string;              // chave única (ex: "nota_desalfandegamento")
  nome: string;            // nome legível para exibição
  recebido: boolean;       // true = documento já recebido/confirmado
  dataRecebimento?: string; // ISO date quando marcado como recebido
  observacao?: string;
}

/** Lista predefinida de documentos necessários para o desembaraço */
export const DOCUMENTOS_DESEMBARACO_TEMPLATE: Pick<DocumentoDesembaraco, "id" | "nome">[] = [
  { id: "nota_remocao",          nome: "Nota de Remoção" },
  { id: "t1",                     nome: "T1" },
  { id: "fatura_porto",           nome: "Fatura do Porto" },
  { id: "acompanhamento_fiscal",  nome: "Acompanhamento Fiscal" },
  { id: "fatura_terminal",        nome: "Fatura do Terminal" },
];

export interface EventoTracking {
  id: string;
  data: string;            // ISO date string
  local: string;
  descricao: string;
  status: StatusProcesso;
  concluido: boolean;
}

export interface Carga {
  descricao: string;
  ncm?: string;            // Nomenclatura Comum do Mercosul
  hs?: string;             // HS Code
  quantidade: number;
  unidade: string;         // KG, CBM, UNID, etc.
  pesobruto?: number;      // KG
  pesolution?: number;     // KG
  volumeCbm?: number;      // m³
  containers?: string[];   // Números de containers
  valor?: number;
  moeda?: string;
  /** Tipo de carga: carga geral ou contentor */
  tipoCarga?: TipoCarga;
  /** Tamanho do contentor — preenchido quando tipoCarga === "contentor" */
  tipoContentor?: TipoContentor;
}

export interface Processo {
  id: string;
  numero: string;          // Ex: DPKT-IMP-2024-0145
  tipo: TipoProcesso;
  modo: ModoTransporte;
  status: StatusProcesso;
  clienteId: string;
  cliente?: Cliente;       // Populated
  incoterm?: Incoterm;
  origem: {
    pais: string;
    porto?: string;
    cidade?: string;
  };
  destino: {
    pais: string;
    porto?: string;
    cidade?: string;
  };
  armador?: string;        // Companhia marítima / aérea
  navio?: string;          // Nome do navio / avião
  voyage?: string;         // Viagem / Voo
  bl?: string;             // Número do BL (Bill of Lading)
  agencia?: string;        // Agência marítima / transitária
  etd?: string;            // Estimated Time of Departure
  eta?: string;            // Estimated Time of Arrival
  atd?: string;            // Actual Time of Departure
  ata?: string;            // Actual Time of Arrival
  // ── Dados específicos do fluxo Trânsito ──
  fronteira?: string;       // Posto de fronteira (trânsito/destino)
  atracacaoData?: string;   // Data de atracação do navio
  descargaData?: string;    // Data de descarga do navio
  terminalDescarga?: string; // Terminal de descarga
  carga: Carga;
  documentos: Documento[];
  /** Checklist de documentos aduaneiros — apenas relevante quando status = "em_desembaraco" */
  documentosDesembaraco?: DocumentoDesembaraco[];
  eventos: EventoTracking[];
  responsavel?: string;    // Operador DPKT responsável
  observacoes?: string;
  urgente: boolean;
  /** Fluxo de aprovação: supervisor submete → admin aprova/rejeita */
  aprovacaoStatus?: AprovacaoStatus;
  aprovacaoNota?: string;  // Nota de rejeição ou aprovação
  submittedBy?: string;    // ID do utilizador que submeteu
  createdAt: string;
  updatedAt: string;
}

// ─────────────────────────────────────────────
// Dashboard
// ─────────────────────────────────────────────

export interface DashboardStats {
  totalAtivos: number;
  emTransito: number;
  emDesembaraco: number;
  entreguesHoje: number;
  urgentes: number;
  problemasAtivos: number;
  processosSemanais: number;
}

// ─────────────────────────────────────────────
// Labels (para UI)
// ─────────────────────────────────────────────

export const STATUS_LABELS: Record<StatusProcesso, string> = {
  aguardando_embarque: "Ag. Embarque",
  em_transito: "Em Trânsito",
  aguardando_chegada: "Ag. Chegada",
  em_desembaraco: "Em Desembaraço",
  aguardando_entrega: "Ag. Entrega",
  entregue: "Entregue",
  concluido: "Concluído",
  cancelado: "Cancelado",
  problema: "Problema",
  aguardando_legalizacao: "Ag. Legalização",
  aguardando_navio: "Ag. Navio",
  submissao_agt: "Submissão AGT",
  legalizacao: "Legalização",
  atracacao_navio: "Atracação do Navio",
  descarga_navio: "Descarga do Navio",
};

export const MODO_LABELS: Record<ModoTransporte, string> = {
  maritimo: "Marítimo",
  aereo: "Aéreo",
  rodoviario: "Rodoviário",
  multimodal: "Multimodal",
};

export const TIPO_LABELS: Record<TipoProcesso, string> = {
  importacao: "Importação",
  exportacao: "Exportação",
  transito: "Trânsito",
  cabotagem: "Cabotagem",
};

export const DOC_LABELS: Record<TipoDocumento, string> = {
  bl: "BL — Bill of Lading",
  awb: "AWB — Air Waybill",
  invoice: "Invoice",
  packing_list: "Packing List",
  certificado_origem: "Cert. de Origem",
  di: "DI — Decl. de Importação",
  due: "DU-E — Decl. de Exportação",
  licenca: "Licença de Importação",
  certificado_sanidade: "Cert. Sanitário",
  outros: "Outros",
};
