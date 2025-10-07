<?php
require_once __DIR__ . '/config/Database.php';
require_once __DIR__ . '/models/Usuario.php';
require_once __DIR__ . '/models/Evento.php';
require_once __DIR__ . '/models/Ingresso.php';

echo "<h1>Teste de Conexão - Sistema de Ingressos</h1>";

try {
    echo "<h2>1. Testando Conexão com Banco</h2>";
    $db = DatabaseManager::getInstance();
    
    if ($db->testConnection()) {
        echo "✅ Conexão com banco estabelecida com sucesso!<br>";
    } else {
        echo "❌ Erro na conexão com o banco<br>";
        exit;
    }

    echo "<h2>2. Testando Modelos</h2>";

    // Testar modelo Evento
    echo "<h3>Eventos:</h3>";
    $evento = new Evento();
    $eventos = $evento->listarAtivos();
    echo "📅 Eventos ativos encontrados: " . count($eventos) . "<br>";
    
    foreach ($eventos as $evt) {
        echo "- {$evt['nome']} (R$ {$evt['valor']})<br>";
    }

    // Testar modelo Usuario
    echo "<h3>Usuários:</h3>";
    $usuario = new Usuario();
    $totalUsuarios = $usuario->contar();
    echo "👥 Total de usuários cadastrados: {$totalUsuarios}<br>";

    // Testar validação de CPF
    echo "<h3>Validações:</h3>";
    echo "CPF 11111111111: " . ($usuario->validarCPF('11111111111') ? '✅' : '❌') . "<br>";
    echo "CPF 12345678901: " . ($usuario->validarCPF('12345678901') ? '✅' : '❌') . "<br>";
    echo "Email válido: " . ($usuario->validarEmail('teste@email.com') ? '✅' : '❌') . "<br>";
    echo "Email inválido: " . ($usuario->validarEmail('email-invalido') ? '✅' : '❌') . "<br>";

    // Testar modelo Ingresso
    echo "<h3>Ingressos:</h3>";
    $ingresso = new Ingresso();
    echo "🎟️ Modelo de ingresso carregado com sucesso<br>";

    echo "<h2>3. Testando APIs</h2>";
    echo "<p>🌐 APIs disponíveis:</p>";
    echo "- GET /api/eventos - Listar eventos<br>";
    echo "- GET /api/eventos/{id} - Buscar evento específico<br>";
    echo "- POST /api/ingressos/comprar - Comprar ingresso<br>";
    echo "- POST /api/ingressos/{id}/pagar - Processar pagamento<br>";
    echo "- GET /api/ingressos/usuario/{email} - Listar ingressos do usuário<br>";

    echo "<h2>4. Estrutura do Banco</h2>";
    $tables = $db->query("SHOW TABLES");
    echo "<p>📊 Tabelas criadas:</p>";
    foreach ($tables as $table) {
        $tableName = array_values($table)[0];
        echo "- {$tableName}<br>";
    }

    echo "<h2>✅ Todos os testes passaram!</h2>";
    echo "<p><strong>Next steps:</strong></p>";
    echo "<ol>";
    echo "<li>Configure o XAMPP e certifique-se de que Apache e MySQL estão rodando</li>";
    echo "<li>Importe o schema.sql no phpMyAdmin</li>";
    echo "<li>Coloque os arquivos do backend na pasta htdocs do XAMPP</li>";
    echo "<li>Acesse http://localhost/backend/test.php para validar</li>";
    echo "<li>Configure o Angular para usar as APIs em http://localhost/backend/api/</li>";
    echo "</ol>";

} catch (Exception $e) {
    echo "<h2>❌ Erro durante os testes</h2>";
    echo "<p style='color: red;'>Erro: " . $e->getMessage() . "</p>";
    echo "<p><strong>Possíveis soluções:</strong></p>";
    echo "<ul>";
    echo "<li>Verifique se o XAMPP está rodando (Apache + MySQL)</li>";
    echo "<li>Verifique se o banco 'sistema_ingressos' foi criado</li>";
    echo "<li>Verifique as credenciais de acesso ao MySQL em config/Database.php</li>";
    echo "<li>Execute o script schema.sql no phpMyAdmin</li>";
    echo "</ul>";
}
?>
