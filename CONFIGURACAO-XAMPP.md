# 🚀 Guia de Configuração - Sistema de Ingressos com MySQL

## Pré-requisitos

1. **XAMPP** instalado (Apache + MySQL + PHP)
2. **Node.js** e **npm** instalados
3. **Angular CLI** instalado globalmente

## 📋 Passo a Passo da Configuração

### 1. Configurar XAMPP

1. **Baixe e instale o XAMPP**:
   - Download: https://www.apachefriends.org/download.html
   - Instale na pasta padrão (C:\xampp)

2. **Inicie os serviços**:
   - Abra o XAMPP Control Panel
   - Inicie **Apache** e **MySQL**
   - Verifique se ambos estão com status "Running"

3. **Teste o phpMyAdmin**:
   - Acesse: http://localhost/phpmyadmin
   - Faça login (usuário: root, senha: vazio)

### 2. Configurar Banco de Dados

1. **Criar banco de dados**:
   ```sql
   -- No phpMyAdmin, vá em "SQL" e execute:
   CREATE DATABASE sistema_ingressos CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```

2. **Executar script SQL**:
   - Selecione o banco `sistema_ingressos`
   - Vá na aba "SQL"
   - Copie e cole todo o conteúdo do arquivo `backend/database/schema.sql`
   - Clique em "Executar"

3. **Verificar tabelas criadas**:
   - Verifique se as seguintes tabelas foram criadas:
     - usuarios
     - eventos
     - ingressos
     - pagamentos
     - validacoes_ingresso

### 3. Configurar Backend PHP

1. **Copiar arquivos para XAMPP**:
   ```bash
   # Copie toda a pasta backend para:
   C:\xampp\htdocs\backend\
   ```

2. **Estrutura final deve ser**:
   ```
   C:\xampp\htdocs\backend\
   ├── api\
   │   ├── eventos.php
   │   └── ingressos.php
   ├── config\
   │   └── Database.php
   ├── models\
   │   ├── Usuario.php
   │   ├── Evento.php
   │   └── Ingresso.php
   ├── database\
   │   └── schema.sql
   ├── .htaccess
   └── test.php
   ```

3. **Testar conexão**:
   - Acesse: http://localhost/backend/test.php
   - Deve mostrar "✅ Todos os testes passaram!"

### 4. Configurar Frontend Angular

1. **Instalar dependências**:
   ```bash
   cd testing-cypress
   npm install
   ```

2. **Configurar provedor HTTP**:
   - O HttpClientModule já foi adicionado ao app.component.ts
   - As APIs estão configuradas para http://localhost/backend/api/

3. **Iniciar aplicação**:
   ```bash
   npm start
   ```
   - Aplicação rodará em: http://localhost:4200

## 🔧 Configuração das APIs

### Endpoints Disponíveis:

**Eventos:**
- `GET /api/eventos` - Listar eventos
- `GET /api/eventos/{id}` - Buscar evento específico
- `GET /api/eventos/estatisticas` - Eventos com estatísticas
- `POST /api/eventos` - Criar evento

**Ingressos:**
- `POST /api/ingressos/comprar` - Comprar ingresso
- `POST /api/ingressos/{id}/pagar` - Processar pagamento
- `GET /api/ingressos/usuario/{email}` - Listar ingressos do usuário
- `GET /api/ingressos/{id}` - Buscar ingresso específico
- `PUT /api/ingressos/{id}/validar` - Validar QR Code

### Exemplo de Uso das APIs:

**Comprar Ingresso:**
```bash
curl -X POST http://localhost/backend/api/ingressos/comprar \
  -H "Content-Type: application/json" \
  -d '{
    "evento_id": 1,
    "comprador": {
      "nome": "João Silva",
      "email": "joao@email.com",
      "cpf": "12345678901"
    },
    "metodo_pagamento": "pix"
  }'
```

**Processar Pagamento:**
```bash
curl -X POST http://localhost/backend/api/ingressos/1/pagar \
  -H "Content-Type: application/json"
```

## 🧪 Teste da Integração

### 1. Teste Manual no Navegador:

1. **Eventos**: http://localhost/backend/api/eventos
   - Deve retornar JSON com lista de eventos

2. **Teste PHP**: http://localhost/backend/test.php  
   - Deve mostrar página de testes com status ✅

### 2. Teste no Angular:

1. Acesse: http://localhost:4200
2. Verifique se os eventos estão carregando
3. Tente comprar um ingresso
4. Verifique se aparece na aba "Meus Ingressos"

## 🐛 Troubleshooting

### Problema: "Conexão recusada"
**Solução**: 
- Verifique se Apache e MySQL estão rodando no XAMPP
- Teste http://localhost no navegador

### Problema: "Access-Control-Allow-Origin"
**Solução**:
- O arquivo .htaccess já está configurado para CORS
- Certifique-se que está na pasta backend correta

### Problema: "Banco não encontrado"
**Solução**:
```sql
-- Execute no phpMyAdmin:
CREATE DATABASE sistema_ingressos;
USE sistema_ingressos;
-- Depois execute o schema.sql completo
```

### Problema: "APIs não funcionam"
**Soluções**:
1. Verificar mod_rewrite no Apache:
   - Edite C:\xampp\apache\conf\httpd.conf
   - Descomente: LoadModule rewrite_module modules/mod_rewrite.so

2. Verificar .htaccess:
   - Certifique-se que o arquivo .htaccess está em C:\xampp\htdocs\backend\

### Problema: "Eventos não carregam no Angular"
**Solução**:
- Abra o Console do navegador (F12)
- Verifique erros de CORS ou conectividade
- O sistema tem fallback para dados locais se API falhar

## 📊 Monitoramento

### Logs do Apache:
- C:\xampp\apache\logs\error.log

### Logs do MySQL:
- C:\xampp\mysql\data\mysql_error.log

### Logs PHP:
- Verificar error_log() nas classes PHP

## 🔒 Segurança (Para Produção)

**⚠️ IMPORTANTE**: Esta configuração é apenas para desenvolvimento local.

Para produção, implementar:
- Autenticação JWT
- Validação robusta de inputs
- Prepared statements (já implementado)
- HTTPS
- Rate limiting
- Logs de auditoria

## 📈 Próximos Passos

1. **Autenticação**: Implementar login de usuários
2. **Dashboard Admin**: Painel para gerenciar eventos
3. **Relatórios**: Analytics de vendas
4. **Notificações**: Email/SMS para compradores
5. **Gateway Real**: Integrar PagSeguro, Stripe, etc.
6. **Scanner**: App mobile para validar QR codes

## 💡 Dicas Importantes

1. **Backup**: Sempre faça backup do banco antes de mudanças
2. **Desenvolvimento**: Use dados de teste, não dados reais
3. **Performance**: Para muitos eventos, implementar paginação
4. **Cache**: Considerar Redis para cache de consultas frequentes
5. **Monitoramento**: Implementar logs detalhados para debug

---

## ✅ Checklist de Verificação

- [ ] XAMPP instalado e rodando
- [ ] MySQL acessível via phpMyAdmin
- [ ] Banco `sistema_ingressos` criado
- [ ] Tabelas criadas com schema.sql
- [ ] Arquivos backend em C:\xampp\htdocs\backend\
- [ ] http://localhost/backend/test.php funcionando
- [ ] Angular rodando em http://localhost:4200
- [ ] APIs testadas e funcionando
- [ ] Compra de ingresso funcionando end-to-end
- [ ] QR Code sendo gerado corretamente

**🎉 Parabéns! Seu sistema de ingressos está funcionando com MySQL!**
