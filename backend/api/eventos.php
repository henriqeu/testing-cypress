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

require_once __DIR__ . '/../models/Evento.php';

try {
    $evento = new Evento();
    $method = $_SERVER['REQUEST_METHOD'];
    $path = $_SERVER['PATH_INFO'] ?? '';

    switch ($method) {
        case 'GET':
            if (empty($path) || $path === '/') {
                // Listar todos os eventos ativos
                $eventos = $evento->listarAtivos();
                
                // Converter datas para formato ISO
                foreach ($eventos as &$e) {
                    $e['data_evento'] = date('c', strtotime($e['data_evento']));
                    $e['valor'] = (float) $e['valor'];
                }
                
                echo json_encode([
                    'success' => true,
                    'data' => $eventos
                ]);
                
            } elseif (preg_match('/^\/(\d+)$/', $path, $matches)) {
                // Buscar evento específico
                $id = $matches[1];
                $eventoData = $evento->buscarPorId($id);
                
                if ($eventoData) {
                    $eventoData['data_evento'] = date('c', strtotime($eventoData['data_evento']));
                    $eventoData['valor'] = (float) $eventoData['valor'];
                    
                    echo json_encode([
                        'success' => true,
                        'data' => $eventoData
                    ]);
                } else {
                    http_response_code(404);
                    echo json_encode([
                        'success' => false,
                        'message' => 'Evento não encontrado'
                    ]);
                }
                
            } elseif ($path === '/estatisticas') {
                // Eventos com estatísticas
                $eventos = $evento->listarComEstatisticas();
                
                foreach ($eventos as &$e) {
                    $e['data_evento'] = date('c', strtotime($e['data_evento']));
                    $e['valor'] = (float) $e['valor'];
                    $e['receita_total'] = (float) $e['receita_total'];
                    $e['percentual_ocupacao'] = (float) $e['percentual_ocupacao'];
                }
                
                echo json_encode([
                    'success' => true,
                    'data' => $eventos
                ]);
                
            } elseif ($path === '/categorias') {
                // Listar categorias
                $categorias = $evento->listarCategorias();
                
                echo json_encode([
                    'success' => true,
                    'data' => array_column($categorias, 'categoria')
                ]);
            }
            break;

        case 'POST':
            if (empty($path) || $path === '/') {
                // Criar novo evento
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
                $camposObrigatorios = ['nome', 'data_evento', 'local', 'capacidade', 'valor'];
                foreach ($camposObrigatorios as $campo) {
                    if (!isset($input[$campo]) || empty($input[$campo])) {
                        http_response_code(400);
                        echo json_encode([
                            'success' => false,
                            'message' => "Campo obrigatório: {$campo}"
                        ]);
                        exit;
                    }
                }

                $eventoId = $evento->criar($input);
                
                echo json_encode([
                    'success' => true,
                    'message' => 'Evento criado com sucesso',
                    'data' => ['id' => $eventoId]
                ]);
            }
            break;

        case 'PUT':
            if (preg_match('/^\/(\d+)$/', $path, $matches)) {
                // Atualizar evento
                $id = $matches[1];
                $input = json_decode(file_get_contents('php://input'), true);
                
                if (!$input) {
                    http_response_code(400);
                    echo json_encode([
                        'success' => false,
                        'message' => 'Dados inválidos'
                    ]);
                    break;
                }

                $success = $evento->atualizar($id, $input);
                
                if ($success) {
                    echo json_encode([
                        'success' => true,
                        'message' => 'Evento atualizado com sucesso'
                    ]);
                } else {
                    http_response_code(404);
                    echo json_encode([
                        'success' => false,
                        'message' => 'Evento não encontrado'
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
    error_log("Erro na API de eventos: " . $e->getMessage());
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Erro interno do servidor'
    ]);
}
?>
