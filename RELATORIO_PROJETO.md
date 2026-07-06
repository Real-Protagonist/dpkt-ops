# DPKT-OPS — Relatório de Documentação do Projecto

**Versão:** 1.5.0  
**Data:** 3 de Julho de 2026  
**Empresa:** DPKT Transitário  
**Plataforma de Produção:** https://dpkttransitario.com/dpkt-ops  

---

## 1. Visão Geral

O **DPKT-OPS** é uma aplicação móvel de gestão de operações de transitário, desenvolvida para a empresa DPKT Transitário. A plataforma permite gerir processos logísticos (importação, exportação, trânsito, cabotagem), clientes, documentos, utilizadores e tracking de envios em tempo real.

---

## 2. Arquitectura do Sistema

```
┌─────────────────────────────────────────────────────┐
│              APLICAÇÃO MÓVEL (Expo / RN)             │
│   React Native 0.81.5  ·  Expo ~54.0.34             │
│   TypeScript ~5.9  ·  Expo Router ~6.0               │
└──────────────────────┬──────────────────────────────┘
                       │ HTTPS REST JSON
┌──────────────────────▼──────────────────────────────┐
│              API PHP (Hostinger / LiteSpeed)         │
│   PHP 7.4.33  ·  URL: dpkttransitario.com/dpkt-ops  │
│   Ficheiros: login · processos · clientes ·          │
│              documentos · eventos · utilizadores ·   │
│              desembaraco · recuperar-senha           │
└──────────────────────┬──────────────────────────────┘
                       │ PDO (MySQL)
┌──────────────────────▼──────────────────────────────┐
│              BASE DE DADOS MySQL                     │
│   Schema: dpkt_transitario  ·  Charset: utf8mb4     │
│   Tabelas: utilizadores · clientes · processos ·     │
│            documentos · eventos_tracking ·           │
│            carga · documentos_desembaraco ·          │
│            recuperacao_senha                         │
└─────────────────────────────────────────────────────┘
```

### Stack Tecnológico

| Camada | Tecnologia | Versão |
|---|---|---|
| Mobile | React Native | 0.81.5 |
| Framework | Expo | ~54.0.34 |
| Roteamento | Expo Router | ~6.0.23 |
| Linguagem | TypeScript | ~5.9.2 |
| Navegação | React Navigation (Bottom Tabs) | ^7.4.0 |
| Backend | PHP | 7.4.33 |
| Servidor | LiteSpeed (Hostinger) | — |
| Base de Dados | MySQL / MariaDB | — |
| ORM/Driver | PDO Singleton | — |

---

## 3. Estrutura do Projecto

```
dpkt-ops/
├── app/                        # Rotas (Expo Router)
│   ├── _layout.tsx             # Root layout — Providers globais
│   ├── index.tsx               # Splash / ecrã inicial
│   ├── login.tsx               # Ecrã de autenticação
│   ├── processos-ativos.tsx    # Lista de processos activos
│   ├── recuperar-senha.tsx     # Recuperação de senha (OTP multi-step)
│   └── processo-detalhe.tsx    # Detalhe de processo (todos os roles)
│   ├── (tabs)/                 # Tabs protegidos
│   │   ├── _layout.tsx         # Layout com header + drawer
│   │   ├── index.tsx           # Dashboard
│   │   ├── processos.tsx       # Gestão de processos
│   │   ├── clientes.tsx        # Gestão de clientes
│   │   ├── documentos.tsx      # Gestão de documentos
│   │   └── tracking.tsx        # Tracking de envios
│   └── admin/                  # Área administrativa
│       ├── _layout.tsx
│       ├── index.tsx           # Painel admin
│       ├── aprovacoes.tsx      # Fluxo de aprovação
│       ├── novo-cliente.tsx    # Criação de cliente
│       ├── novo-processo.tsx   # Criação de processo
│       ├── usuarios.tsx        # Gestão de utilizadores
│       └── editar-processo.tsx # Edição de processo (admin)
├── api/                        # Backend PHP
│   ├── login.php
│   ├── processos.php
│   ├── clientes.php
│   ├── documentos.php
│   ├── eventos.php
│   ├── utilizadores.php
│   ├── desembaraco.php
│   ├── recuperar-senha.php     # OTP email + redefinição de senha
│   ├── .env                    # Credenciais DB + SMTP (nunca commitar)
│   ├── .htaccess
│   ├── config/
│   │   └── database.php        # Singleton PDO + leitura .env
│   └── utils/
│       └── Response.php        # Helper JSON + CORS
├── components/                 # Componentes reutilizáveis
├── constants/
│   ├── api.ts                  # API_BASE + apiFetch + mappers
│   ├── colors.ts
│   ├── theme.ts
│   └── translations.ts
├── contexts/
│   ├── auth-context.tsx        # Autenticação global
│   ├── processos-context.tsx
│   ├── clientes-context.tsx
│   └── language-context.tsx
├── types/
│   └── logistics.ts            # Tipos do domínio logístico
└── database/
    ├── dpkt_schema.sql         # Script DDL completo
    ├── create_user.sql
    ├── migrate_v1_4.sql         # Tabela recuperacao_senha
    └── genhashes.php
```

---

## 4. Módulos da Aplicação

### 4.1 Autenticação
- Login por `username` ou `email` com verificação `password_verify()` (bcrypt)
- Controlo de acesso por `role`: `admin`, `supervisor`, `operador`, `terminal`, **`fronteira`**
- Bloqueio de conta (`bloqueado = 1`)
- Estado global via `AuthContext` (React Context API)

### 4.2 Processos Logísticos
**Tipos:** `importacao` · `exportacao` · `transito` · `cabotagem`  
**Modos:** `maritimo` · `aereo` · `rodoviario` · `multimodal`  

**Estados do processo:**

| Estado | Descrição |
|---|---|
| `aguardando_embarque` | Aguardando embarque |
| `em_transito` | Em trânsito |
| `aguardando_chegada` | Aguardando chegada |
| `em_desembaraco` | Em desembaraço aduaneiro |
| `aguardando_entrega` | Aguardando entrega |
| `entregue` | Entregue |
| `cancelado` | Cancelado |
| `problema` | Problema / Alerta |
| `legalizacao` | Legalização (fluxo trânsito) |
| `atracacao_navio` | Atracação do navio (fluxo trânsito) |
| `descarga_navio` | Descarga do navio (fluxo trânsito) |

**Fluxo de aprovação:** `rascunho` → `pendente_aprovacao` → `aprovado` / `rejeitado`

> Processos **não aprovados** (`rascunho`, `pendente_aprovacao`, `rejeitado`) são ocultados do dashboard e dos ecrãs de processos activos. Apenas o separador **Processos** os exibe, numa secção dedicada "Aguardando Aprovação" com badge de contagem no ícone do separador.

### 4.3 Endpoints da API REST

| Método | Endpoint | Descrição |
|---|---|---|
| `POST` | `/api/login.php` | Autenticação |
| `GET/POST` | `/api/processos.php` | Listar / Criar processos |
| `GET/PUT/PATCH/DELETE` | `/api/processos.php/{id}` | Detalhar / Actualizar / Cancelar |
| `GET/POST` | `/api/clientes.php` | Listar / Criar clientes |
| `GET/PUT/DELETE` | `/api/clientes.php/{id}` | Detalhar / Actualizar / Eliminar |
| `GET/POST` | `/api/documentos.php` | Listar / Criar documentos |
| `GET/PUT/DELETE` | `/api/documentos.php/{id}` | Gerir documento |
| `GET/POST` | `/api/eventos.php` | Listar / Criar eventos de tracking |
| `GET/POST` | `/api/utilizadores.php` | Listar / Criar utilizadores |
| `GET/PUT/PATCH/DELETE` | `/api/utilizadores.php/{id}` | Gerir utilizador |
| `GET/PATCH` | `/api/desembaraco.php/{processoId}` | Gerir documentos de desembaraço |
| `POST` | `/api/recuperar-senha.php` | Recuperação de senha via OTP email |

> **Nota:** Os ficheiros PHP devem ser acedidos com a extensão `.php` explícita — o Hostinger/LiteSpeed não faz rewrite automático sem extensão.

#### Recuperação de Senha — Acções

| Acção (`action`) | Descrição |
|---|---|
| `solicitar` | Gera código OTP 6 dígitos, armazena na BD, envia email SMTP |
| `verificar` | Valida o código sem o consumir (para avançar no wizard) |
| `redefinir` | Valida + consome código + actualiza `senha_hash` com bcrypt |

### 4.4 Base de Dados — Tabelas Principais

| Tabela | Descrição |
|---|---|
| `utilizadores` | Utilizadores do sistema (bcrypt, roles) |
| `clientes` | Clientes / empresas parceiras |
| `cliente_contatos` | Contactos por cliente (1:N) |
| `processos` | Processos logísticos |
| `carga` | Informação de carga por processo |
| `carga_containers` | Números de contentores |
| `documentos` | Documentos associados a processos |
| `documentos_desembaraco` | Sub-estados do desembaraço aduaneiro |
| `eventos_tracking` | Histórico de eventos de tracking |
| `recuperacao_senha` | Tokens OTP para recuperação de senha (TTL 15 min, máx 3 tentativas) |

---

## 5. Configuração do Servidor

### 5.1 Variáveis de Ambiente (`.env`)
O ficheiro `.env` deve ser colocado em `/dpkt-ops/api/.env` no servidor:

```ini
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=dpkt_transitario
DB_USER=<utilizador_mysql>
DB_PASS=<password_mysql>

# Configuração SMTP para recuperação de senha
MAIL_HOST=smtp.hostinger.com
MAIL_PORT=587
MAIL_USERNAME=noreply@dpkttransitario.com
MAIL_PASSWORD=<password_email>
MAIL_FROM=noreply@dpkttransitario.com
MAIL_FROM_NAME=DPKT Transitário
```

> **Importante:** O ficheiro `.env` é lido via sistema de ficheiros pelo PHP (`__DIR__`). Nunca deve ser acessível via URL pública.

> **SMTP:** O PHP usa `stream_socket_client` com STARTTLS na porta 587 (sem Composer/PHPMailer). Fallback para `mail()` nativo se as variáveis SMTP não estiverem definidas.

### 5.2 `.htaccess` (`/api/.htaccess`)
```apache
Options -Indexes
Options +FollowSymLinks

# Permitir acesso a todos
<IfModule mod_authz_core.c>
    Require all granted
</IfModule>
<IfModule !mod_authz_core.c>
    Order allow,deny
    Allow from all
</IfModule>

# CORS via mod_headers
<IfModule mod_headers.c>
    Header always set Access-Control-Allow-Origin "*"
    Header always set Access-Control-Allow-Methods "GET, POST, PUT, PATCH, DELETE, OPTIONS"
    Header always set Access-Control-Allow-Headers "Content-Type, Authorization, X-Requested-With"
    Header always set Access-Control-Max-Age "86400"
</IfModule>

RewriteEngine On
RewriteBase /dpkt-ops/api/
RewriteCond %{REQUEST_METHOD} OPTIONS
RewriteRule .* - [R=204,L]
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule ^([a-z_]+)(/.*)?$ $1.php [L,QSA]
```

---

## 6. Erros Encontrados e Soluções

### Erro 1 — `500 Internal Server Error` (corpo vazio)
**Data:** 28 de Junho de 2026  
**Sintoma:** `HTTP/1.1 500 Internal Server Error` com `Content-Length: 0` e `Content-Type: text/html`

**Causa Raiz:**  
Incompatibilidade de versão PHP. O código foi escrito com funções do **PHP 8.0+**, mas o servidor Hostinger corre **PHP 7.4.33**:

| Ficheiro | Código incompatível | PHP Requerido |
|---|---|---|
| `api/config/database.php` | `str_starts_with($line, '#')` | PHP 8.0+ |
| `api/utils/Response.php` | `mixed` como tipo de parâmetro | PHP 8.0+ |

**Solução:**

`database.php` — substituir `str_starts_with()`:
```php
// ANTES (PHP 8.0+)
if ($line === '' || str_starts_with($line, '#')) {

// DEPOIS (PHP 7.4+)
if ($line === '' || strncmp($line, '#', 1) === 0) {
```

`Response.php` — remover o tipo `mixed`:
```php
// ANTES (PHP 8.0+)
public static function ok(mixed $dados, string $mensagem = 'OK'): void
public static function created(mixed $dados, string $mensagem = 'Criado com sucesso.'): void

// DEPOIS (PHP 7.4+)
public static function ok($dados, string $mensagem = 'OK'): void
public static function created($dados, string $mensagem = 'Criado com sucesso.'): void
```

---

### Erro 2 — `400 Bad Request — "JSON inválido no corpo do pedido"`
**Data:** 28 de Junho de 2026  
**Sintoma:** API responde JSON válido mas rejeita o corpo do pedido nos testes locais

**Causa Raiz:**  
Problema de escape de aspas duplas no `curl.exe` quando executado a partir do **PowerShell no Windows**. O PowerShell não interpreta `\"` da mesma forma que bash/cmd, resultando em JSON malformado enviado ao servidor.

**Não foi** um erro do código PHP nem do servidor.

**Solução (para testes locais):**
```powershell
# Enviar o body como bytes UTF-8 via Invoke-RestMethod
Invoke-RestMethod `
  -Uri "https://dpkttransitario.com/dpkt-ops/api/login.php" `
  -Method POST `
  -ContentType "application/json; charset=utf-8" `
  -Body ([System.Text.Encoding]::UTF8.GetBytes('{"username":"admin","senha":"Admi@123"}'))
```

---

### Erro 4 — `Text string must be rendered inside <Text>`
**Data:** 29 de Junho de 2026  
**Sintoma:** Crash da aplicação ao abrir o ecrã de login em dispositivos com nova arquitectura Hermes

**Causa Raiz:**  
Espaço em branco (whitespace implícito) entre dois elementos JSX adjacentes em `app/login.tsx`. O Hermes (novo JSX runtime) trata o espaço entre `</Text>` e `<Pressable>` como string de texto não contida num `<Text>`.

**Solução:**  
Colocar cada elemento JSX em linha separada (ou separados por `{' '}` explícito):
```tsx
// ANTES (crashava)
</Text><Pressable ...>

// DEPOIS (correcto)
</Text>
<Pressable ...>
```

---

### Erro 5 — `SyntaxError: process-card.tsx (46:53) Unexpected character`
**Data:** 29 de Junho de 2026  
**Sintoma:** Metro/Hermes rejeita o bundle com erro de sintaxe na linha 46, coluna 53 de `components/process-card.tsx`

**Causa Raiz:**  
Carácter Unicode `│` (U+2502 — Box Drawings Light Vertical) usado como separador visual dentro de uma string JSX literal. O bundler Hermes não aceita caracteres de desenho de caixas (U+2500–U+257F) dentro de string literals.

**Solução:**
```tsx
// ANTES (causava SyntaxError)
BL: {processo.bl}{processo.agencia ? "  │  " + processo.agencia : ""}

// DEPOIS (correcto)
BL: {processo.bl}{processo.agencia ? " | " + processo.agencia : ""}
```

---

### Erro 3 — `401 Unauthorized — "Utilizador ou senha incorrectos"`
**Data:** 28 de Junho de 2026  
**Sintoma:** Servidor responde correctamente mas rejeita as credenciais

**Causa Raiz:**  
O utilizador `admin` com a senha `Admi@123` não existe na tabela `utilizadores` da base de dados em produção.

**Solução:**  
Inserir o utilizador admin na base de dados via painel MySQL do Hostinger:
```sql
INSERT INTO utilizadores (id, nome, username, email, senha_hash, role, avatar, bloqueado, created_at)
VALUES (
  UUID(),
  'Administrador',
  'admin',
  'admin@dpkttransitario.com',
  '$2y$12$...', -- hash bcrypt gerado com password_hash('Admi@123', PASSWORD_BCRYPT)
  'admin',
  'AD',
  0,
  CURDATE()
);
```

> Para gerar o hash, usar o ficheiro `database/genhashes.php` já existente no projecto.

---

## 7. Estado Actual do Projecto

| Componente | Estado |
|---|---|
| Ligação HTTPS ao servidor | ✅ Funcional |
| PHP parsing e execução | ✅ Funcional |
| Headers CORS | ✅ Configurados |
| Ligação à base de dados | ✅ Funcional |
| Autenticação (login) | ✅ Funcional |
| Role `fronteira` | ✅ Implementado (frontend + backend + schema) |
| Fluxo de aprovação (visibilidade) | ✅ Processos não aprovados ocultados do dashboard |
| Badge de aprovações pendentes | ✅ Separador Processos com contador |
| Cards de aprovação pendente | ✅ Mostra BL, agência e nome do criador |
| Edição de processo (admin) | ✅ Ecrã `/admin/editar-processo` implementado |
| Recuperação de senha | ✅ OTP por email (3 passos), SMTP autenticado, TTL 15 min |
| Ecrã de detalhe do processo | ✅ `/processo-detalhe` — leitura completa, todos os roles |
| Dashboard por role | ✅ Terminal (desembaraço), Fronteira (trânsito), Operador (ativos recentes) |
| Filtro concluídos/cancelados | ✅ Chips na lista de processos |
| Navegação ProcessCard → Detalhe | ✅ Todos os roles clicam num card e abrem o detalhe |
| Banner Concluído (ProcessCard + detalhe) | ✅ Selo verde "Concluído"; badge urgente ocultado em processos concluídos |
| Filtro "Aguardando Aprovação" | ✅ Chip na lista de processos; badge de contagem no ícone do separador |
| Fronteira Destino no detalhe | ✅ Campo `fronteira` visível em Info Geral e secção Carga (fluxo trânsito) |
| AgenciaCombobox — opção "Outro" | ✅ Inserção manual de agência; sempre no fundo da lista; botão "Voltar à lista" |
| Pull-to-refresh no dashboard | ✅ Refresh de processos e clientes ao puxar para baixo |
| Desembaraço interactivo em processo-detalhe | ✅ Toggle de documentos directamente no ecrã de detalhe |
| Terminal role — acesso restrito | ✅ View-only em todos os estados; checklist mostra apenas docs em falta (read-only) |
| Terminal role — avanço em_desembaraco | ✅ Botão aparece **apenas** quando todos os docs de desembaraço estão completos; transição exclusiva: `em_desembaraco → em_transito` |
| Aplicação móvel | ✅ Build configurado (EAS Project ID: `5ef0e7ce-c372-4117-836c-bf8710310379`) |

---

## 8. Gráfico de Funcionalidades (Play Console)

A imagem abaixo é o **Feature Graphic** (1024 × 500 px) para publicação na Google Play Store. Deve ser exportada como PNG antes de ser submetida na consola.

> Ficheiro fonte: [`assets/images/feature-graphic.svg`](assets/images/feature-graphic.svg)

![Feature Graphic DPKT-OPS](assets/images/feature-graphic.svg)

**Especificações para o Play Console:**

| Campo | Valor |
|---|---|
| Tipo de ficheiro | PNG (converter o SVG) |
| Dimensões | 1024 × 500 px |
| Tamanho máximo | 1 MB |
| Formato de cor | RGB (sem transparência) |

> Para converter: abrir o SVG no browser (Chrome/Edge) → clique direito → "Guardar como imagem" **ou** usar Inkscape/Figma para exportar como PNG 1024×500.

---

## 9. Histórico de Versões

| Versão | Data | Alterações |
|---|---|---|
| 1.0.0 | 28 Jun 2026 | Versão inicial — deploy servidor, correções PHP 7.4 |
| 1.1.0 | 29 Jun 2026 | Role `fronteira`; fluxo aprovação; editar-processo; fix SyntaxError; fix login Text |
| 1.2.0 | 30 Jun 2026 | Recuperação de senha: OTP email multi-step, SMTP stream_socket_client, migração BD |
| 1.3.0 | 30 Jun 2026 | Filtros concluído/cancelado na lista de processos |
| 1.4.0 | 30 Jun 2026 | Ecrã detalhe do processo; dashboard por role; navegação ProcessCard → Detalhe |

---

## 10. Próximos Passos

1. **Migração BD v1.4** — executar `database/migrate_v1_4.sql` em produção para criar a tabela `recuperacao_senha`
2. **Configurar `.env` SMTP** — adicionar variáveis `MAIL_*` no servidor com credenciais reais do Hostinger
3. **Push Notifications** — integrar Expo Push Notifications para alertas de mudança de estado
4. **Relatórios / Export PDF** — gerar PDF de processo para partilha com clientes
5. **Comentários em processos** — thread de comentários internos por processo
6. **Filtro por data** — filtro de intervalo de datas na lista de processos
7. **ComboBox de agência** — campo agência em `novo-processo.tsx` e `editar-processo.tsx` como lista de linhas marítimas + texto livre
8. **Verificar versão PHP** no Hostinger — considerar actualizar para PHP 8.1+
9. **Proteger o ficheiro `.env`** no servidor (confirmar que não é acessível via URL)
10. **Submissão Play Console** — usar o feature graphic gerado, preencher metadados, screenshots
11. **Testes de integração** — validar todos os endpoints com utilizadores dos 5 papéis

---

*Relatório actualizado em 30 de Junho de 2026*
