<?php
require_once __DIR__ . '/../config/Database.php';

/**
 * Classe para gerenciar eventos no banco de dados
 */
class Evento {
    private $db;
    private $table = 'eventos';

    public function __construct() {
        $this->db = DatabaseManager::getInstance();
    }

    /**
     * Lista todos os eventos ativos
     */
    public function listarAtivos() {
        $sql = "SELECT * FROM {$this->table} 
                WHERE status = 'ativo' AND data_evento > NOW()
                ORDER BY data_evento ASC";
        
        return $this->db->query($sql);
    }

    /**
     * Busca evento por ID
     */
    public function buscarPorId($id) {
        $sql = "SELECT * FROM {$this->table} WHERE id = :id";
        return $this->db->queryOne($sql, [':id' => $id]);
    }

    /**
     * Lista eventos com estatísticas de venda
     */
    public function listarComEstatisticas() {
        $sql = "SELECT 
                    e.*,
                    COUNT(i.id) as ingressos_vendidos,
                    SUM(CASE WHEN i.status IN ('pago', 'usado') THEN i.valor ELSE 0 END) as receita_total,
                    (COUNT(CASE WHEN i.status IN ('pago', 'usado') THEN 1 END) / e.capacidade * 100) as percentual_ocupacao
                FROM {$this->table} e
                LEFT JOIN ingressos i ON e.id = i.evento_id
                WHERE e.status = 'ativo'
                GROUP BY e.id
                ORDER BY e.data_evento ASC";
        
        return $this->db->query($sql);
    }

    /**
     * Cria um novo evento
     */
    public function criar($dados) {
        try {
            $sql = "INSERT INTO {$this->table} 
                    (nome, descricao, data_evento, local, capacidade, valor, categoria, imagem, status) 
                    VALUES (:nome, :descricao, :data_evento, :local, :capacidade, :valor, :categoria, :imagem, :status)";
            
            $params = [
                ':nome' => $dados['nome'],
                ':descricao' => $dados['descricao'],
                ':data_evento' => $dados['data_evento'],
                ':local' => $dados['local'],
                ':capacidade' => $dados['capacidade'],
                ':valor' => $dados['valor'],
                ':categoria' => $dados['categoria'],
                ':imagem' => $dados['imagem'] ?? null,
                ':status' => $dados['status'] ?? 'ativo'
            ];

            $this->db->execute($sql, $params);
            return $this->db->lastInsertId();
        } catch (Exception $e) {
            error_log("Erro ao criar evento: " . $e->getMessage());
            throw $e;
        }
    }

    /**
     * Atualiza evento
     */
    public function atualizar($id, $dados) {
        try {
            $sql = "UPDATE {$this->table} SET 
                    nome = :nome,
                    descricao = :descricao,
                    data_evento = :data_evento,
                    local = :local,
                    capacidade = :capacidade,
                    valor = :valor,
                    categoria = :categoria,
                    imagem = :imagem,
                    status = :status,
                    updated_at = CURRENT_TIMESTAMP
                    WHERE id = :id";
            
            $params = [
                ':id' => $id,
                ':nome' => $dados['nome'],
                ':descricao' => $dados['descricao'],
                ':data_evento' => $dados['data_evento'],
                ':local' => $dados['local'],
                ':capacidade' => $dados['capacidade'],
                ':valor' => $dados['valor'],
                ':categoria' => $dados['categoria'],
                ':imagem' => $dados['imagem'],
                ':status' => $dados['status']
            ];

            return $this->db->execute($sql, $params);
        } catch (Exception $e) {
            error_log("Erro ao atualizar evento: " . $e->getMessage());
            throw $e;
        }
    }

    /**
     * Verifica se evento ainda tem capacidade
     */
    public function temCapacidade($eventoId) {
        $sql = "SELECT 
                    e.capacidade,
                    COUNT(CASE WHEN i.status IN ('pago', 'usado') THEN 1 END) as vendidos
                FROM {$this->table} e
                LEFT JOIN ingressos i ON e.id = i.evento_id
                WHERE e.id = :evento_id
                GROUP BY e.id, e.capacidade";
        
        $result = $this->db->queryOne($sql, [':evento_id' => $eventoId]);
        
        if (!$result) {
            return false;
        }

        return $result['vendidos'] < $result['capacidade'];
    }

    /**
     * Busca eventos por categoria
     */
    public function buscarPorCategoria($categoria) {
        $sql = "SELECT * FROM {$this->table} 
                WHERE categoria = :categoria AND status = 'ativo'
                ORDER BY data_evento ASC";
        
        return $this->db->query($sql, [':categoria' => $categoria]);
    }

    /**
     * Busca eventos por data
     */
    public function buscarPorPeriodo($dataInicio, $dataFim) {
        $sql = "SELECT * FROM {$this->table} 
                WHERE data_evento BETWEEN :data_inicio AND :data_fim 
                AND status = 'ativo'
                ORDER BY data_evento ASC";
        
        return $this->db->query($sql, [
            ':data_inicio' => $dataInicio,
            ':data_fim' => $dataFim
        ]);
    }

    /**
     * Busca eventos por nome (pesquisa parcial)
     */
    public function buscarPorNome($nome) {
        $sql = "SELECT * FROM {$this->table} 
                WHERE nome LIKE :nome AND status = 'ativo'
                ORDER BY data_evento ASC";
        
        return $this->db->query($sql, [':nome' => "%{$nome}%"]);
    }

    /**
     * Lista todas as categorias disponíveis
     */
    public function listarCategorias() {
        $sql = "SELECT DISTINCT categoria FROM {$this->table} 
                WHERE categoria IS NOT NULL AND status = 'ativo'
                ORDER BY categoria";
        
        return $this->db->query($sql);
    }

    /**
     * Marca evento como esgotado
     */
    public function marcarComoEsgotado($id) {
        $sql = "UPDATE {$this->table} SET status = 'esgotado' WHERE id = :id";
        return $this->db->execute($sql, [':id' => $id]);
    }

    /**
     * Cancela evento
     */
    public function cancelar($id) {
        $sql = "UPDATE {$this->table} SET status = 'cancelado' WHERE id = :id";
        return $this->db->execute($sql, [':id' => $id]);
    }

    /**
     * Verifica se evento já aconteceu
     */
    public function jaAconteceu($id) {
        $evento = $this->buscarPorId($id);
        if (!$evento) {
            return true;
        }
        
        return strtotime($evento['data_evento']) < time();
    }

    /**
     * Relatório de eventos por mês
     */
    public function relatorioMensal($ano, $mes) {
        $sql = "SELECT 
                    e.*,
                    COUNT(CASE WHEN i.status IN ('pago', 'usado') THEN 1 END) as ingressos_vendidos,
                    SUM(CASE WHEN i.status IN ('pago', 'usado') THEN i.valor ELSE 0 END) as receita_total
                FROM {$this->table} e
                LEFT JOIN ingressos i ON e.id = i.evento_id
                WHERE YEAR(e.data_evento) = :ano AND MONTH(e.data_evento) = :mes
                GROUP BY e.id
                ORDER BY e.data_evento ASC";
        
        return $this->db->query($sql, [
            ':ano' => $ano,
            ':mes' => $mes
        ]);
    }
}
?>
