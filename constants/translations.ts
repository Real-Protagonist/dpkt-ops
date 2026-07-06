/**
 * DPKT-TRANSITARIO — Traduções PT / FR
 * Angola (Português) · Congo RDC (Français)
 */

export type Language = "pt" | "fr";

export interface Translations {
  login: {
    appDesc: string;
    modes: string[];
    cardTitle: string;
    cardSubtitle: string;
    fieldUser: string;
    fieldUserPlaceholder: string;
    fieldPass: string;
    forgotPass: string;
    loginBtn: string;
    credSection: string;
    errUserRequired: string;
    errPassRequired: string;
    errPassMin: string;
    footerRights: string;
    privacyPolicy: string;
  };
  tabs: {
    dashboard: string;
    dashboardHeader: string;
    processos: string;
    processosHeader: string;
    tracking: string;
    trackingHeader: string;
    documentos: string;
    documentosHeader: string;
    clientes: string;
    clientesHeader: string;
  };
  common: {
    logout: string;
    logoutTitle: string;
    logoutMessage: (name: string) => string;
    deleteAccount: string;
    deleteAccountTitle: string;
    deleteAccountMessage: string;
    deleteAccountConfirm: string;
    cancel: string;
    exit: string;
    urgente: string;
    origem: string;
    destino: string;
    tipoLabels: Record<string, string>;
    modoLabels: Record<string, string>;
  };
  processos: {
    searchPlaceholder: string;
    filterAll: string;
    filterEmTransito: string;
    filterDesembaraco: string;
    filterAgEntrega: string;
    filterProblema: string;
    filterEntregue: string;
    filterConcluido: string;
    filterCancelado: string;
    filterAguardandoAprovacao: string;
    filterMaritimo: string;
    filterAereo: string;
    filterRodoviario: string;
    filterImportacao: string;
    filterExportacao: string;
    filterTransito: string;
    counter: (n: number) => string;
    emptyTitle: string;
    emptyDesc: string;
  };
  tracking: {
    searchTitle: string;
    searchSubtitle: string;
    searchPlaceholder: string;
    searchBtn: string;
    quickLabel: string;
    origem: string;
    destino: string;
    progressLabel: (done: number, total: number, pct: number) => string;
    historyTitle: string;
    placeholderMsg: string;
    notFoundMsg: string;
  };
  documentos: {
    searchPlaceholder: string;
    filterAll: string;
    filterPendente: string;
    filterRecebido: string;
    filterEmAnalise: string;
    filterAprovado: string;
    filterRejeitado: string;
    sectionAtencao: (n: number) => string;
    sectionDemais: (n: number) => string;
    emitidoPor: string;
    dataEmissao: string;
    dataRecebimento: string;
    processoLabel: string;
    emptyTitle: string;
    emptyDesc: string;
  };
  clientes: {
    searchPlaceholder: string;
    counterRegistados: (n: number) => string;
    counterEncontrados: (n: number) => string;
    tipoImportador: string;
    tipoExportador: string;
    tipoAmbos: string;
    tipoAgente: string;
    nifCnpj: string;
    contato: string;
    email: string;
    telefone: string;
    processosCount: (n: number) => string;
    ativo: string;
    inativo: string;
    emptyTitle: string;
    emptyDesc: string;
    // Detail / Edit modal
    detailTitle: string;
    editTitle: string;
    edit: string;
    save: string;
    savedMsg: string;
    sectionGeral: string;
    sectionContacto: string;
    fieldRazaoSocial: string;
    fieldNomeFantasia: string;
    fieldTipo: string;
    fieldPais: string;
    fieldCidade: string;
    fieldAtivo: string;
    fieldContatoNome: string;
    fieldContatoCargo: string;
    fieldContatoTel: string;
    adminOnly: string;
  };
  ativos: {
    title: string;
    subtitle: (n: number) => string;
    problemas: (n: number) => string;
    urgentes: (n: number) => string;
    permissao: string;
    updateBtn: string;
    finalState: string;
    desembaracoLocked: string;
    ultimoEvento: string;
    desembaracoTitle: string;
    desembaracoProgress: (done: number, total: number) => string;
    pendente: string;
    recebidoEm: string;
    emptyTitle: string;
    emptyDesc: string;
    searchPlaceholder: string;
    searchResultsSub: (n: number) => string;
    searchEmpty: string;
  };
  docStatus: {
    pendente: string;
    recebido: string;
    em_analise: string;
    aprovado: string;
    rejeitado: string;
  };
  dashboard: {
    greetingMorning: string;
    greetingAfternoon: string;
    greetingEvening: string;
    operations: string;
    urgentBadge: (n: number) => string;
    sectionOverview: string;
    sectionOverviewSub: string;
    statAtivos: string;
    statTransito: string;
    statDesembaraco: string;
    statEntreguesHoje: string;
    miniProblemas: string;
    miniUrgentes: string;
    miniTotal: string;
    navHintTitle: string;
    navHintSub: string;
    sectionAlerts: string;
    sectionAlertsSub: (n: number) => string;
    sectionRecent: string;
    sectionRecentSub: string;
    viewAll: string;
    searchPlaceholder: string;
    searchResultsSub: (n: number) => string;
    searchEmpty: string;
    sectionTerminal: string;
    sectionTerminalSub: string;
    sectionFronteira: string;
    sectionFronteiraSub: string;
    sectionMeusProcessos: string;
    sectionMeusProcessosSub: string;
  };
  modal: {
    selectTitle: string;
    noTransitionsTitle: string;
    noTransitionsMsg: string;
    confirmTitle: string;
    back: string;
    notaLabel: string;
    notaOptional: string;
    notaPlaceholder: string;
    problemaAlert: string;
    cancel: string;
    confirm: string;
    close: string;
    statusLabels: Record<string, string>;
    statusDescriptions: Record<string, string>;
    // Campos extra para fluxo Trânsito
    fieldAtracaoData: string;
    fieldDescargaData: string;
    fieldTerminalDescarga: string;
    transitoDataHint: string;
  };
  novoCliente: {
    title: string;
    subtitle: string;
    sectionGeral: string;
    sectionEndereco: string;
    sectionContacto: string;
    fieldRazaoSocial: string;
    fieldNomeFantasia: string;
    fieldNif: string;
    fieldTipo: string;
    fieldPais: string;
    fieldCidade: string;
    fieldRua: string;
    fieldEstado: string;
    fieldCodigoPostal: string;
    fieldContatoNome: string;
    fieldContatoCargo: string;
    fieldContatoEmail: string;
    fieldContatoTel: string;
    fieldContatoWhatsApp: string;
    tipoImportador: string;
    tipoExportador: string;
    tipoAmbos: string;
    tipoAgente: string;
    required: string;
    save: string;
    savedMsg: string;
    errRazaoSocial: string;
    errTipo: string;
    errPais: string;
    adminGuard: string;
    cardTitle: string;
    cardDesc: string;
  };
  admin: {
    // Hub
    title: string;
    subtitle: string;
    cardUsuarios: string;
    cardUsuariosDesc: string;
    cardNovoProcesso: string;
    cardNovoProcessoDesc: string;
    cardAprovacoes: string;
    cardAprovacoesDesc: string;
    pendingCount: (n: number) => string;
    // Dashboard hints
    navHintTitle: string;
    navHintSub: string;
    supervisorHintTitle: string;
    supervisorHintSub: string;
    // Users screen
    usuariosTitle: string;
    usuariosSubtitle: (n: number) => string;
    addUser: string;
    blockUser: string;
    unblockUser: string;
    blockedBadge: string;
    activeBadge: string;
    // New user form
    novoUsuarioTitle: string;
    fieldNome: string;
    fieldUsername: string;
    fieldEmail: string;
    fieldSenha: string;
    fieldRole: string;
    saveUser: string;
    userCreated: string;
    // Process form
    novoProcessoTitle: string;
    fieldTipo: string;
    fieldModo: string;
    fieldCliente: string;
    fieldOrigem: string;
    fieldDestino: string;
    fieldPais: string;
    fieldCidade: string;
    fieldCarga: string;
    fieldTipoCarga: string;
    tipoCargaGeral: string;
    tipoCargaContentor: string;
    fieldTipoContentor: string;
    tipoContentor20: string;
    tipoContentor40hc: string;
    fieldReferencias: string;
    fieldBL: string;
    fieldAgencia: string;
    fieldQtd: string;
    fieldUnidade: string;
    fieldUrgente: string;
    fieldEta: string;
    fieldObs: string;
    submitForApproval: string;
    createDirect: string;
    processoCreated: string;
    selectCliente: string;
    // Approvals screen
    aprovacoesTitle: string;
    noPendingTitle: string;
    noPendingDesc: string;
    approve: string;
    reject: string;
    rejectNota: string;
    rejectPlaceholder: string;
    approvedBadge: string;
    rejectedBadge: string;
    pendingBadge: string;
    confirmApprove: (num: string) => string;
    confirmReject: (num: string) => string;
    submittedBy: string;
    roleLabels: Record<string, string>;
  };
  recuperarSenha: {
    title: string;
    subtitle: string;
    // Passo 1 — email
    step1Title: string;
    step1Subtitle: string;
    fieldEmail: string;
    fieldEmailPlaceholder: string;
    sendCodeBtn: string;
    backToLogin: string;
    // Passo 2 — código
    step2Title: string;
    step2Subtitle: (email: string) => string;
    fieldCode: string;
    fieldCodePlaceholder: string;
    resendCode: string;
    resendCooldown: (s: number) => string;
    verifyBtn: string;
    // Passo 3 — nova senha
    step3Title: string;
    step3Subtitle: string;
    fieldNewPass: string;
    fieldConfirmPass: string;
    saveBtn: string;
    // Passo 4 — sucesso
    successTitle: string;
    successMsg: string;
    loginBtn: string;
    // Erros
    errEmailRequired: string;
    errEmailInvalid: string;
    errCodeRequired: string;
    errCodeLength: string;
    errPassRequired: string;
    errPassMin: string;
    errPassMatch: string;
  };
  processoDetalhe: {
    title: string;
    editBtn: string;
    updateStatusBtn: string;
    sectionRefs: string;
    sectionCarga: string;
    sectionDocs: string;
    sectionDesembaraco: string;
    sectionEventos: string;
    sectionTransito: string;
    sectionObs: string;
    fieldCliente: string;
    fieldOrigem: string;
    fieldDestino: string;
    fieldBl: string;
    fieldAgencia: string;
    fieldArmador: string;
    fieldNavio: string;
    fieldEta: string;
    fieldEtd: string;
    fieldAta: string;
    fieldAtd: string;
    fieldFronteira: string;
    fieldAtracacao: string;
    fieldDescarga: string;
    fieldTerminal: string;
    fieldQtd: string;
    fieldPeso: string;
    fieldVolume: string;
    fieldValor: string;
    fieldContainers: string;
    fieldResponsavel: string;
    naoInformado: string;
    semDocumentos: string;
    semEventos: string;
  };
}

// ── Português ──────────────────────────────────────────────────────────────
const pt: Translations = {
  login: {
    appDesc: "Sistema de Gestão Logística",
    modes: ["🚢 Marítimo", "✈️ Aéreo", "🚛 Rodoviário"],
    cardTitle: "Entrar na Conta",
    cardSubtitle: "Aceda ao painel de operações logísticas",
    fieldUser: "Utilizador ou E-mail",
    fieldUserPlaceholder: "ex: operador.a",
    fieldPass: "Senha",
    forgotPass: "Esqueci a minha senha",
    loginBtn: "Entrar",
    credSection: "Credenciais de Teste",
    errUserRequired: "O utilizador é obrigatório.",
    errPassRequired: "A senha é obrigatória.",
    errPassMin: "A senha deve ter pelo menos 4 caracteres.",
    footerRights: "© 2025 DPKT Logistics. Todos os direitos reservados.",
    privacyPolicy: "Política de Privacidade",
  },
  tabs: {
    dashboard: "Dashboard",
    dashboardHeader: "DPKT-TRANSITARIO",
    processos: "Processos",
    processosHeader: "Processos",
    tracking: "Tracking",
    trackingHeader: "Tracking",
    documentos: "Documentos",
    documentosHeader: "Documentos",
    clientes: "Clientes",
    clientesHeader: "Clientes",
  },
  common: {
    logout: "Terminar Sessão",
    logoutTitle: "Terminar Sessão",
    logoutMessage: (name) => `Tem a certeza que pretende sair, ${name}?`,
    deleteAccount: "Eliminar Conta",
    deleteAccountTitle: "Eliminar Conta",
    deleteAccountMessage: "Esta ação é permanente e irreversível. Todos os seus dados serão eliminados. Tem a certeza?",
    deleteAccountConfirm: "Eliminar Permanentemente",
    cancel: "Cancelar",
    exit: "Sair",
    urgente: "⚡ URGENTE",
    origem: "ORIGEM",
    destino: "DESTINO",
    tipoLabels: {
      importacao: "Importação",
      exportacao: "Exportação",
      transito: "Trânsito",
      cabotagem: "Cabotagem",
    },
    modoLabels: {
      maritimo: "Marítimo",
      aereo: "Aéreo",
      rodoviario: "Rodoviário",
      multimodal: "Multimodal",
    },
  },
  processos: {
    searchPlaceholder: "Pesquisar por número, carga, país...",
    filterAll: "Todos",
    filterEmTransito: "Em Trânsito",
    filterDesembaraco: "Desembaraço",
    filterAgEntrega: "Ag. Entrega",
    filterProblema: "Problema",
    filterEntregue: "Entregue",
    filterConcluido: "Concluído",
    filterCancelado: "Cancelado",
    filterAguardandoAprovacao: "⏳ Ag. Aprovação",
    filterMaritimo: "🚢 Marítimo",
    filterAereo: "✈️ Aéreo",
    filterRodoviario: "🚛 Rodoviário",
    filterImportacao: "Importação",
    filterExportacao: "Exportação",
    filterTransito: "Trânsito",
    counter: (n) => `${n} processo${n !== 1 ? "s" : ""} encontrado${n !== 1 ? "s" : ""}`,
    emptyTitle: "Nenhum processo encontrado",
    emptyDesc: "Tente ajustar os filtros ou a pesquisa",
  },
  tracking: {
    searchTitle: "Rastrear Envio",
    searchSubtitle: "Insira o número do processo ou o número do container",
    searchPlaceholder: "ex: DPKT-TRN-2025-0062",
    searchBtn: "Rastrear",
    quickLabel: "Acesso rápido:",
    origem: "ORIGEM",
    destino: "DESTINO",
    progressLabel: (done, total, pct) =>
      `${done} de ${total} etapas concluídas · ${pct}%`,
    historyTitle: "📍 Histórico de Eventos",
    placeholderMsg: "Pesquise por um processo para ver o seu estado e histórico de eventos",
    notFoundMsg: "Processo não encontrado.\nVerifique o número e tente novamente.",
  },
  documentos: {
    searchPlaceholder: "Pesquisar por número, processo, tipo...",
    filterAll: "Todos",
    filterPendente: "Pendente",
    filterRecebido: "Recebido",
    filterEmAnalise: "Em Análise",
    filterAprovado: "Aprovado",
    filterRejeitado: "Rejeitado",
    sectionAtencao: (n) => `⚠️ A Requerer Atenção (${n})`,
    sectionDemais: (n) => `📁 Demais Documentos (${n})`,
    emitidoPor: "EMITIDO POR",
    dataEmissao: "DATA EMISSÃO",
    dataRecebimento: "DATA RECEBIMENTO",
    processoLabel: "Processo:",
    emptyTitle: "Nenhum documento encontrado",
    emptyDesc: "Tente ajustar a pesquisa ou os filtros",
  },
  clientes: {
    searchPlaceholder: "Pesquisar por nome, NIF, país...",
    counterRegistados: (n) =>
      `${n} cliente${n !== 1 ? "s" : ""} cadastrado${n !== 1 ? "s" : ""}`,
    counterEncontrados: (n) =>
      `${n} cliente${n !== 1 ? "s" : ""} encontrado${n !== 1 ? "s" : ""}`,
    tipoImportador: "Importador",
    tipoExportador: "Exportador",
    tipoAmbos: "Imp. / Exp.",
    tipoAgente: "Agente",
    nifCnpj: "NIF / CNPJ",
    contato: "Contacto",
    email: "E-mail",
    telefone: "Telefone",
    processosCount: (n) => `📦 ${n} processo${n !== 1 ? "s" : ""} registado${n !== 1 ? "s" : ""}`,
    ativo: "● Activo",
    inativo: "● Inactivo",
    emptyTitle: "Nenhum cliente encontrado",
    emptyDesc: "Tente ajustar a pesquisa",
    detailTitle: "Detalhes do Cliente",
    editTitle: "Editar Cliente",
    edit: "Editar",
    save: "Guardar",
    savedMsg: "Dados actualizados com sucesso!",
    sectionGeral: "Dados Gerais",
    sectionContacto: "Contacto Principal",
    fieldRazaoSocial: "Razão Social",
    fieldNomeFantasia: "Nome Fantasia",
    fieldTipo: "Tipo de Cliente",
    fieldPais: "País",
    fieldCidade: "Cidade",
    fieldAtivo: "Conta Activa",
    fieldContatoNome: "Nome do Contacto",
    fieldContatoCargo: "Cargo",
    fieldContatoTel: "Telefone / WhatsApp",
    adminOnly: "Apenas administradores podem editar dados de clientes.",
  },
  docStatus: {
    pendente: "Pendente",
    recebido: "Recebido",
    em_analise: "Em Análise",
    aprovado: "Aprovado",
    rejeitado: "Rejeitado",
  },
  dashboard: {
    greetingMorning: "Bom dia",
    greetingAfternoon: "Boa tarde",
    greetingEvening: "Boa noite",
    operations: "Operações DPKT",
    urgentBadge: (n) => `⚡ ${n} urgente${n !== 1 ? "s" : ""}`,
    sectionOverview: "Visão Geral",
    sectionOverviewSub: "Processos activos no momento",
    statAtivos: "Processos Activos",
    statTransito: "Em Trânsito",
    statDesembaraco: "Em Desembaraço",
    statEntreguesHoje: "Entregues Hoje",
    miniProblemas: "⚠️ Problemas",
    miniUrgentes: "⚡ Urgentes",
    miniTotal: "📈 Total",
    navHintTitle: "Gerir Processos Activos",
    navHintSub: "Ver todos e actualizar estados dos processos em curso",
    sectionAlerts: "🚨 Alertas e Urgências",
    sectionAlertsSub: (n) => `${n} processo${n !== 1 ? "s" : ""} a requerer atenção`,
    sectionRecent: "Actividade Recente",
    sectionRecentSub: "Últimas actualizações",
    viewAll: "Ver todos",
    searchPlaceholder: "Pesquisar por nº, cliente, carga, destino…",
    searchResultsSub: (n) => `${n} resultado${n !== 1 ? "s" : ""} encontrado${n !== 1 ? "s" : ""}`,
    searchEmpty: "Nenhum processo encontrado para esta pesquisa.",
    sectionTerminal: "🏗️ Desembar. Aduaneiro",
    sectionTerminalSub: "Processos aguardando documentação de desembarço",
    sectionFronteira: "🛂 Trânsito Activo",
    sectionFronteiraSub: "Processos de trânsito a aguardar passagem de fronteira",
    sectionMeusProcessos: "📋 Os Meus Processos",
    sectionMeusProcessosSub: "Processos atribuídos a si",
  },
  processoDetalhe: {
    title: "Detalhe do Processo",
    editBtn: "Editar",
    updateStatusBtn: "Actualizar Estado",
    sectionRefs: "Referências & Datas",
    sectionCarga: "Informação de Carga",
    sectionDocs: "Documentos",
    sectionDesembaraco: "Desembarço Aduaneiro",
    sectionEventos: "Histórico de Eventos",
    sectionTransito: "Dados de Trânsito",
    sectionObs: "Observações",
    fieldCliente: "Cliente",
    fieldOrigem: "Origem",
    fieldDestino: "Destino",
    fieldBl: "BL / AWB / CMR",
    fieldAgencia: "Agência",
    fieldArmador: "Armador / Cia.",
    fieldNavio: "Navio / Aeronave",
    fieldEta: "ETA (Chegada Prevista)",
    fieldEtd: "ETD (Partida Prevista)",
    fieldAta: "ATA (Chegada Real)",
    fieldAtd: "ATD (Partida Real)",
    fieldFronteira: "Posto de Fronteira",
    fieldAtracacao: "Data de Atracagem",
    fieldDescarga: "Data de Descarga",
    fieldTerminal: "Terminal de Descarga",
    fieldQtd: "Quantidade",
    fieldPeso: "Peso Bruto",
    fieldVolume: "Volume (CBM)",
    fieldValor: "Valor da Carga",
    fieldContainers: "Nº Contentores",
    fieldResponsavel: "Responsável DPKT",
    naoInformado: "Não informado",
    semDocumentos: "Sem documentos registados",
    semEventos: "Sem eventos de tracking registados",
  },
  ativos: {
    title: "Processos Activos",
    subtitle: (n) => `${n} processo${n !== 1 ? "s" : ""} em curso`,
    problemas: (n) => `⚠️ ${n} problema${n !== 1 ? "s" : ""}`,
    urgentes: (n) => `⚡ ${n} urgente${n !== 1 ? "s" : ""}`,
    permissao: "✅ Tem permissão para actualizar estados dos processos",
    updateBtn: "✏️  Actualizar Estado",
    finalState: "🔒  Estado Final",
    desembaracoLocked: "🏛️  Conclua todos os documentos de desembaraço",
    ultimoEvento: "Último evento:",
    desembaracoTitle: "Documentos de Desembaraço",
    desembaracoProgress: (done, total) => `${done}/${total} recebidos`,
    pendente: "Pendente",
    recebidoEm: "Recebido em",
    emptyTitle: "Sem processos activos",
    emptyDesc: "Todos os processos estão concluídos ou cancelados.",
    searchPlaceholder: "Pesquisar por nº, cliente, carga, destino…",
    searchResultsSub: (n) => `${n} resultado${n !== 1 ? "s" : ""} encontrado${n !== 1 ? "s" : ""}`,
    searchEmpty: "Nenhum processo activo encontrado para esta pesquisa.",
  },
  modal: {
    selectTitle: "Seleccione o novo estado:",
    noTransitionsTitle: "Não existem transições disponíveis",
    noTransitionsMsg: "Este processo está em estado final e não pode ser alterado.",
    confirmTitle: "Confirmar Alteração",
    back: "‹ Voltar",
    notaLabel: "Observação / Nota Interna",
    notaOptional: "(opcional)",
    notaPlaceholder: "ex: Carga desembarcada, aguardar guia de entrega...",
    problemaAlert:
      "⚠️ Marcar como PROBLEMA irá sinalizar este processo como urgente e notificar o supervisor.",
    cancel: "Cancelar",
    confirm: "✓ Confirmar",
    close: "Fechar",
    statusLabels: {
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
    },
    statusDescriptions: {
      aguardando_embarque: "A carga aguarda o embarque na origem",
      em_transito: "A carga está a ser transportada",
      aguardando_chegada: "O veículo/navio/avião está a aproximar-se do destino",
      em_desembaraco: "Processo de desembaraço aduaneiro em curso",
      aguardando_entrega: "Carga desembaraçada, a aguardar entrega ao cliente",
      entregue: "Carga entregue ao destinatário",
      concluido: "Processo concluído — todas as etapas finalizadas",
      cancelado: "Processo cancelado",
      problema: "Problema identificado — requer atenção imediata",
      aguardando_legalizacao: "Aguardando conclusão dos procedimentos de legalização",
      aguardando_navio: "Aguardando atracagem do navio no porto",
      submissao_agt: "Submissão da declaração à AGT (Autoridade Geral Tributária)",
      legalizacao: "Documentação legal em processamento",
      atracacao_navio: "Navio a atracar no porto de destino",
      descarga_navio: "Carga a ser descarregada do navio no terminal",
    },
    fieldAtracaoData: "Data de Atracação",
    fieldDescargaData: "Data de Descarga",
    fieldTerminalDescarga: "Terminal de Descarga",
    transitoDataHint: "Dados da operação portuária (opcional mas recomendado)",
  },
  novoCliente: {
    title: "Novo Cliente",
    subtitle: "Preencha os dados para cadastrar um novo cliente",
    sectionGeral: "Dados Gerais",
    sectionEndereco: "Endereço",
    sectionContacto: "Contacto Principal",
    fieldRazaoSocial: "Razão Social",
    fieldNomeFantasia: "Nome Fantasia",
    fieldNif: "NIF / CNPJ",
    fieldTipo: "Tipo de Cliente",
    fieldPais: "País",
    fieldCidade: "Cidade",
    fieldRua: "Rua / Endereço",
    fieldEstado: "Província / Estado",
    fieldCodigoPostal: "Código Postal",
    fieldContatoNome: "Nome do Contacto",
    fieldContatoCargo: "Cargo",
    fieldContatoEmail: "E-mail",
    fieldContatoTel: "Telefone",
    fieldContatoWhatsApp: "WhatsApp",
    tipoImportador: "Importador",
    tipoExportador: "Exportador",
    tipoAmbos: "Imp. / Exp.",
    tipoAgente: "Agente",
    required: "* Campo obrigatório",
    save: "Cadastrar Cliente",
    savedMsg: "Cliente cadastrado com sucesso!",
    errRazaoSocial: "A Razão Social é obrigatória.",
    errTipo: "O Tipo de Cliente é obrigatório.",
    errPais: "O País é obrigatório.",
    adminGuard: "Apenas administradores podem cadastrar clientes.",
    cardTitle: "Novo Cliente",
    cardDesc: "Cadastrar um novo cliente no sistema",
  },
  admin: {
    title: "Painel de Administração",
    subtitle: "Gestão de utilizadores e processos",
    cardUsuarios: "Gestão de Utilizadores",
    cardUsuariosDesc: "Cadastrar, bloquear e gerir utilizadores do sistema",
    cardNovoProcesso: "Novo Processo",
    cardNovoProcessoDesc: "Registar um novo processo logístico",
    cardAprovacoes: "Aprovações",
    cardAprovacoesDesc: "Aprovar ou rejeitar processos submetidos",
    pendingCount: (n) => `${n} pendente${n !== 1 ? "s" : ""}`,
    navHintTitle: "⚙️ Painel Admin",
    navHintSub: "Gerir utilizadores, processos e aprovações",
    supervisorHintTitle: "📋 Submeter Processo",
    supervisorHintSub: "Criar e submeter novos processos logísticos para aprovação",
    usuariosTitle: "Utilizadores",
    usuariosSubtitle: (n) => `${n} utilizador${n !== 1 ? "es" : ""} registado${n !== 1 ? "s" : ""}`,
    addUser: "+ Novo Utilizador",
    blockUser: "Bloquear",
    unblockUser: "Desbloquear",
    blockedBadge: "● Bloqueado",
    activeBadge: "● Activo",
    novoUsuarioTitle: "Cadastrar Utilizador",
    fieldNome: "Nome Completo",
    fieldUsername: "Nome de Utilizador",
    fieldEmail: "E-mail",
    fieldSenha: "Senha",
    fieldRole: "Função / Cargo",
    saveUser: "Guardar Utilizador",
    userCreated: "Utilizador criado com sucesso!",
    novoProcessoTitle: "Novo Processo",
    fieldTipo: "Tipo de Processo",
    fieldModo: "Modo de Transporte",
    fieldCliente: "Cliente",
    fieldOrigem: "Origem",
    fieldDestino: "Destino",
    fieldPais: "País",
    fieldCidade: "Cidade / Porto",
    fieldCarga: "Descrição da Carga",
    fieldTipoCarga: "Tipo de Carga",
    tipoCargaGeral: "📦 Carga Geral",
    tipoCargaContentor: "🔲 Contentor",
    fieldTipoContentor: "Tamanho do Contentor",
    tipoContentor20: "20' (TEU)",
    tipoContentor40hc: "40' HC",
    fieldReferencias: "Referências do Transporte",
    fieldBL: "N.º do BL",
    fieldAgencia: "Agência",
    fieldQtd: "Quantidade",
    fieldUnidade: "Unidade (KG, CBM...)",
    fieldUrgente: "Marcar como Urgente",
    fieldEta: "ETA — Data Estimada de Chegada",
    fieldObs: "Observações",
    submitForApproval: "Submeter para Aprovação",
    createDirect: "Criar e Aprovar",
    processoCreated: "Processo criado com sucesso!",
    selectCliente: "Seleccionar cliente...",
    aprovacoesTitle: "Aprovações Pendentes",
    noPendingTitle: "Sem aprovações pendentes",
    noPendingDesc: "Não há processos a aguardar aprovação de momento.",
    approve: "✓ Aprovar",
    reject: "✕ Rejeitar",
    rejectNota: "Motivo da Rejeição",
    rejectPlaceholder: "Descreva o motivo da rejeição...",
    approvedBadge: "Aprovado",
    rejectedBadge: "Rejeitado",
    pendingBadge: "Ag. Aprovação",
    confirmApprove: (num) => `Aprovar o processo ${num}?`,
    confirmReject: (num) => `Rejeitar o processo ${num}?`,
    submittedBy: "Submetido por:",
    roleLabels: {
      admin: "Administrador",
      operador: "Operador",
      supervisor: "Supervisor",
      terminal: "Operador Terminal",
      fronteira: "Func. da Fronteira",
    },
  },
  recuperarSenha: {
    title: "Recuperar Senha",
    subtitle: "Siga os passos abaixo para redefinir a sua senha",
    step1Title: "Verificar E-mail",
    step1Subtitle: "Introduza o seu e-mail registado no sistema",
    fieldEmail: "E-mail",
    fieldEmailPlaceholder: "exemplo@empresa.com",
    sendCodeBtn: "Enviar Código",
    backToLogin: "Voltar ao Login",
    step2Title: "Código de Verificação",
    step2Subtitle: (email) => `Introduza o código de 6 dígitos enviado para ${email}`,
    fieldCode: "Código de Verificação",
    fieldCodePlaceholder: "000000",
    resendCode: "Reenviar código",
    resendCooldown: (s) => `Reenviar em ${s}s`,
    verifyBtn: "Verificar Código",
    step3Title: "Nova Senha",
    step3Subtitle: "Defina a sua nova senha de acesso",
    fieldNewPass: "Nova Senha",
    fieldConfirmPass: "Confirmar Senha",
    saveBtn: "Guardar Nova Senha",
    successTitle: "Senha Actualizada!",
    successMsg: "A sua senha foi redefinida com sucesso. Pode iniciar sessão com a nova senha.",
    loginBtn: "Ir para o Login",
    errEmailRequired: "O e-mail é obrigatório.",
    errEmailInvalid: "Introduza um endereço de e-mail válido.",
    errCodeRequired: "O código de verificação é obrigatório.",
    errCodeLength: "O código deve ter 6 dígitos.",
    errPassRequired: "A nova senha é obrigatória.",
    errPassMin: "A senha deve ter pelo menos 6 caracteres.",
    errPassMatch: "As senhas não coincidem.",
  },
};

// ── Français ───────────────────────────────────────────────────────────────
const fr: Translations = {
  login: {
    appDesc: "Système de Gestion Logistique",
    modes: ["🚢 Maritime", "✈️ Aérien", "🚛 Routier"],
    cardTitle: "Connexion au Compte",
    cardSubtitle: "Accédez au tableau de bord logistique",
    fieldUser: "Utilisateur ou E-mail",
    fieldUserPlaceholder: "ex: operateur.a",
    fieldPass: "Mot de passe",
    forgotPass: "J'ai oublié mon mot de passe",
    loginBtn: "Connexion",
    credSection: "Identifiants de Test",
    errUserRequired: "L'utilisateur est obligatoire.",
    errPassRequired: "Le mot de passe est obligatoire.",
    errPassMin: "Le mot de passe doit contenir au moins 4 caractères.",
    footerRights: "© 2025 DPKT Logistics. Tous droits réservés.",
    privacyPolicy: "Politique de Confidentialité",
  },
  tabs: {
    dashboard: "Tableau de Bord",
    dashboardHeader: "DPKT-TRANSITARIO",
    processos: "Processus",
    processosHeader: "Processus",
    tracking: "Suivi",
    trackingHeader: "Suivi",
    documentos: "Documents",
    documentosHeader: "Documents",
    clientes: "Clients",
    clientesHeader: "Clients",
  },
  common: {
    logout: "Terminer la Session",
    logoutTitle: "Terminer la Session",
    logoutMessage: (name) => `Êtes-vous sûr de vouloir quitter, ${name} ?`,
    deleteAccount: "Supprimer le Compte",
    deleteAccountTitle: "Supprimer le Compte",
    deleteAccountMessage: "Cette action est permanente et irréversible. Toutes vos données seront supprimées. Êtes-vous sûr ?",
    deleteAccountConfirm: "Supprimer Définitivement",
    cancel: "Annuler",
    exit: "Quitter",
    urgente: "⚡ URGENT",
    origem: "ORIGINE",
    destino: "DESTINATION",
    tipoLabels: {
      importacao: "Importation",
      exportacao: "Exportation",
      transito: "Transit",
      cabotagem: "Cabotage",
    },
    modoLabels: {
      maritimo: "Maritime",
      aereo: "Aérien",
      rodoviario: "Routier",
      multimodal: "Multimodal",
    },
  },
  processos: {
    searchPlaceholder: "Rechercher par numéro, cargaison, pays...",
    filterAll: "Tous",
    filterEmTransito: "En Transit",
    filterDesembaraco: "Dédouanement",
    filterAgEntrega: "Att. Livraison",
    filterProblema: "Problème",
    filterEntregue: "Livré",
    filterConcluido: "Conclu",
    filterCancelado: "Annulé",
    filterAguardandoAprovacao: "⏳ Att. Approbation",
    filterMaritimo: "🚢 Maritime",
    filterAereo: "✈️ Aérien",
    filterRodoviario: "🚛 Routier",
    filterImportacao: "Importation",
    filterExportacao: "Exportation",
    filterTransito: "Transit",
    counter: (n) => `${n} processus trouvé${n !== 1 ? "s" : ""}`,
    emptyTitle: "Aucun processus trouvé",
    emptyDesc: "Essayez d'ajuster les filtres ou la recherche",
  },
  tracking: {
    searchTitle: "Suivre un Envoi",
    searchSubtitle: "Saisissez le numéro de processus ou le numéro de conteneur",
    searchPlaceholder: "ex: DPKT-TRN-2025-0062",
    searchBtn: "Suivre",
    quickLabel: "Accès rapide :",
    origem: "ORIGINE",
    destino: "DESTINATION",
    progressLabel: (done, total, pct) =>
      `${done} sur ${total} étapes terminées · ${pct}%`,
    historyTitle: "📍 Historique des Événements",
    placeholderMsg: "Recherchez un processus pour voir son état et l'historique des événements",
    notFoundMsg: "Processus introuvable.\nVérifiez le numéro et réessayez.",
  },
  documentos: {
    searchPlaceholder: "Rechercher par numéro, processus, type...",
    filterAll: "Tous",
    filterPendente: "En attente",
    filterRecebido: "Reçu",
    filterEmAnalise: "En analyse",
    filterAprovado: "Approuvé",
    filterRejeitado: "Rejeté",
    sectionAtencao: (n) => `⚠️ Nécessitant Attention (${n})`,
    sectionDemais: (n) => `📁 Autres Documents (${n})`,
    emitidoPor: "ÉMIS PAR",
    dataEmissao: "DATE D'ÉMISSION",
    dataRecebimento: "DATE DE RÉCEPTION",
    processoLabel: "Processus :",
    emptyTitle: "Aucun document trouvé",
    emptyDesc: "Essayez d'ajuster la recherche ou les filtres",
  },
  clientes: {
    searchPlaceholder: "Rechercher par nom, NIF, pays...",
    counterRegistados: (n) =>
      `${n} client${n !== 1 ? "s" : ""} enregistré${n !== 1 ? "s" : ""}`,
    counterEncontrados: (n) =>
      `${n} client${n !== 1 ? "s" : ""} trouvé${n !== 1 ? "s" : ""}`,
    tipoImportador: "Importateur",
    tipoExportador: "Exportateur",
    tipoAmbos: "Imp. / Exp.",
    tipoAgente: "Agent",
    nifCnpj: "NIF / RCCM",
    contato: "Contact",
    email: "E-mail",
    telefone: "Téléphone",
    processosCount: (n) => `📦 ${n} processus enregistré${n !== 1 ? "s" : ""}`,
    ativo: "● Actif",
    inativo: "● Inactif",
    emptyTitle: "Aucun client trouvé",
    emptyDesc: "Essayez d'ajuster la recherche",
    detailTitle: "Détails du Client",
    editTitle: "Modifier le Client",
    edit: "Modifier",
    save: "Enregistrer",
    savedMsg: "Données mises à jour avec succès !",
    sectionGeral: "Données Générales",
    sectionContacto: "Contact Principal",
    fieldRazaoSocial: "Raison Sociale",
    fieldNomeFantasia: "Nom Commercial",
    fieldTipo: "Type de Client",
    fieldPais: "Pays",
    fieldCidade: "Ville",
    fieldAtivo: "Compte Actif",
    fieldContatoNome: "Nom du Contact",
    fieldContatoCargo: "Poste",
    fieldContatoTel: "Téléphone / WhatsApp",
    adminOnly: "Seuls les administrateurs peuvent modifier les données clients.",
  },
  docStatus: {
    pendente: "En attente",
    recebido: "Reçu",
    em_analise: "En analyse",
    aprovado: "Approuvé",
    rejeitado: "Rejeté",
  },
  dashboard: {
    greetingMorning: "Bonjour",
    greetingAfternoon: "Bon après-midi",
    greetingEvening: "Bonsoir",
    operations: "Opérations DPKT",
    urgentBadge: (n) => `⚡ ${n} urgent${n !== 1 ? "s" : ""}`,
    sectionOverview: "Vue d'ensemble",
    sectionOverviewSub: "Processus actifs en ce moment",
    statAtivos: "Processus Actifs",
    statTransito: "En Transit",
    statDesembaraco: "En Dédouanement",
    statEntreguesHoje: "Livrés Aujourd'hui",
    miniProblemas: "⚠️ Problèmes",
    miniUrgentes: "⚡ Urgents",
    miniTotal: "📈 Total",
    navHintTitle: "Gérer les Processus Actifs",
    navHintSub: "Voir tous et mettre à jour les états des processus en cours",
    sectionAlerts: "🚨 Alertes et Urgences",
    sectionAlertsSub: (n) => `${n} processus nécessitant attention`,
    sectionRecent: "Activité Récente",
    sectionRecentSub: "Dernières mises à jour",
    viewAll: "Voir tous",
    searchPlaceholder: "Rechercher par nº, client, cargaison, destination…",
    searchResultsSub: (n) => `${n} résultat${n !== 1 ? "s" : ""} trouvé${n !== 1 ? "s" : ""}`,
    searchEmpty: "Aucun processus trouvé pour cette recherche.",
    sectionTerminal: "🏗️ Dédouanement",
    sectionTerminalSub: "Processus en attente de documentation douanière",
    sectionFronteira: "🛂 Transit Actif",
    sectionFronteiraSub: "Processus de transit en attente de passage frontalier",
    sectionMeusProcessos: "📋 Mes Processus",
    sectionMeusProcessosSub: "Processus qui vous sont attribués",
  },
  processoDetalhe: {
    title: "Détail du Processus",
    editBtn: "Modifier",
    updateStatusBtn: "Mettre à Jour l'État",
    sectionRefs: "Références & Dates",
    sectionCarga: "Information sur la Cargaison",
    sectionDocs: "Documents",
    sectionDesembaraco: "Dédouanement",
    sectionEventos: "Historique des Événements",
    sectionTransito: "Données de Transit",
    sectionObs: "Observations",
    fieldCliente: "Client",
    fieldOrigem: "Origine",
    fieldDestino: "Destination",
    fieldBl: "BL / AWB / CMR",
    fieldAgencia: "Agence",
    fieldArmador: "Armateur / Cie.",
    fieldNavio: "Navire / Aéronef",
    fieldEta: "ETA (Arrivée Prévue)",
    fieldEtd: "ETD (Départ Prévu)",
    fieldAta: "ATA (Arrivée Réelle)",
    fieldAtd: "ATD (Départ Réel)",
    fieldFronteira: "Poste Frontalier",
    fieldAtracacao: "Date d'Accostage",
    fieldDescarga: "Date de Déchargement",
    fieldTerminal: "Terminal de Déchargement",
    fieldQtd: "Quantité",
    fieldPeso: "Poids Brut",
    fieldVolume: "Volume (CBM)",
    fieldValor: "Valeur de la Cargaison",
    fieldContainers: "Nº Conteneurs",
    fieldResponsavel: "Responsable DPKT",
    naoInformado: "Non renseigné",
    semDocumentos: "Aucun document enregistré",
    semEventos: "Aucun événement de suivi enregistré",
  },
  ativos: {
    title: "Processus Actifs",
    subtitle: (n) => `${n} processus en cours`,
    problemas: (n) => `⚠️ ${n} problème${n !== 1 ? "s" : ""}`,
    urgentes: (n) => `⚡ ${n} urgent${n !== 1 ? "s" : ""}`,
    permissao: "✅ Vous êtes autorisé à mettre à jour les états des processus",
    updateBtn: "✏️  Mettre à Jour l'État",
    finalState: "🔒  État Final",
    desembaracoLocked: "🏛️  Finalisez tous les documents de dédouanement",
    ultimoEvento: "Dernier événement :",
    desembaracoTitle: "Documents de Dédouanement",
    desembaracoProgress: (done, total) => `${done}/${total} reçus`,
    pendente: "En attente",
    recebidoEm: "Reçu le",
    emptyTitle: "Aucun processus actif",
    emptyDesc: "Tous les processus sont terminés ou annulés.",
    searchPlaceholder: "Rechercher par nº, client, cargaison, destination…",
    searchResultsSub: (n) => `${n} résultat${n !== 1 ? "s" : ""} trouvé${n !== 1 ? "s" : ""}`,
    searchEmpty: "Aucun processus actif trouvé pour cette recherche.",
  },
  modal: {
    selectTitle: "Sélectionnez le nouvel état :",
    noTransitionsTitle: "Aucune transition disponible",
    noTransitionsMsg: "Ce processus est en état final et ne peut pas être modifié.",
    confirmTitle: "Confirmer la Modification",
    back: "‹ Retour",
    notaLabel: "Observation / Note Interne",
    notaOptional: "(facultatif)",
    notaPlaceholder: "ex: Cargaison débarquée, attendre le bon de livraison...",
    problemaAlert:
      "⚠️ Marquer comme PROBLÈME signalera ce processus comme urgent et notifiera le superviseur.",
    cancel: "Annuler",
    confirm: "✓ Confirmer",
    close: "Fermer",
    statusLabels: {
      aguardando_embarque: "Att. Embarquement",
      em_transito: "En Transit",
      aguardando_chegada: "Att. Arrivée",
      em_desembaraco: "En Dédouanement",
      aguardando_entrega: "Att. Livraison",
      entregue: "Livré",
      concluido: "Terminé",
      cancelado: "Annulé",
      problema: "Problème",
      aguardando_legalizacao: "Att. Légalisation",
      aguardando_navio: "Att. Navire",
      submissao_agt: "Soumission AGT",
      legalizacao: "Légalisation",
      atracacao_navio: "Accostage du Navire",
      descarga_navio: "Déchargement du Navire",
    },
    statusDescriptions: {
      aguardando_embarque: "La cargaison attend l'embarquement à l'origine",
      em_transito: "La cargaison est en cours de transport",
      aguardando_chegada: "Le véhicule/navire/avion approche de la destination",
      em_desembaraco: "Processus de dédouanement en cours",
      aguardando_entrega: "Cargaison dédouanée, en attente de livraison au client",
      entregue: "Cargaison livrée au destinataire",
      concluido: "Processus terminé — toutes les étapes finalisées",
      cancelado: "Processus annulé",
      problema: "Problème identifié — nécessite une attention immédiate",
      aguardando_legalizacao: "En attente de la finalisation des procédures de légalisation",
      aguardando_navio: "En attente de l'accostage du navire au port",
      submissao_agt: "Soumission de la déclaration à l'AGT (Autorité Générale Tributaire)",
      legalizacao: "Documentation légale en cours de traitement",
      atracacao_navio: "Le navire accoste au port de destination",
      descarga_navio: "Cargaison en cours de déchargement au terminal",
    },
    fieldAtracaoData: "Date d'Accostage",
    fieldDescargaData: "Date de Déchargement",
    fieldTerminalDescarga: "Terminal de Déchargement",
    transitoDataHint: "Données de l'opération portuaire (optionnel mais recommandé)",
  },
  novoCliente: {
    title: "Nouveau Client",
    subtitle: "Remplissez les données pour enregistrer un nouveau client",
    sectionGeral: "Données Générales",
    sectionEndereco: "Adresse",
    sectionContacto: "Contact Principal",
    fieldRazaoSocial: "Raison Sociale",
    fieldNomeFantasia: "Nom Commercial",
    fieldNif: "NIF / RCCM",
    fieldTipo: "Type de Client",
    fieldPais: "Pays",
    fieldCidade: "Ville",
    fieldRua: "Rue / Adresse",
    fieldEstado: "Province / État",
    fieldCodigoPostal: "Code Postal",
    fieldContatoNome: "Nom du Contact",
    fieldContatoCargo: "Poste",
    fieldContatoEmail: "E-mail",
    fieldContatoTel: "Téléphone",
    fieldContatoWhatsApp: "WhatsApp",
    tipoImportador: "Importateur",
    tipoExportador: "Exportateur",
    tipoAmbos: "Imp. / Exp.",
    tipoAgente: "Agent",
    required: "* Champ obligatoire",
    save: "Enregistrer le Client",
    savedMsg: "Client enregistré avec succès !",
    errRazaoSocial: "La Raison Sociale est obligatoire.",
    errTipo: "Le Type de Client est obligatoire.",
    errPais: "Le Pays est obligatoire.",
    adminGuard: "Seuls les administrateurs peuvent enregistrer des clients.",
    cardTitle: "Nouveau Client",
    cardDesc: "Enregistrer un nouveau client dans le système",
  },
  admin: {
    title: "Panneau d'Administration",
    subtitle: "Gestion des utilisateurs et processus",
    cardUsuarios: "Gestion des Utilisateurs",
    cardUsuariosDesc: "Enregistrer, bloquer et gérer les utilisateurs du système",
    cardNovoProcesso: "Nouveau Processus",
    cardNovoProcessoDesc: "Enregistrer un nouveau processus logistique",
    cardAprovacoes: "Approbations",
    cardAprovacoesDesc: "Approuver ou rejeter les processus soumis",
    pendingCount: (n) => `${n} en attente`,
    navHintTitle: "⚙️ Panneau Admin",
    navHintSub: "Gérer les utilisateurs, processus et approbations",
    supervisorHintTitle: "📋 Soumettre un Processus",
    supervisorHintSub: "Créer et soumettre de nouveaux processus logistiques pour approbation",
    usuariosTitle: "Utilisateurs",
    usuariosSubtitle: (n) => `${n} utilisateur${n !== 1 ? "s" : ""} enregistré${n !== 1 ? "s" : ""}`,
    addUser: "+ Nouvel Utilisateur",
    blockUser: "Bloquer",
    unblockUser: "Débloquer",
    blockedBadge: "● Bloqué",
    activeBadge: "● Actif",
    novoUsuarioTitle: "Enregistrer Utilisateur",
    fieldNome: "Nom Complet",
    fieldUsername: "Nom d'Utilisateur",
    fieldEmail: "E-mail",
    fieldSenha: "Mot de passe",
    fieldRole: "Rôle / Poste",
    saveUser: "Enregistrer l'Utilisateur",
    userCreated: "Utilisateur créé avec succès !",
    novoProcessoTitle: "Nouveau Processus",
    fieldTipo: "Type de Processus",
    fieldModo: "Mode de Transport",
    fieldCliente: "Client",
    fieldOrigem: "Origine",
    fieldDestino: "Destination",
    fieldPais: "Pays",
    fieldCidade: "Ville / Port",
    fieldCarga: "Description de la Cargaison",
    fieldTipoCarga: "Type de Cargaison",
    tipoCargaGeral: "📦 Cargaison Générale",
    tipoCargaContentor: "🔲 Conteneur",
    fieldTipoContentor: "Taille du Conteneur",
    tipoContentor20: "20' (TEU)",
    tipoContentor40hc: "40' HC",
    fieldReferencias: "Références du Transport",
    fieldBL: "N° du BL",
    fieldAgencia: "Agence",
    fieldQtd: "Quantité",
    fieldUnidade: "Unité (KG, CBM...)",
    fieldUrgente: "Marquer comme Urgent",
    fieldEta: "ETA — Date d'Arrivée Estimée",
    fieldObs: "Observations",
    submitForApproval: "Soumettre pour Approbation",
    createDirect: "Créer et Approuver",
    processoCreated: "Processus créé avec succès !",
    selectCliente: "Sélectionner un client...",
    aprovacoesTitle: "Approbations en Attente",
    noPendingTitle: "Aucune approbation en attente",
    noPendingDesc: "Il n'y a aucun processus en attente d'approbation pour le moment.",
    approve: "✓ Approuver",
    reject: "✕ Rejeter",
    rejectNota: "Motif du Rejet",
    rejectPlaceholder: "Décrivez le motif du rejet...",
    approvedBadge: "Approuvé",
    rejectedBadge: "Rejeté",
    pendingBadge: "En attente",
    confirmApprove: (num) => `Approuver le processus ${num} ?`,
    confirmReject: (num) => `Rejeter le processus ${num} ?`,
    submittedBy: "Soumis par :",
    roleLabels: {
      admin: "Administrateur",
      operador: "Opérateur",
      supervisor: "Superviseur",
      terminal: "Opérateur Terminal",
      fronteira: "Agent Frontalier",
    },
  },
  recuperarSenha: {
    title: "Récupérer le Mot de Passe",
    subtitle: "Suivez les étapes ci-dessous pour réinitialiser votre mot de passe",
    step1Title: "Vérifier l'E-mail",
    step1Subtitle: "Saisissez votre e-mail enregistré dans le système",
    fieldEmail: "E-mail",
    fieldEmailPlaceholder: "exemple@entreprise.com",
    sendCodeBtn: "Envoyer le Code",
    backToLogin: "Retour à la Connexion",
    step2Title: "Code de Vérification",
    step2Subtitle: (email) => `Saisissez le code à 6 chiffres envoyé à ${email}`,
    fieldCode: "Code de Vérification",
    fieldCodePlaceholder: "000000",
    resendCode: "Renvoyer le code",
    resendCooldown: (s) => `Renvoi dans ${s}s`,
    verifyBtn: "Vérifier le Code",
    step3Title: "Nouveau Mot de Passe",
    step3Subtitle: "Définissez votre nouveau mot de passe",
    fieldNewPass: "Nouveau Mot de Passe",
    fieldConfirmPass: "Confirmer le Mot de Passe",
    saveBtn: "Enregistrer le Nouveau Mot de Passe",
    successTitle: "Mot de Passe Mis à Jour !",
    successMsg: "Votre mot de passe a été réinitialisé avec succès. Vous pouvez vous connecter avec le nouveau mot de passe.",
    loginBtn: "Aller à la Connexion",
    errEmailRequired: "L'e-mail est obligatoire.",
    errEmailInvalid: "Veuillez saisir une adresse e-mail valide.",
    errCodeRequired: "Le code de vérification est obligatoire.",
    errCodeLength: "Le code doit contenir 6 chiffres.",
    errPassRequired: "Le nouveau mot de passe est obligatoire.",
    errPassMin: "Le mot de passe doit contenir au moins 6 caractères.",
    errPassMatch: "Les mots de passe ne correspondent pas.",
  },
};

export const TRANSLATIONS: Record<Language, Translations> = { pt, fr };
