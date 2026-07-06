<?php
/**
 * DPKT-TRANSITARIO — API: Recuperação de Senha
 *
 * POST /api/recuperar-senha
 * Body: { "acao": "solicitar"|"verificar"|"redefinir", ... }
 *
 * ─── Acções ───────────────────────────────────────────────────
 *   solicitar  { email }               → gera código OTP e envia por e-mail
 *   verificar  { email, codigo }       → valida o código (não o consome)
 *   redefinir  { email, codigo, nova_senha, confirmar_senha }
 *                                      → valida código e actualiza senha
 * ─────────────────────────────────────────────────────────────
 * Regras de segurança:
 *   • Código OTP de 6 dígitos, válido 15 minutos.
 *   • Máximo 3 tentativas por código antes de invalidar.
 *   • Apenas 1 pedido activo por e-mail (invalida anteriores).
 *   • Resposta genérica para "email não encontrado" (evita
 *     enumeração de utilizadores).
 */

require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/utils/Response.php';

Response::setCorsHeaders();

if (Response::method() !== 'POST') {
    Response::badRequest('Apenas POST é suportado neste endpoint.');
}

$body = Response::getBody();
$acao = trim($body['acao'] ?? '');

switch ($acao) {
    case 'solicitar':
        handleSolicitar($body);
        break;
    case 'verificar':
        handleVerificar($body);
        break;
    case 'redefinir':
        handleRedefinir($body);
        break;
    default:
        Response::badRequest('Acção inválida. Use: solicitar, verificar ou redefinir.');
}

// ─────────────────────────────────────────────────────────────
// PASSO 1 — Solicitar código OTP
// ─────────────────────────────────────────────────────────────
function handleSolicitar(array $body): void
{
    $email = strtolower(trim($body['email'] ?? ''));

    if (empty($email) || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        Response::badRequest('Endereço de e-mail inválido.');
    }

    $db = Database::getInstance()->getConnection();

    // Verificar se o e-mail existe na tabela utilizadores
    $stmt = $db->prepare(
        'SELECT id, nome FROM utilizadores WHERE email = ? AND bloqueado = 0 LIMIT 1'
    );
    $stmt->execute([$email]);
    $user = $stmt->fetch();

    // Resposta genérica — não revelar se o e-mail existe
    if (!$user) {
        Response::ok(
            ['enviado' => true],
            'Se o e-mail estiver registado, receberá um código de verificação.'
        );
    }

    // Invalidar pedidos anteriores para este e-mail
    $db->prepare('UPDATE recuperacao_senha SET usado = 1 WHERE email = ? AND usado = 0')
       ->execute([$email]);

    // Gerar código OTP de 6 dígitos
    $codigo    = str_pad((string)random_int(0, 999999), 6, '0', STR_PAD_LEFT);
    $id        = bin2hex(random_bytes(16));
    $expiraEm  = date('Y-m-d H:i:s', strtotime('+15 minutes'));

    $insert = $db->prepare(
        'INSERT INTO recuperacao_senha (id, email, codigo, tentativas, usado, expira_em)
         VALUES (?, ?, ?, 0, 0, ?)'
    );
    $insert->execute([$id, $email, $codigo, $expiraEm]);

    // Enviar e-mail com o código
    $enviado = enviarEmailCodigo($email, $user['nome'], $codigo);

    if (!$enviado) {
        // Invalidar o registo criado para não ficar código sem entrega
        $db->prepare('UPDATE recuperacao_senha SET usado = 1 WHERE id = ?')
           ->execute([$id]);
        Response::serverError('Não foi possível enviar o e-mail. Tente novamente.');
    }

    Response::ok(
        ['enviado' => true],
        'Se o e-mail estiver registado, receberá um código de verificação.'
    );
}

// ─────────────────────────────────────────────────────────────
// PASSO 2 — Verificar código OTP
// ─────────────────────────────────────────────────────────────
function handleVerificar(array $body): void
{
    $email  = strtolower(trim($body['email'] ?? ''));
    $codigo = trim($body['codigo'] ?? '');

    if (empty($email) || empty($codigo)) {
        Response::badRequest('E-mail e código são obrigatórios.');
    }

    $erros = verificarCodigo($email, $codigo, false);
    if ($erros) {
        http_response_code(400);
        echo json_encode([
            'sucesso'  => false,
            'mensagem' => $erros,
            'dados'    => null,
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    Response::ok(['valido' => true], 'Código válido.');
}

// ─────────────────────────────────────────────────────────────
// PASSO 3 — Redefinir senha
// ─────────────────────────────────────────────────────────────
function handleRedefinir(array $body): void
{
    $email          = strtolower(trim($body['email'] ?? ''));
    $codigo         = trim($body['codigo'] ?? '');
    $novaSenha      = $body['nova_senha'] ?? '';
    $confirmarSenha = $body['confirmar_senha'] ?? '';

    if (empty($email) || empty($codigo) || empty($novaSenha) || empty($confirmarSenha)) {
        Response::badRequest('Todos os campos são obrigatórios.');
    }

    if ($novaSenha !== $confirmarSenha) {
        Response::badRequest('As senhas não coincidem.');
    }

    if (mb_strlen($novaSenha) < 6) {
        Response::badRequest('A senha deve ter pelo menos 6 caracteres.');
    }

    // Validar e consumir o código
    $erros = verificarCodigo($email, $codigo, true);
    if ($erros) {
        http_response_code(400);
        echo json_encode([
            'sucesso'  => false,
            'mensagem' => $erros,
            'dados'    => null,
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $db   = Database::getInstance()->getConnection();
    $hash = password_hash($novaSenha, PASSWORD_BCRYPT);

    $upd = $db->prepare('UPDATE utilizadores SET senha_hash = ? WHERE email = ?');
    $upd->execute([$hash, $email]);

    if ($upd->rowCount() === 0) {
        Response::serverError('Não foi possível actualizar a senha. Tente novamente.');
    }

    Response::ok(['actualizado' => true], 'Senha actualizada com sucesso.');
}

// ─────────────────────────────────────────────────────────────
// Auxiliar — Verificar código (com ou sem consumo)
// Retorna string de erro ou null se válido.
// ─────────────────────────────────────────────────────────────
function verificarCodigo(string $email, string $codigo, bool $consumir): ?string
{
    $db = Database::getInstance()->getConnection();

    $stmt = $db->prepare(
        'SELECT id, codigo, tentativas, expira_em
         FROM recuperacao_senha
         WHERE email = ? AND usado = 0
         ORDER BY created_at DESC
         LIMIT 1'
    );
    $stmt->execute([$email]);
    $reg = $stmt->fetch();

    if (!$reg) {
        return 'Nenhum código activo para este e-mail. Solicite um novo código.';
    }

    if (new DateTime() > new DateTime($reg['expira_em'])) {
        $db->prepare('UPDATE recuperacao_senha SET usado = 1 WHERE id = ?')
           ->execute([$reg['id']]);
        return 'O código expirou. Solicite um novo código.';
    }

    if ((int)$reg['tentativas'] >= 3) {
        $db->prepare('UPDATE recuperacao_senha SET usado = 1 WHERE id = ?')
           ->execute([$reg['id']]);
        return 'Demasiadas tentativas. Solicite um novo código.';
    }

    if ($reg['codigo'] !== $codigo) {
        // Incrementar tentativas
        $db->prepare('UPDATE recuperacao_senha SET tentativas = tentativas + 1 WHERE id = ?')
           ->execute([$reg['id']]);

        $restantes = 3 - ((int)$reg['tentativas'] + 1);
        if ($restantes <= 0) {
            $db->prepare('UPDATE recuperacao_senha SET usado = 1 WHERE id = ?')
               ->execute([$reg['id']]);
            return 'Código incorrecto. Código invalidado. Solicite um novo código.';
        }
        return "Código incorrecto. Tentativa${restantes} restante" . ($restantes === 1 ? '.' : 's.');
    }

    // Código correcto — consumir se solicitado
    if ($consumir) {
        $db->prepare('UPDATE recuperacao_senha SET usado = 1 WHERE id = ?')
           ->execute([$reg['id']]);
    }

    return null;
}

// ─────────────────────────────────────────────────────────────
// Auxiliar — Enviar e-mail com código OTP via SMTP
//
// Lê as variáveis de ambiente:
//   MAIL_HOST      (default: smtp.hostinger.com)
//   MAIL_PORT      (default: 587)
//   MAIL_USERNAME  — obrigatório (endereço de e-mail da conta SMTP)
//   MAIL_PASSWORD  — obrigatório
//   MAIL_FROM      (default: igual a MAIL_USERNAME)
//   MAIL_FROM_NAME (default: DPKT Transitário)
// ─────────────────────────────────────────────────────────────
function enviarEmailCodigo(string $emailDest, string $nome, string $codigo): bool
{
    $host     = $_ENV['MAIL_HOST']      ?? 'smtp.hostinger.com';
    $port     = (int)($_ENV['MAIL_PORT'] ?? 587);
    $user     = $_ENV['MAIL_USERNAME']  ?? '';
    $pass     = $_ENV['MAIL_PASSWORD']  ?? '';
    $from     = $_ENV['MAIL_FROM']      ?? $user;
    $fromName = $_ENV['MAIL_FROM_NAME'] ?? 'DPKT Flow';

    if (empty($user) || empty($pass)) {
        // Fallback: mail() nativo (pode não funcionar em todos os servidores)
        return enviarEmailNativo($emailDest, $nome, $codigo, $from, $fromName);
    }

    $assunto = 'DPKT-TRANSITARIO — Código de Recuperação de Senha';
    $corpo   = construirCorpoEmail($nome, $codigo);

    return enviarSmtp($host, $port, $user, $pass, $from, $fromName, $emailDest, $assunto, $corpo);
}

// ─────────────────────────────────────────────────────────────
// SMTP via stream_socket_client (sem extensões externas)
// Suporta STARTTLS (porta 587) e SSL (porta 465)
// ─────────────────────────────────────────────────────────────
function enviarSmtp(
    string $host, int $port,
    string $user, string $pass,
    string $from, string $fromName,
    string $to, string $assunto, string $corpo
): bool {
    $ssl     = ($port === 465);
    $address = ($ssl ? 'ssl://' : '') . $host . ':' . $port;
    $timeout = 15;

    $errno  = 0;
    $errstr = '';
    $sock   = @stream_socket_client($address, $errno, $errstr, $timeout);
    if (!$sock) {
        error_log("SMTP connect failed ({$address}): {$errstr}");
        return false;
    }

    stream_set_timeout($sock, $timeout);

    $read = function () use ($sock): string {
        $resp = '';
        while ($line = fgets($sock, 515)) {
            $resp .= $line;
            if (substr($line, 3, 1) === ' ') break; // fim da resposta multi-linha
        }
        return $resp;
    };

    $write = function (string $cmd) use ($sock): void {
        fwrite($sock, $cmd . "\r\n");
    };

    // Saudação inicial
    $banner = $read();
    if (substr($banner, 0, 3) !== '220') { fclose($sock); return false; }

    // EHLO
    $write("EHLO " . (gethostname() ?: 'localhost'));
    $ehlo = $read();
    if (substr($ehlo, 0, 3) !== '250') { fclose($sock); return false; }

    // STARTTLS (apenas porta 587)
    if (!$ssl) {
        $write("STARTTLS");
        $tls = $read();
        if (substr($tls, 0, 3) !== '220') { fclose($sock); return false; }

        if (!stream_socket_enable_crypto($sock, true, STREAM_CRYPTO_METHOD_TLS_CLIENT)) {
            error_log("SMTP STARTTLS falhou");
            fclose($sock);
            return false;
        }

        // EHLO novamente após TLS
        $write("EHLO " . (gethostname() ?: 'localhost'));
        $read();
    }

    // AUTH LOGIN
    $write("AUTH LOGIN");
    $r = $read();
    if (substr($r, 0, 3) !== '334') { fclose($sock); return false; }

    $write(base64_encode($user));
    $r = $read();
    if (substr($r, 0, 3) !== '334') { fclose($sock); return false; }

    $write(base64_encode($pass));
    $r = $read();
    if (substr($r, 0, 3) !== '235') {
        error_log("SMTP AUTH falhou: {$r}");
        fclose($sock);
        return false;
    }

    // MAIL FROM
    $write("MAIL FROM:<{$from}>");
    $r = $read();
    if (substr($r, 0, 3) !== '250') { fclose($sock); return false; }

    // RCPT TO
    $write("RCPT TO:<{$to}>");
    $r = $read();
    if (substr($r, 0, 3) !== '250') { fclose($sock); return false; }

    // DATA
    $write("DATA");
    $r = $read();
    if (substr($r, 0, 3) !== '354') { fclose($sock); return false; }

    $fromEncoded = '=?UTF-8?B?' . base64_encode($fromName) . '?=';
    $assuntoEnc  = '=?UTF-8?B?' . base64_encode($assunto) . '?=';
    $msgId       = '<' . bin2hex(random_bytes(8)) . '@dpkttransitario.com>';
    $date        = date('r');

    $headers  = "Date: {$date}\r\n";
    $headers .= "Message-ID: {$msgId}\r\n";
    $headers .= "From: {$fromEncoded} <{$from}>\r\n";
    $headers .= "To: <{$to}>\r\n";
    $headers .= "Subject: {$assuntoEnc}\r\n";
    $headers .= "MIME-Version: 1.0\r\n";
    $headers .= "Content-Type: text/html; charset=UTF-8\r\n";
    $headers .= "Content-Transfer-Encoding: base64\r\n";
    $headers .= "\r\n";

    // Corpo em base64, linhas de 76 chars
    $bodyB64 = chunk_split(base64_encode($corpo), 76, "\r\n");

    fwrite($sock, $headers . $bodyB64 . "\r\n.\r\n");
    $r = $read();
    if (substr($r, 0, 3) !== '250') {
        error_log("SMTP DATA falhou: {$r}");
        fclose($sock);
        return false;
    }

    $write("QUIT");
    fclose($sock);
    return true;
}

// ─────────────────────────────────────────────────────────────
// Fallback: mail() nativo
// ─────────────────────────────────────────────────────────────
function enviarEmailNativo(string $to, string $nome, string $codigo, string $from, string $fromName): bool
{
    $assunto = 'DPKT-TRANSITARIO — Código de Recuperação de Senha';
    $corpo   = construirCorpoEmail($nome, $codigo);

    $headers  = "MIME-Version: 1.0\r\n";
    $headers .= "Content-Type: text/html; charset=UTF-8\r\n";
    $headers .= "From: {$fromName} <{$from}>\r\n";
    $headers .= "Reply-To: {$from}\r\n";

    $params = !empty($from) ? "-f{$from}" : '';
    return mail($to, $assunto, $corpo, $headers, $params);
}

// ─────────────────────────────────────────────────────────────
// HTML do e-mail
// ─────────────────────────────────────────────────────────────
function construirCorpoEmail(string $nome, string $codigo): string
{
    $nomeEsc   = htmlspecialchars($nome,   ENT_QUOTES, 'UTF-8');
    $codigoEsc = htmlspecialchars($codigo, ENT_QUOTES, 'UTF-8');
    $ano       = date('Y');

    return <<<HTML
<!DOCTYPE html>
<html lang="pt">
<head>
  <meta charset="UTF-8">
  <style>
    body{font-family:Arial,sans-serif;background:#f4f4f4;margin:0;padding:0}
    .container{max-width:480px;margin:40px auto;background:#fff;border-radius:8px;padding:32px;box-shadow:0 2px 8px rgba(0,0,0,.08)}
    .logo{text-align:center;font-size:32px;margin-bottom:8px}
    .title{text-align:center;color:#1a3a5c;font-size:20px;font-weight:bold}
    .sub{text-align:center;color:#666;font-size:14px;margin-bottom:24px}
    .code-box{background:#1a3a5c;border-radius:8px;text-align:center;padding:20px;margin:24px 0}
    .code{color:#fff;font-size:40px;font-weight:bold;letter-spacing:12px}
    .info{color:#444;font-size:14px;line-height:1.6}
    .warn{color:#e07b00;font-size:13px;margin-top:16px}
    .footer{text-align:center;color:#999;font-size:12px;margin-top:32px}
  </style>
</head>
<body>
  <div class="container">
    <div class="logo">🚢</div>
    <div class="title">DPKT-TRANSITARIO</div>
    <div class="sub">Recuperação de Senha</div>
    <p class="info">Olá, <strong>{$nomeEsc}</strong>.</p>
    <p class="info">Recebemos um pedido de recuperação de senha para a sua conta.<br>
       Introduza o seguinte código na aplicação:</p>
    <div class="code-box">
      <div class="code">{$codigoEsc}</div>
    </div>
    <p class="info">Este código é válido por <strong>15 minutos</strong>.</p>
    <p class="warn">⚠️ Se não solicitou esta recuperação, ignore este e-mail. A sua senha não será alterada.</p>
    <div class="footer">© {$ano} DPKT Logistics · Sistema de Gestão Logística</div>
  </div>
</body>
</html>
HTML;
}
