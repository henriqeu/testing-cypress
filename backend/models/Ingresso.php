<?php
require_once __DIR__ . '/../config/Database.php';

/**
 * Classe para gerenciar ingressos no banco de dados
 */
class Ingresso {
    private $db;
    private $table = 'ingressos';

    public function __construct() {
        $this->db = DatabaseManager::getInstance();
    }

    /**
     * Cria um novo ingresso
     */
    public function criar($usuarioId, $eventoId, $valor, $metodoPagamento = 'pix') {
        try {
            $this->db->beginTransaction();

            // Gerar código único do ingresso
            $codigoIngresso = $this->gerarCodigoUnico();
            $codigoValidacao = $this->gerarCodigoValidacao();
            $dataVencimento = date('Y-m-d H:i:s', strtotime('+24 hours'));

            $sql = "INSERT INTO {$this->table} 
                    (codigo_ingresso, usuario_id, evento_id, valor, status, codigo_validacao, data_vencimento, metodo_pagamento) 
                    VALUES (:codigo_ingresso, :usuario_id, :evento_id, :valor, 'pendente', :codigo_validacao, :data_vencimento, :metodo_pagamento)";
            
            $params = [
                ':codigo_ingresso' => $codigoIngresso,
                ':usuario_id' => $usuarioId,
                ':evento_id' => $eventoId,
                ':valor' => $valor,
                ':codigo_validacao' => $codigoValidacao,
                ':data_vencimento' => $dataVencimento,
                ':metodo_pagamento' => $metodoPagamento
            ];

            $this->db->execute($sql, $params);
            $ingressoId = $this->db->lastInsertId();

            // Criar registro de pagamento
            $sqlPagamento = "INSERT INTO pagamentos (ingresso_id, valor, metodo_pagamento, status) 
                           VALUES (:ingresso_id, :valor, :metodo_pagamento, 'pendente')";
            
            $this->db->execute($sqlPagamento, [
                ':ingresso_id' => $ingressoId,
                ':valor' => $valor,
                ':metodo_pagamento' => $metodoPagamento
            ]);

            $this->db->commit();
            return $ingressoId;

        } catch (Exception $e) {
            $this->db->rollback();
            error_log("Erro ao criar ingresso: " . $e->getMessage());
            throw $e;
        }
    }

    /**
     * Confirma pagamento do ingresso
     */
    public function confirmarPagamento($ingressoId, $qrCodeData = null) {
        try {
            $this->db->beginTransaction();

            // Atualizar status do ingresso
            $sql = "UPDATE {$this->table} SET 
                    status = 'pago',
                    qr_code = :qr_code,
                    data_pagamento = CURRENT_TIMESTAMP
                    WHERE id = :id AND status = 'pendente'";
            
            $this->db->execute($sql, [
                ':id' => $ingressoId,
                ':qr_code' => $qrCodeData
            ]);

            // Atualizar status do pagamento
            $sqlPagamento = "UPDATE pagamentos SET 
                           status = 'aprovado',
                           data_pagamento = CURRENT_TIMESTAMP
                           WHERE ingresso_id = :ingresso_id";
            
            $this->db->execute($sqlPagamento, [':ingresso_id' => $ingressoId]);

            $this->db->commit();
            return true;

        } catch (Exception $e) {
            $this->db->rollback();
            error_log("Erro ao confirmar pagamento: " . $e->getMessage());
            throw $e;
        }
    }

    /**
     * Busca ingresso por ID com informações completas
     */
    public function buscarCompleto($id) {
        $sql = "SELECT 
                    i.*,
                    u.nome as comprador_nome,
                    u.email as comprador_email,
                    u.cpf as comprador_cpf,
                    e.nome as evento_nome,
                    e.data_evento,
                    e.local as evento_local,
                    e.categoria as evento_categoria
                FROM {$this->table} i
                JOIN usuarios u ON i.usuario_id = u.id
                JOIN eventos e ON i.evento_id = e.id
                WHERE i.id = :id";
        
        return $this->db->queryOne($sql, [':id' => $id]);
    }

    /**
     * Lista ingressos do usuário
     */
    public function listarPorUsuario($usuarioId) {
        $sql = "SELECT 
                    i.*,
                    e.nome as evento_nome,
                    e.data_evento,
                    e.local as evento_local,
                    e.categoria as evento_categoria
                FROM {$this->table} i
                JOIN eventos e ON i.evento_id = e.id
                WHERE i.usuario_id = :usuario_id
                ORDER BY i.created_at DESC";
        
        return $this->db->query($sql, [':usuario_id' => $usuarioId]);
    }

    /**
     * Lista ingressos por evento
     */
    public function listarPorEvento($eventoId) {
        $sql = "SELECT 
                    i.*,
                    u.nome as comprador_nome,
                    u.email as comprador_email,
                    u.cpf as comprador_cpf
                FROM {$this->table} i
                JOIN usuarios u ON i.usuario_id = u.id
                WHERE i.evento_id = :evento_id
                ORDER BY i.created_at DESC";
        
        return $this->db->query($sql, [':evento_id' => $eventoId]);
    }

    /**
     * Busca ingresso por código
     */
    public function buscarPorCodigo($codigo) {
        return $this->buscarCompleto($codigo);
    }

    /**
     * Valida ingresso pelo QR Code
     */
    public function validarQRCode($qrData) {
        try {
            $dados = json_decode($qrData, true);
            
            if (!$dados || !isset($dados['ingressoId'])) {
                return ['valido' => false, 'erro' => 'QR Code inválido'];
            }

            $ingresso = $this->buscarCompleto($dados['ingressoId']);
            
            if (!$ingresso) {
                return ['valido' => false, 'erro' => 'Ingresso não encontrado'];
            }

            if ($ingresso['status'] !== 'pago') {
                return ['valido' => false, 'erro' => 'Ingresso não foi pago'];
            }

            if ($ingresso['status'] === 'usado') {
                return ['valido' => false, 'erro' => 'Ingresso já foi utilizado'];
            }

            // Verificar se o evento já passou
            if (strtotime($ingresso['data_evento']) < time()) {
                return ['valido' => false, 'erro' => 'Evento já aconteceu'];
            }

            return ['valido' => true, 'ingresso' => $ingresso];

        } catch (Exception $e) {
            error_log("Erro ao validar QR Code: " . $e->getMessage());
            return ['valido' => false, 'erro' => 'Erro interno do sistema'];
        }
    }

    /**
     * Marca ingresso como usado
     */
    public function marcarComoUsado($id, $localValidacao = null, $validadoPor = null) {
        try {
            $this->db->beginTransaction();

            // Atualizar status do ingresso
            $sql = "UPDATE {$this->table} SET 
                    status = 'usado',
                    data_uso = CURRENT_TIMESTAMP
                    WHERE id = :id AND status = 'pago'";
            
            $this->db->execute($sql, [':id' => $id]);

            // Registrar validação
            $sqlValidacao = "INSERT INTO validacoes_ingresso 
                           (ingresso_id, local_validacao, validado_por) 
                           VALUES (:ingresso_id, :local_validacao, :validado_por)";
            
            $this->db->execute($sqlValidacao, [
                ':ingresso_id' => $id,
                ':local_validacao' => $localValidacao,
                ':validado_por' => $validadoPor
            ]);

            $this->db->commit();
            return true;

        } catch (Exception $e) {
            $this->db->rollback();
            error_log("Erro ao marcar ingresso como usado: " . $e->getMessage());
            throw $e;
        }
    }

    /**
     * Cancela ingresso
     */
    public function cancelar($id, $motivo = null) {
        try {
            $this->db->beginTransaction();

            $sql = "UPDATE {$this->table} SET 
                    status = 'cancelado'
                    WHERE id = :id AND status IN ('pendente', 'pago')";
            
            $this->db->execute($sql, [':id' => $id]);

            // Atualizar pagamento se existir
            $sqlPagamento = "UPDATE pagamentos SET 
                           status = 'cancelado'
                           WHERE ingresso_id = :ingresso_id";
            
            $this->db->execute($sqlPagamento, [':ingresso_id' => $id]);

            $this->db->commit();
            return true;

        } catch (Exception $e) {
            $this->db->rollback();
            error_log("Erro ao cancelar ingresso: " . $e->getMessage());
            throw $e;
        }
    }

    /**
     * Gera código único do ingresso
     */
    private function gerarCodigoUnico() {
        do {
            $codigo = 'ING' . date('Ymd') . str_pad(rand(1, 9999), 4, '0', STR_PAD_LEFT);
            $existe = $this->db->queryOne(
                "SELECT id FROM {$this->table} WHERE codigo_ingresso = :codigo", 
                [':codigo' => $codigo]
            );
        } while ($existe);

        return $codigo;
    }

    /**
     * Gera código de validação
     */
    private function gerarCodigoValidacao() {
        return strtoupper(substr(md5(uniqid(rand(), true)), 0, 8));
    }

    /**
     * Estatísticas de ingressos por evento
     */
    public function estatisticasPorEvento($eventoId) {
        $sql = "SELECT 
                    status,
                    COUNT(*) as quantidade,
                    SUM(valor) as valor_total
                FROM {$this->table}
                WHERE evento_id = :evento_id
                GROUP BY status";
        
        return $this->db->query($sql, [':evento_id' => $eventoId]);
    }

    /**
     * Relatório de vendas por período
     */
    public function relatorioVendas($dataInicio, $dataFim) {
        $sql = "SELECT 
                    DATE(i.created_at) as data,
                    COUNT(*) as ingressos_vendidos,
                    SUM(CASE WHEN i.status = 'pago' THEN i.valor ELSE 0 END) as receita
                FROM {$this->table} i
                WHERE i.created_at BETWEEN :data_inicio AND :data_fim
                GROUP BY DATE(i.created_at)
                ORDER BY data DESC";
        
        return $this->db->query($sql, [
            ':data_inicio' => $dataInicio,
            ':data_fim' => $dataFim
        ]);
    }
}
?>
