# DPKT-OPS — Regras de Negócio

**Versão:** 1.2.0  
**Data:** 3 de Julho de 2026  
**Sistema:** DPKT Transitário — Gestão de Operações Logísticas  
**Mercados:** Moçambique · Angola · Congo RDC · Portugal

---

## 1. Entidades Principais

### 1.1 Utilizadores
Um utilizador representa um funcionário da DPKT com acesso ao sistema.

**Atributos obrigatórios:** `nome`, `username` (único), `email` (único), `senha` (bcrypt), `role`  
**Atributos opcionais:** `avatar` (iniciais), `bloqueado`

**Regras:**
- O `username` e o `email` são únicos no sistema.
- A senha é sempre armazenada como hash bcrypt — nunca em texto simples.
- Um utilizador bloqueado (`bloqueado = true`) não pode autenticar-se.
- O `avatar` é gerado automaticamente a partir das iniciais do nome quando não fornecido.
- Um utilizador não pode eliminar a sua própria conta enquanto estiver autenticado sem confirmação explícita.
- Apenas o `admin` pode criar, bloquear/desbloquear ou eliminar outros utilizadores.

---

### 1.2 Clientes
Um cliente é uma empresa parceira — importadora, exportadora, agente ou ambos.

**Atributos obrigatórios:** `razaoSocial`, `tipoCliente`, `pais`  
**Atributos opcionais:** `nomeFantasia`, `nif`/`cnpj`, `endereço`, `contatos[]`

**Regras:**
- Um cliente pode ter múltiplos contactos (1:N).
- O campo de identificação fiscal varia por país:
  - Portugal / Moçambique → `NIF`
  - Brasil → `CNPJ`
  - Angola → NIF angolano (9 dígitos)
  - Congo RDC → formato `CD-KIN-AAAA-XXXXXX`
- Um cliente inactivo (`ativo = false`) não pode ser associado a novos processos.
- Apenas `admin` e `supervisor` podem criar ou editar clientes.
- A eliminação de um cliente só é permitida se não tiver processos associados.

---

### 1.3 Processos
Um processo é a unidade central do negócio — representa uma operação logística completa.

**Numeração:** `DPKT-{PREFIXO}-{ANO}-{SEQUÊNCIA}`

| Tipo | Prefixo |
|---|---|
| Importação | `IMP` |
| Exportação | `EXP` |
| Trânsito | `TRN` |
| Cabotagem | `CAB` |

Exemplo: `DPKT-IMP-2025-0141`

**Atributos obrigatórios:** `tipo`, `modo`, `clienteId`, `origemPais`, `destinoPais`, `cargaDescricao`

---

## 2. Tipos e Modos de Transporte

### 2.1 Tipos de Processo

| Tipo | Descrição | Fluxo de Status |
|---|---|---|
| `importacao` | Mercadoria entra no país do cliente | Fluxo Padrão |
| `exportacao` | Mercadoria sai do país do cliente | Fluxo Padrão |
| `transito` | Mercadoria passa por um país intermédio (Angola → Congo RDC) | Fluxo Trânsito |
| `cabotagem` | Transporte costeiro dentro do mesmo país | Fluxo Padrão |

### 2.2 Modos de Transporte

| Modo | Documento principal | Ícone |
|---|---|---|
| `maritimo` | Bill of Lading (BL) | 🚢 |
| `aereo` | Air Waybill (AWB) | ✈️ |
| `rodoviario` | CMR / Guia de transporte | 🚛 |
| `multimodal` | Combinação de documentos | 🔀 |

---

## 3. Fluxos de Status do Processo

### 3.1 Fluxo Padrão (Importação / Exportação / Cabotagem)

```
aguardando_embarque
        │
        ▼
   em_transito ◄──────────────────────────┐
        │                                  │
        ▼                                  │
aguardando_chegada                         │
        │                                  │
        ▼                                  │
  em_desembaraco ◄──────────────────────── problema
        │                                  ▲
        ▼                                  │
aguardando_entrega ──────────────────────►─┘
        │
        ▼
    entregue  ──── (estado final — sem transições)
        
aguardando_embarque ──► cancelado  (pode cancelar antes do embarque)
problema            ──► cancelado
```

**Transições permitidas:**

| Estado Actual | Próximos Estados Possíveis |
|---|---|
| `aguardando_embarque` | `em_transito`, `cancelado` |
| `em_transito` | `aguardando_chegada`, `problema` |
| `aguardando_chegada` | `em_desembaraco`, `problema` |
| `em_desembaraco` | `aguardando_entrega`, `problema` |
| `aguardando_entrega` | `entregue`, `problema` |
| `problema` | `em_transito`, `em_desembaraco`, `aguardando_entrega`, `cancelado` |
| `entregue` | *(nenhum — estado final)* |
| `cancelado` | *(nenhum — estado final)* |

---

### 3.2 Fluxo Trânsito (Angola → Congo RDC)

O fluxo de trânsito possui fases adicionais de natureza aduaneira e portuária, específicas da rota Angola → RDC (via porto de Luanda / Luvo).

```
aguardando_embarque
        │
        ▼
   legalizacao  ◄────────────────────────┐
        │                                 │
        ▼                                 │
 atracacao_navio ◄──────────────────────  problema
        │                                 ▲
        ▼                                 │
  descarga_navio ◄──────────────────────  │
        │                                 │
        ▼                                 │
  em_desembaraco ─────────────────────►──┘
        │
        ▼
   em_transito
        │
        ▼
    entregue
```

**Transições permitidas (Trânsito):**

| Estado Actual | Próximos Estados Possíveis |
|---|---|
| `aguardando_embarque` | `legalizacao`, `cancelado` |
| `legalizacao` | `atracacao_navio`, `problema` |
| `atracacao_navio` | `descarga_navio`, `problema` |
| `descarga_navio` | `em_desembaraco`, `problema` |
| `em_desembaraco` | `em_transito`, `problema` |
| `em_transito` | `entregue`, `problema` |
| `problema` | `legalizacao`, `atracacao_navio`, `descarga_navio`, `em_desembaraco`, `em_transito`, `cancelado` |

**Campos exclusivos do Trânsito:**
- `atracacaoData` — data de atracação do navio
- `descargaData` — data de descarga
- `terminalDescarga` — terminal onde a carga é descarregada

---

## 4. Fluxo de Aprovação de Processos

O sistema implementa um fluxo de aprovação de dois níveis para garantir controlo operacional.

```
  Supervisor cria processo
          │
          ▼
      rascunho  ──────────── (editável, não visível ao admin)
          │
          │  Supervisor submete para aprovação
          ▼
 pendente_aprovacao  ──────── (visível na fila do admin)
          │
    ┌─────┴─────┐
    ▼           ▼
aprovado     rejeitado
    │           │
    │           └── (nota de rejeição obrigatória)
    │               (processo volta a rascunho para edição)
    ▼
Processo activo no sistema
```

**Regras:**
- Apenas `supervisor` e `admin` podem criar processos.
- Um `supervisor` cria em estado `rascunho` e submete para `pendente_aprovacao`.
- Um `admin` pode criar um processo directamente como `aprovado`.
- A nota de rejeição é **obrigatória** quando o admin rejeita um processo.
- Um processo `rejeitado` volta a ser editável pelo supervisor.
- Um processo `aprovado` não pode retroceder no fluxo de aprovação.
- `operador` e `terminal` **não podem** criar processos — apenas visualizar.

---

## 5. Documentos

### 5.1 Tipos de Documento

| Código | Nome | Modo habitual |
|---|---|---|
| `bl` | Bill of Lading | Marítimo |
| `awb` | Air Waybill | Aéreo |
| `invoice` | Fatura Comercial | Todos |
| `packing_list` | Packing List | Todos |
| `certificado_origem` | Certificado de Origem | Todos |
| `di` | Declaração de Importação | Importação |
| `due` | Declaração Única de Exportação | Exportação |
| `licenca` | Licença de Importação | Importação |
| `certificado_sanidade` | Certificado Sanitário | Produtos alimentares/farmacêuticos |
| `outros` | Outros | Todos |

### 5.2 Estados dos Documentos

```
pendente → recebido → em_analise → aprovado
                                 → rejeitado
```

| Estado | Descrição |
|---|---|
| `pendente` | Documento solicitado mas não recebido |
| `recebido` | Documento entregue à DPKT |
| `em_analise` | Em análise (alfândega ou interna) |
| `aprovado` | Documento válido e aceite |
| `rejeitado` | Documento recusado — requer correcção |

**Regras:**
- Documentos com estado `rejeitado` ou `pendente` requerem atenção imediata e são destacados na lista.
- Cada documento está sempre associado a um processo.

---

### 5.3 Documentos de Desembaraço Aduaneiro

Quando um processo entra no estado `em_desembaraco`, é gerado automaticamente um checklist de 5 documentos aduaneiros:

| ID | Nome |
|---|---|
| `nota_desalfandegamento` | Nota de Desalfandegamento |
| `t1` | T1 |
| `fatura_porto` | Fatura do Porto |
| `acompanhamento_fiscal` | Acompanhamento Fiscal |
| `fatura_terminal` | Fatura do Terminal |

**Regras:**
- Cada item é marcado como `recebido: true/false`.
- A data de recebimento é registada quando marcado.
- O processo só pode avançar de `em_desembaraco` para o estado seguinte quando **todos** os documentos estiverem marcados como recebidos — esta restrição é aplicada no frontend para todos os roles.
- O `terminal` visualiza na checklist apenas os documentos ainda em falta (read-only); quando não há documentos em falta, a checklist não é exibida.
- O `terminal` só tem acesso ao botão de atualização de estado quando todos os documentos de desembaraço estiverem completos, podendo apenas avançar para `em_transito` (no fluxo trânsito).

---

## 6. Carga

Uma carga está sempre associada a um processo (1:1).

### 6.1 Tipos de Carga

| Tipo | Descrição | Campos adicionais |
|---|---|---|
| `carga_geral` | Break Bulk / RoRo / carga solta | — |
| `contentor` | Carga em contentor | `tipoContentor` |

### 6.2 Tamanhos de Contentor

| Código | Descrição |
|---|---|
| `20` | Contentor de 20 pés (TEU) |
| `40hc` | Contentor de 40 pés High Cube |

**Campos da Carga:**
- `descricao` — descrição da mercadoria (obrigatório)
- `ncm` — Nomenclatura Comum do Mercosul (Moçambique / Brasil)
- `hs` — HS Code (Harmonized System)
- `quantidade` + `unidade` (KG, CBM, UNID, FCL, etc.)
- `pesoBruto` / `pesoLiquido` em KG
- `volumeCbm` em m³
- `containers[]` — números dos contentores
- `valor` + `moeda` — valor declarado da carga

---

## 7. Incoterms Suportados

O sistema suporta todos os 11 Incoterms 2020:

| Grupo | Incoterms |
|---|---|
| Saída da fábrica | EXW |
| Transporte principal não pago | FCA, FAS, FOB |
| Transporte principal pago | CFR, CIF, CPT, CIP |
| Destino | DAP, DPU, DDP |

---

## 8. Tracking de Eventos

Cada processo possui um histórico cronológico de eventos de tracking.

**Campos de um evento:**
- `data` — data do evento (ISO)
- `local` — local físico (porto, cidade, país)
- `descricao` — descrição do acontecimento
- `status` — estado do processo no momento do evento
- `concluido` — `true` se o evento já ocorreu, `false` se é previsto

**Regras:**
- Eventos são ordenados cronologicamente por `data` + `created_at`.
- Eventos futuros (`concluido = false`) representam etapas previstas.
- O estado actual do processo deve corresponder ao último evento concluído.

---

## 9. Papéis de Utilizador e Permissões

### 9.1 Definição dos Papéis

| Role | Nome | Âmbito |
|---|---|---|
| `admin` | Administrador | Acesso total ao sistema |
| `supervisor` | Supervisor | Gestão operacional + criação de processos |
| `operador` | Operador | Visualização + actualização de status |
| `terminal` | Operador Terminal | Visualização; pode avançar `em_desembaraco → em_transito` **apenas** quando todos os documentos de desembaraço estiverem marcados como recebidos |
| `fronteira` | Func. da Fronteira | Actualização restrita: só pode marcar `em_transito` → `entregue` |

### 9.2 Matriz de Permissões

| Acção | admin | supervisor | operador | terminal | fronteira |
|---|:---:|:---:|:---:|:---:|:---:|
| Ver dashboard | ✅ | ✅ | ✅ | ✅ | ✅ |
| Ver processos | ✅ | ✅ | ✅ | ✅ | ✅ |
| Criar processo | ✅ | ✅ | ❌ | ❌ | ❌ |
| Editar processo | ✅ | ✅* | ❌ | ❌ | ❌ |
| Actualizar status do processo | ✅ | ✅ | ✅ | ⚠️*** | ⚠️** |
| Marcar docs de desembaraço | ✅ | ✅ | ✅ | ❌ | ❌ |
| Ver docs de desembaraço (em falta) | ✅ | ✅ | ✅ | ✅ | ❌ |
| Aprovar / Rejeitar processo | ✅ | ❌ | ❌ | ❌ | ❌ |
| Submeter processo para aprovação | ❌ | ✅ | ❌ | ❌ | ❌ |
| Ver documentos | ✅ | ✅ | ✅ | ✅ | ❌ |
| Gerir documentos | ✅ | ✅ | ✅ | ❌ | ❌ |
| Ver clientes | ✅ | ✅ | ✅ | ❌ | ❌ |
| Criar / Editar clientes | ✅ | ✅ | ❌ | ❌ | ❌ |
| Eliminar clientes | ✅ | ❌ | ❌ | ❌ | ❌ |
| Ver tracking | ✅ | ✅ | ✅ | ✅ | ❌ |
| Gerir utilizadores | ✅ | ❌ | ❌ | ❌ | ❌ |
| Bloquear utilizadores | ✅ | ❌ | ❌ | ❌ | ❌ |
| Aceder painel admin | ✅ | ✅*** | ❌ | ❌ | ❌ |

> \* `supervisor` só pode editar processos em estado `rascunho` ou `rejeitado`.  
> \*\* `fronteira` só pode actualizar o status de processos em estado `em_transito` — e a única transição disponível é `entregue`.  
> \*\*\* `terminal` só pode avançar de `em_desembaraco` para `em_transito` quando **todos** os documentos de desembaraço estiverem marcados como recebidos. Nos restantes estados não tem acesso ao botão de atualização. Na checklist, visualiza apenas os documentos ainda em falta (read-only).  
> \*\*\*\* `supervisor` acede ao painel admin apenas para submeter processos — não vê a fila de aprovações.

---

## 10. Dashboard — Métricas

O dashboard apresenta em tempo real as seguintes estatísticas:

| Métrica | Definição |
|---|---|
| `totalAtivos` | Processos com status ≠ `entregue` e ≠ `cancelado` **e** `aprovacaoStatus = 'aprovado'` |
| `emTransito` | Processos com status `em_transito` (apenas aprovados) |
| `emDesembaraco` | Processos com status `em_desembaraco` (apenas aprovados) |
| `entreguesHoje` | Processos entregues no dia actual (apenas aprovados) |
| `urgentes` | Processos activos com `urgente = true` (apenas aprovados) |
| `problemasAtivos` | Processos com status `problema` (apenas aprovados) |
| `processosSemanais` | Processos criados nos últimos 7 dias |

> **Regra:** Processos em estado `rascunho`, `pendente_aprovacao` ou `rejeitado` **não são contabilizados** em nenhuma métrica do dashboard. Apenas o separador **Processos** os exibe, numa secção separada.

### 10.1 Visibilidade por Ecrã

| Ecrã | Processos aprovados | Processos pendentes/rascunho |
|---|---|---|
| Dashboard (métricas) | ✅ Contabilizados | ❌ Excluídos |
| Processos Activos | ✅ Visíveis | ❌ Ocultados |
| Separador Processos | ✅ Listados | ✅ Secção dedicada + badge |
| Admin > Aprovações | ❌ N/A | ✅ Fila completa |

---

## 11. Idiomas

O sistema suporta dois idiomas, seleccionáveis pelo utilizador:

| Código | Idioma | Mercado |
|---|---|---|
| `pt` | Português | Angola, Moçambique, Portugal |
| `fr` | Français | Congo RDC |

**Regra:** A preferência de idioma é armazenada localmente no dispositivo e aplicada a toda a interface, incluindo labels, mensagens de erro e botões.

---

## 12. Marcação de Urgência

Um processo pode ser marcado como **urgente** (`urgente = true`).

**Regras:**
- Processos urgentes são destacados visualmente (badge ⚡ URGENTE).
- No dashboard, o contador de urgentes é um KPI de alerta.
- Qualquer utilizador com permissão de edição pode marcar/desmarcar a urgência.

---

## 13. Regras de Integridade

1. Um processo **não pode** ser eliminado — apenas cancelado (`status = cancelado`).
2. Um processo nos estados `entregue` ou `cancelado` é **imutável** (sem transições de status).
3. Um cliente com processos associados **não pode** ser eliminado.
4. A numeração de processos (`numero`) é **única e imutável** após criação.
5. Toda a actualização de status gera automaticamente um **evento de tracking**.
6. O `updated_at` dos processos é actualizado automaticamente em cada alteração.
7. Senhas têm comprimento mínimo de **6 caracteres** (validação no cliente).
8. O `username` do utilizador admin **não pode** ser alterado por outro utilizador.
9. O papel `fronteira` **não pode** actualizar o status de processos que não estejam em `em_transito`.
10. O papel `fronteira` **não pode** aceder aos separadores de Documentos, Clientes ou Tracking.

---

## 14. Rotas do Sistema

```
/                     → Splash / Verificação de autenticação
/login                → Ecrã de autenticação
/(tabs)/              → Área principal (requer autenticação)
  index               → Dashboard
  processos           → Lista de processos (aprovados + secção pendentes)
  tracking            → Tracking por número de processo
  documentos          → Lista de documentos
  clientes            → Lista de clientes
/processos-ativos     → Processos activos (acesso rápido do dashboard)
/admin/               → Área de administração (admin + supervisor)
  index               → Painel admin
  aprovacoes          → Fila de aprovações (apenas admin)
  novo-processo       → Criação de processo
  novo-cliente        → Criação de cliente
  editar-processo     → Edição de processo existente (apenas admin, via id na query string)
  usuarios            → Gestão de utilizadores (apenas admin)
```

---

## 15. Campos Enriquecidos nos Cartões de Aprovação

Quando um processo se encontra em estado `pendente_aprovacao`, o cartão exibido no separador Processos apresenta:

| Campo | Descrição |
|---|---|
| Badge ⋯ `Aguardando Aprovação` | Identifica visualmente o estado pendente |
| BL + Agência | Número de Bill of Lading e linha marítima, separados por ` \| ` |
| Nome do criador | Nome do utilizador que submeteu o processo |

**Regras:**
- O admin pode clicar no cartão pendente para navegar para `/admin/editar-processo?id=<id>` e editar antes de aprovar.
- O BL e a agência só são exibidos se preenchidos.

---

*Documento actualizado em 29 de Junho de 2026*
