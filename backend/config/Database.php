<?php
/**
 * Classe para gerenciar conexão com banco de dados MySQL
 * Configurada para XAMPP local
 */

class Database {
    private $host = 'localhost';
    private $db_name = 'sistema_ingressos';
    private $username = 'root';
    private $password = '';
    private $charset = 'utf8mb4';
    private $pdo;
    private $error;

    /**
     * Construtor - estabelece conexão com o banco
     */
    public function __construct() {
        $dsn = "mysql:host={$this->host};dbname={$this->db_name};charset={$this->charset}";
        
        $options = [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false
        ];

        try {
            $this->pdo = new PDO($dsn, $this->username, $this->password, $options);
        } catch (PDOException $e) {
            $this->error = $e->getMessage();
            error_log("Erro na conexão com o banco: " . $this->error);
            throw new Exception("Erro na conexão com o banco de dados");
        }
    }

    /**
     * Retorna a instância PDO
     */
    public function getConnection() {
        return $this->pdo;
    }

    /**
     * Executa uma query SELECT e retorna os resultados
     */
    public function query($sql, $params = []) {
        try {
            $stmt = $this->pdo->prepare($sql);
            $stmt->execute($params);
            return $stmt->fetchAll();
        } catch (PDOException $e) {
            error_log("Erro na query: " . $e->getMessage());
            throw new Exception("Erro ao executar consulta no banco");
        }
    }

    /**
     * Executa uma query SELECT e retorna apenas um resultado
     */
    public function queryOne($sql, $params = []) {
        try {
            $stmt = $this->pdo->prepare($sql);
            $stmt->execute($params);
            return $stmt->fetch();
        } catch (PDOException $e) {
            error_log("Erro na query: " . $e->getMessage());
            throw new Exception("Erro ao executar consulta no banco");
        }
    }

    /**
     * Executa INSERT, UPDATE ou DELETE
     */
    public function execute($sql, $params = []) {
        try {
            $stmt = $this->pdo->prepare($sql);
            $result = $stmt->execute($params);
            return $result;
        } catch (PDOException $e) {
            error_log("Erro na execução: " . $e->getMessage());
            throw new Exception("Erro ao executar operação no banco");
        }
    }

    /**
     * Retorna o ID do último registro inserido
     */
    public function lastInsertId() {
        return $this->pdo->lastInsertId();
    }

    /**
     * Inicia uma transação
     */
    public function beginTransaction() {
        return $this->pdo->beginTransaction();
    }

    /**
     * Confirma uma transação
     */
    public function commit() {
        return $this->pdo->commit();
    }

    /**
     * Desfaz uma transação
     */
    public function rollback() {
        return $this->pdo->rollback();
    }

    /**
     * Testa a conexão com o banco
     */
    public function testConnection() {
        try {
            $result = $this->query("SELECT 1 as test");
            return isset($result[0]['test']) && $result[0]['test'] == 1;
        } catch (Exception $e) {
            return false;
        }
    }

    /**
     * Retorna informações sobre o erro (se houver)
     */
    public function getError() {
        return $this->error;
    }

    /**
     * Escapa string para evitar SQL Injection (backup de segurança)
     */
    public function escape($string) {
        return $this->pdo->quote($string);
    }

    /**
     * Fecha a conexão com o banco
     */
    public function close() {
        $this->pdo = null;
    }
}

/**
 * Classe singleton para gerenciar uma única instância do banco
 */
class DatabaseManager {
    private static $instance = null;

    public static function getInstance() {
        if (self::$instance === null) {
            self::$instance = new Database();
        }
        return self::$instance;
    }

    private function __construct() {}
    private function __clone() {}
}
?>
