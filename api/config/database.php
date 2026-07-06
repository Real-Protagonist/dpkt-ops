<?php
/**
 * DPKT-TRANSITARIO — Configuração da Ligação à Base de Dados
 * PDO Singleton — MySQL / MariaDB via WAMP
 */

// ── Carregar variáveis do ficheiro .env ───────
// Coloca o ficheiro .env na pasta api/ do servidor (mesmo directório que este config/)
// Caminho: /dpkt-ops/api/.env
(static function (): void {
    $envFile = __DIR__ . '/../.env';
    if (!is_file($envFile)) {
        // Fallback: .env na mesma pasta que database.php (config/)
        $envFile = __DIR__ . '/.env';
        if (!is_file($envFile)) {
            return;
        }
    }
    $lines = file($envFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    foreach ($lines as $line) {
        $line = trim($line);
        if ($line === '' || strncmp($line, '#', 1) === 0) {
            continue;
        }
        [$key, $value] = array_pad(explode('=', $line, 2), 2, '');
        $key   = trim($key);
        $value = trim($value);
        if ($key !== '' && !array_key_exists($key, $_ENV)) {
            $_ENV[$key] = $value;
            putenv("$key=$value");
        }
    }
})();

class Database
{
    // ── Configuração (lida do .env) ───────────────
    private string $host;
    private int    $port;
    private string $dbname;
    private string $user;
    private string $pass;
    private string $charset;

    private ?PDO $pdo = null;

    // ── Instância singleton ───────────────────────
    private static ?Database $instance = null;

    private function __construct()
    {
        $this->host    = $_ENV['DB_HOST']    ?? '127.0.0.1';
        $this->port    = (int) ($_ENV['DB_PORT']    ?? 3306);
        $this->dbname  = $_ENV['DB_NAME']    ?? '';
        $this->user    = $_ENV['DB_USER']    ?? '';
        $this->pass    = $_ENV['DB_PASS']    ?? '';
        $this->charset = $_ENV['DB_CHARSET'] ?? 'utf8mb4';
    }

    public static function getInstance(): Database
    {
        if (self::$instance === null) {
            self::$instance = new self();
        }
        return self::$instance;
    }

    // ── Obter ligação PDO ─────────────────────────
    public function getConnection(): PDO
    {
        if ($this->pdo === null) {
            $dsn = sprintf(
                'mysql:host=%s;port=%d;dbname=%s;charset=%s',
                $this->host,
                $this->port,
                $this->dbname,
                $this->charset
            );

            $options = [
                PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES   => false,
                PDO::MYSQL_ATTR_FOUND_ROWS   => true,
            ];

            try {
                $this->pdo = new PDO($dsn, $this->user, $this->pass, $options);
            } catch (PDOException $e) {
                http_response_code(503);
                header('Content-Type: application/json; charset=utf-8');
                echo json_encode([
                    'sucesso'  => false,
                    'erro'     => 'Não foi possível conectar à base de dados.',
                    'detalhe'  => $e->getMessage(),   // Remover em produção
                ], JSON_UNESCAPED_UNICODE);
                exit;
            }
        }

        return $this->pdo;
    }

    // ── Helper: iniciar transacção ────────────────
    public function beginTransaction(): void
    {
        $this->getConnection()->beginTransaction();
    }

    public function commit(): void
    {
        $this->getConnection()->commit();
    }

    public function rollback(): void
    {
        $this->getConnection()->rollBack();
    }
}
