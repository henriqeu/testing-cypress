<?php
require_once __DIR__ . '/../config/Database.php';

/**
 * Classe para gerenciar usuários no banco de dados
 */
class Usuario {
    private $db;
    private $table = 'usuarios';

    public function __construct() {
        $this->db = DatabaseManager::getInstance();
    }

    /**
     * Cria um novo usuário
     */
    public function criar($dados) {
        try {
            // Verificar se email ou CPF já existem
            if ($this->emailExiste($dados['email'])) {
                throw new Exception('E-mail já cadastrado no sistema');
            }

            if ($this->cpfExiste($dados['cpf'])) {
                throw new Exception('CPF já cadastrado no sistema');
            }

            $sql = "INSERT INTO {$this->table} (nome, email, cpf, telefone, data_nascimento, endereco, cidade, estado, cep) 
                    VALUES (:nome, :email, :cpf, :telefone, :data_nascimento, :endereco, :cidade, :estado, :cep)";
            
            $params = [
                ':nome' => $dados['nome'],
                ':email' => $dados['email'],
                ':cpf' => $this->limparCPF($dados['cpf']),
                ':telefone' => $dados['telefone'] ?? null,
                ':data_nascimento' => $dados['data_nascimento'] ?? null,
                ':endereco' => $dados['endereco'] ?? null,
                ':cidade' => $dados['cidade'] ?? null,
                ':estado' => $dados['estado'] ?? null,
                ':cep' => $dados['cep'] ?? null
            ];

            $this->db->execute($sql, $params);
            return $this->db->lastInsertId();
        } catch (Exception $e) {
            error_log("Erro ao criar usuário: " . $e->getMessage());
            throw $e;
        }
    }

    /**
     * Busca usuário por ID
     */
    public function buscarPorId($id) {
        $sql = "SELECT * FROM {$this->table} WHERE id = :id";
        return $this->db->queryOne($sql, [':id' => $id]);
    }

    /**
     * Busca usuário por email
     */
    public function buscarPorEmail($email) {
        $sql = "SELECT * FROM {$this->table} WHERE email = :email";
        return $this->db->queryOne($sql, [':email' => $email]);
    }

    /**
     * Busca usuário por CPF
     */
    public function buscarPorCPF($cpf) {
        $sql = "SELECT * FROM {$this->table} WHERE cpf = :cpf";
        return $this->db->queryOne($sql, [':cpf' => $this->limparCPF($cpf)]);
    }

    /**
     * Verifica se email já existe
     */
    public function emailExiste($email) {
        $usuario = $this->buscarPorEmail($email);
        return $usuario !== false;
    }

    /**
     * Verifica se CPF já existe
     */
    public function cpfExiste($cpf) {
        $usuario = $this->buscarPorCPF($cpf);
        return $usuario !== false;
    }

    /**
     * Atualiza dados do usuário
     */
    public function atualizar($id, $dados) {
        try {
            $sql = "UPDATE {$this->table} SET 
                    nome = :nome,
                    telefone = :telefone,
                    data_nascimento = :data_nascimento,
                    endereco = :endereco,
                    cidade = :cidade,
                    estado = :estado,
                    cep = :cep,
                    updated_at = CURRENT_TIMESTAMP
                    WHERE id = :id";
            
            $params = [
                ':id' => $id,
                ':nome' => $dados['nome'],
                ':telefone' => $dados['telefone'] ?? null,
                ':data_nascimento' => $dados['data_nascimento'] ?? null,
                ':endereco' => $dados['endereco'] ?? null,
                ':cidade' => $dados['cidade'] ?? null,
                ':estado' => $dados['estado'] ?? null,
                ':cep' => $dados['cep'] ?? null
            ];

            return $this->db->execute($sql, $params);
        } catch (Exception $e) {
            error_log("Erro ao atualizar usuário: " . $e->getMessage());
            throw $e;
        }
    }

    /**
     * Lista todos os usuários com paginação
     */
    public function listar($page = 1, $limit = 10) {
        $offset = ($page - 1) * $limit;
        
        $sql = "SELECT * FROM {$this->table} 
                ORDER BY created_at DESC 
                LIMIT :limit OFFSET :offset";
        
        return $this->db->query($sql, [
            ':limit' => $limit,
            ':offset' => $offset
        ]);
    }

    /**
     * Conta total de usuários
     */
    public function contar() {
        $sql = "SELECT COUNT(*) as total FROM {$this->table}";
        $result = $this->db->queryOne($sql);
        return $result['total'];
    }

    /**
     * Busca usuários por nome (busca parcial)
     */
    public function buscarPorNome($nome) {
        $sql = "SELECT * FROM {$this->table} 
                WHERE nome LIKE :nome 
                ORDER BY nome";
        
        return $this->db->query($sql, [':nome' => "%{$nome}%"]);
    }

    /**
     * Remove caracteres especiais do CPF
     */
    private function limparCPF($cpf) {
        return preg_replace('/[^0-9]/', '', $cpf);
    }

    /**
     * Valida formato do CPF
     */
    public function validarCPF($cpf) {
        $cpf = $this->limparCPF($cpf);
        
        // Verificar se tem 11 dígitos
        if (strlen($cpf) != 11) {
            return false;
        }

        // Verificar se não são todos números iguais
        if (preg_match('/(\d)\1{10}/', $cpf)) {
            return false;
        }

        // Calcular dígitos verificadores
        for ($t = 9; $t < 11; $t++) {
            for ($d = 0, $c = 0; $c < $t; $c++) {
                $d += $cpf[$c] * (($t + 1) - $c);
            }
            $d = ((10 * $d) % 11) % 10;
            if ($cpf[$c] != $d) {
                return false;
            }
        }

        return true;
    }

    /**
     * Formata CPF para exibição
     */
    public function formatarCPF($cpf) {
        $cpf = $this->limparCPF($cpf);
        return substr($cpf, 0, 3) . '.' . 
               substr($cpf, 3, 3) . '.' . 
               substr($cpf, 6, 3) . '-' . 
               substr($cpf, 9, 2);
    }

    /**
     * Valida formato do email
     */
    public function validarEmail($email) {
        return filter_var($email, FILTER_VALIDATE_EMAIL) !== false;
    }

    /**
     * Remove usuário (soft delete - manter histórico)
     */
    public function remover($id) {
        // Em vez de deletar, podemos marcar como inativo
        $sql = "UPDATE {$this->table} SET 
                email = CONCAT(email, '_DELETED_', UNIX_TIMESTAMP()),
                cpf = CONCAT(cpf, '_DELETED_', UNIX_TIMESTAMP())
                WHERE id = :id";
        
        return $this->db->execute($sql, [':id' => $id]);
    }
}
?>
