<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: http://localhost:4200');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

// Responder OPTIONS (preflight CORS)
if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once __DIR__ . '/../models/Usuario.php';
require_once __DIR__ . '/../models/Ingresso.php';
require_once __DIR__ . '/../models/Evento.php';

try {
    $usuario = new Usuario();
    $ingresso = new Ingresso();
    $evento = new Evento();
    
    $method = $_SERVER['REQUEST_METHOD'];
    $path = $_SERVER['PATH_INFO'] ?? '';

    switch ($method) {
        case 'POST':
            if ($path === '/comprar') {
                // Comprar ingresso
                $input = json_decode(file_get_contents('php://input'), true);
                
                if (!$input) {
                    http_response_code(400);
                    echo json_encode([
                        'success' => false,
                        'message' => 'Dados inválidos'
                    ]);
                    break;
                }

                // Validar campos obrigatórios
                $camposObrigatorios = ['evento_id', 'comprador'];
                foreach ($camposObrigatorios as $campo) {
                    if (!isset($input[$campo])) {
                        http_response_code(400);
                        echo json_encode([
                            'success' => false,
                            'message' => "Campo obrigatório: {$campo}"
                        ]);
                        exit;
                    }
                }

                // Validar dados do comprador
                $comprador = $input['comprador'];
                $camposComprador = ['nome', 'email', 'cpf'];
                foreach ($camposComprador as $campo) {
                    if (!isset($comprador[$campo]) || empty($comprador[$campo])) {
                        http_response_code(400);
                        echo json_encode([
                            'success' => false,
                            'message' => "Campo obrigatório do comprador: {$campo}"
                        ]);
                        exit;
                    }
                }

                // Validar CPF
                if (!$usuario->validarCPF($comprador['cpf'])) {
                    http_response_code(400);
                    echo json_encode([
                        'success' => false,
                        'message' => 'CPF inválido'
                    ]);
                    break;
                }

                // Validar email
                if (!$usuario->validarEmail($comprador['email'])) {
                    http_response_code(400);
                    echo json_encode([
                        'success' => false,
                        'message' => 'E-mail inválido'
                    ]);
                    break;
                }

                // Verificar se evento existe e tem capacidade
                $eventoData = $evento->buscarPorId($input['evento_id']);
                if (!$eventoData) {
                    http_response_code(404);
                    echo json_encode([
                        'success' => false,
                        'message' => 'Evento não encontrado'
                    ]);
                    break;
                }

                if (!$evento->temCapacidade($input['evento_id'])) {
                    http_response_code(400);
                    echo json_encode([
                        'success' => false,
                        'message' => 'Evento esgotado'
                    ]);
                    break;
                }

                // Buscar ou criar usuário
                $usuarioExistente = $usuario->buscarPorEmail($comprador['email']);
                if ($usuarioExistente) {
                    $usuarioId = $usuarioExistente['id'];
                    
                    // Atualizar dados se necessário
                    if ($usuarioExistente['cpf'] !== $usuario->limparCPF($comprador['cpf'])) {
                        http_response_code(400);
                        echo json_encode([
                            'success' => false,
                            'message' => 'E-mail já cadastrado com CPF diferente'
                        ]);
                        break;
                    }
                } else {
                    // Verificar se CPF já está cadastrado
                    $usuarioCPF = $usuario->buscarPorCPF($comprador['cpf']);
                    if ($usuarioCPF) {
                        http_response_code(400);
                        echo json_encode([
                            'success' => false,
                            'message' => 'CPF já cadastrado com e-mail diferente'
                        ]);
                        break;
                    }

                    // Criar novo usuário
                    $usuarioId = $usuario->criar($comprador);
                }

                // Criar ingresso
                $metodoPagamento = $input['metodo_pagamento'] ?? 'pix';
                $ingressoId = $ingresso->criar($usuarioId, $input['evento_id'], $eventoData['valor'], $metodoPagamento);

                // Retornar dados do ingresso criado
                $ingressoData = $ingresso->buscarCompleto($ingressoId);
                
                echo json_encode([
                    'success' => true,
                    'message' => 'Ingresso criado com sucesso',
                    'data' => [
                        'id' => $ingressoData['id'],
                        'codigo_ingresso' => $ingressoData['codigo_ingresso'],
                        'status' => $ingressoData['status'],
                        'data_vencimento' => $ingressoData['data_vencimento']
                    ]
                ]);

            } elseif (preg_match('/^\/(\d+)\/pagar$/', $path, $matches)) {
                // Processar pagamento
                $ingressoId = $matches[1];
                
                // Buscar ingresso
                $ingressoData = $ingresso->buscarCompleto($ingressoId);
                if (!$ingressoData || $ingressoData['status'] !== 'pendente') {
                    http_response_code(404);
                    echo json_encode([
                        'success' => false,
                        'message' => 'Ingresso não encontrado ou já processado'
                    ]);
                    break;
                }

                // Simular processamento de pagamento (2 segundos)
                sleep(2);

                // Gerar QR Code
                $qrData = [
                    'ingressoId' => $ingressoData['id'],
                    'evento' => $ingressoData['evento_nome'],
                    'data' => $ingressoData['data_evento'],
                    'local' => $ingressoData['evento_local'],
                    'comprador' => $ingressoData['comprador_nome'],
                    'validacao' => $ingressoData['codigo_validacao'],
                    'timestamp' => time()
                ];

                $qrCodeData = json_encode($qrData);
                
                // Confirmar pagamento
                $sucesso = $ingresso->confirmarPagamento($ingressoId, $qrCodeData);

                if ($sucesso) {
                    echo json_encode([
                        'success' => true,
                        'message' => 'Pagamento confirmado com sucesso',
                        'data' => [
                            'qr_code_data' => $qrCodeData
                        ]
                    ]);
                } else {
                    http_response_code(500);
                    echo json_encode([
                        'success' => false,
                        'message' => 'Erro ao processar pagamento'
                    ]);
                }
            }
            break;

        case 'GET':
            if (preg_match('/^\/usuario\/(.+)$/', $path, $matches)) {
                // Listar ingressos por email do usuário
                $email = urldecode($matches[1]);
                
                $usuarioData = $usuario->buscarPorEmail($email);
                if (!$usuarioData) {
                    echo json_encode([
                        'success' => true,
                        'data' => []
                    ]);
                    break;
                }

                $ingressos = $ingresso->listarPorUsuario($usuarioData['id']);
                
                // Converter datas e valores
                foreach ($ingressos as &$ing) {
                    $ing['data_evento'] = date('c', strtotime($ing['data_evento']));
                    $ing['valor'] = (float) $ing['valor'];
                    if ($ing['data_compra']) {
                        $ing['data_compra'] = date('c', strtotime($ing['data_compra']));
                    }
                    if ($ing['data_vencimento']) {
                        $ing['data_vencimento'] = date('c', strtotime($ing['data_vencimento']));
                    }
                    if ($ing['data_pagamento']) {
                        $ing['data_pagamento'] = date('c', strtotime($ing['data_pagamento']));
                    }
                }

                echo json_encode([
                    'success' => true,
                    'data' => $ingressos
                ]);

            } elseif (preg_match('/^\/(\d+)$/', $path, $matches)) {
                // Buscar ingresso específico
                $id = $matches[1];
                $ingressoData = $ingresso->buscarCompleto($id);
                
                if ($ingressoData) {
                    $ingressoData['data_evento'] = date('c', strtotime($ingressoData['data_evento']));
                    $ingressoData['valor'] = (float) $ingressoData['valor'];
                    if ($ingressoData['data_compra']) {
                        $ingressoData['data_compra'] = date('c', strtotime($ingressoData['data_compra']));
                    }
                    
                    echo json_encode([
                        'success' => true,
                        'data' => $ingressoData
                    ]);
                } else {
                    http_response_code(404);
                    echo json_encode([
                        'success' => false,
                        'message' => 'Ingresso não encontrado'
                    ]);
                }
            }
            break;

        case 'PUT':
            if (preg_match('/^\/(\d+)\/validar$/', $path, $matches)) {
                // Validar QR Code
                $id = $matches[1];
                $input = json_decode(file_get_contents('php://input'), true);
                
                if (!isset($input['qr_data'])) {
                    http_response_code(400);
                    echo json_encode([
                        'success' => false,
                        'message' => 'Dados do QR Code não fornecidos'
                    ]);
                    break;
                }

                $resultado = $ingresso->validarQRCode($input['qr_data']);
                
                if ($resultado['valido']) {
                    // Marcar como usado
                    $ingresso->marcarComoUsado(
                        $resultado['ingresso']['id'],
                        $input['local_validacao'] ?? null,
                        $input['validado_por'] ?? null
                    );
                    
                    echo json_encode([
                        'success' => true,
                        'message' => 'Ingresso validado com sucesso',
                        'data' => $resultado['ingresso']
                    ]);
                } else {
                    http_response_code(400);
                    echo json_encode([
                        'success' => false,
                        'message' => $resultado['erro']
                    ]);
                }
            }
            break;

        default:
            http_response_code(405);
            echo json_encode([
                'success' => false,
                'message' => 'Método não permitido'
            ]);
    }

} catch (Exception $e) {
    error_log("Erro na API de ingressos: " . $e->getMessage());
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Erro interno do servidor'
    ]);
}
?>
