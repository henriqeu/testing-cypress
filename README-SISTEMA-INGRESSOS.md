# 🎟️ Sistema de Ingressos com QR Code + MySQL

Um sistema completo de venda de ingressos que gera QR codes após a confirmação do pagamento, desenvolvido com Angular 17+, PHP 8+, MySQL e testado com Cypress.

## 📋 Funcionalidades

### ✅ Recursos Implementados

**Frontend (Angular):**
- **Listagem de Eventos**: Visualização de eventos disponíveis com informações completas
- **Sistema de Compra**: Formulário para compra de ingressos com validação
- **Processamento de Pagamento**: Simulação de gateway de pagamento
- **Geração de QR Code**: QR codes únicos após confirmação do pagamento
- **Gestão de Ingressos**: Visualização de ingressos comprados
- **Download de Ingressos**: Geração de imagem do ingresso para download
- **Interface Responsiva**: Design adaptável para mobile e desktop
- **Modo Offline**: Funciona mesmo quando API está indisponível

**Backend (PHP + MySQL):**
- **API REST Completa**: Endpoints para eventos, usuários e ingressos
- **Banco de Dados MySQL**: Armazenamento persistente com XAMPP
- **Validação de Dados**: CPF, email e dados obrigatórios
- **Sistema de Usuários**: Cadastro automático e prevenção de duplicatas
- **Controle de Capacidade**: Verificação de lotação de eventos
- **Histórico Completo**: Auditoria de compras e pagamentos
- **QR Code Seguro**: Códigos de validação únicos
- **CORS Configurado**: Integração frontend/backend sem problemas

**Testes e Qualidade:**
- **Cypress E2E**: Testes end-to-end completos
- **Testes de Integração**: Verificação de APIs e banco de dados
- **Component Testing**: Testes unitários de componentes
- **Fallback e Recuperação**: Sistema resiliente a falhas

### 🏗️ Arquitetura

```
src/app/
├── components/
│   ├── eventos.component.ts          # Lista e compra de eventos
│   └── meus-ingressos.component.ts   # Visualização de ingressos
├── models/
│   └── ingresso.model.ts             # Interfaces e tipos
├── services/
│   └── ingresso.service.ts           # Lógica de negócio
└── app.component.*                   # Componente principal
```

## 🚀 Como Executar

### Pré-requisitos
- Node.js (v16+)
- npm ou yarn
- Angular CLI

### Instalação

1. **Clone o repositório**:
```bash
git clone <url-do-repositorio>
cd testing-cypress
```

2. **Instale as dependências**:
```bash
npm install
```

3. **Execute a aplicação**:
```bash
npm start
```

A aplicação estará disponível em `http://localhost:4200`

### Executar Testes

**Testes E2E (End-to-End)**:
```bash
# Interface gráfica
npx cypress open

# Modo headless
npx cypress run
```

**Testes de Componente**:
```bash
# Interface gráfica
npx cypress open --component

# Modo headless  
npx cypress run --component
```

## 🎯 Como Usar o Sistema

### 1. Visualizar Eventos
- Acesse a aba "Eventos" (padrão)
- Navegue pela lista de eventos disponíveis
- Veja informações como data, local, preço e categoria

### 2. Comprar Ingressos
1. Clique em "Comprar Ingresso" no evento desejado
2. Preencha o formulário com seus dados:
   - Nome completo
   - E-mail válido
   - CPF
3. Clique em "Finalizar Compra"
4. Aguarde o processamento do pagamento (simulado - 2 segundos)
5. Receba a confirmação com QR code gerado

### 3. Visualizar Seus Ingressos
- Acesse a aba "Meus Ingressos"
- Veja todos os ingressos comprados
- Para ingressos pagos: visualize o QR code, baixe ou compartilhe
- Para ingressos pendentes: complete o pagamento

### 4. Funcionalidades dos Ingressos Pagos
- **QR Code**: Código único para entrada no evento
- **Download**: Baixe uma imagem completa do ingresso
- **Compartilhar**: Compartilhe informações via Web Share API
- **Validação**: QR code contém dados para validação na entrada

## 🧪 Cobertura de Testes

### Testes E2E (sistema-ingressos.cy.js)
- ✅ Navegação entre abas
- ✅ Listagem de eventos
- ✅ Modal de compra
- ✅ Validação de formulário
- ✅ Processo completo de compra
- ✅ Visualização de ingressos
- ✅ Geração e exibição de QR codes
- ✅ Responsividade mobile
- ✅ Validação de dados

### Testes de Componente
- ✅ **EventosComponent**: Renderização, modal, validação, compra
- ✅ **MeusIngressosComponent**: Lista, status, QR codes, pagamentos

### Cenários de Teste Cobertos
1. **Fluxo Completo de Compra**: Do evento ao QR code
2. **Validações**: Formulários e dados obrigatórios  
3. **Estados dos Ingressos**: Pago, pendente, cancelado
4. **Interface**: Responsividade e usabilidade
5. **Pagamentos**: Processamento e confirmação

## 🛠️ Tecnologias Utilizadas

### Frontend
- **Angular 17+**: Framework principal
- **TypeScript**: Linguagem de desenvolvimento
- **RxJS**: Programação reativa
- **CSS Grid/Flexbox**: Layout responsivo

### QR Code
- **qrcode**: Biblioteca para geração de QR codes
- **Canvas API**: Renderização de ingressos para download

### Testes
- **Cypress**: E2E e Component Testing
- **Test Data Attributes**: Seletores específicos para testes

## 📊 Estrutura dos Dados

### Evento
```typescript
interface Evento {
  id: string;
  nome: string;
  descricao: string;
  data: Date;
  local: string;
  capacidade: number;
  valor: number;
  categoria: string;
  imagem?: string;
}
```

### Ingresso
```typescript
interface Ingresso {
  id: string;
  evento: string;
  data: Date;
  local: string;
  valor: number;
  comprador: {
    nome: string;
    email: string;
    cpf: string;
  };
  status: 'pendente' | 'pago' | 'cancelado';
  qrCode?: string;
  dataCompra: Date;
  dataVencimento: Date;
}
```

### Dados do QR Code
```typescript
{
  ingressoId: string;
  evento: string;
  data: Date;
  local: string;
  comprador: string;
  validacao: string; // Código único de validação
}
```

## 🔧 Configurações de Teste

### Cypress Configuration (cypress.config.ts)
```typescript
export default defineConfig({
  e2e: {
    baseUrl: 'http://localhost:4200',
    supportFile: 'cypress/support/e2e.ts',
  },
  component: {
    devServer: {
      framework: 'angular',
      bundler: 'webpack',
    },
    specPattern: '**/*.component.cy.ts'
  }
});
```

### Test Data Attributes
Todos os elementos interativos possuem atributos `data-testid` para testes estáveis:

- `data-testid="evento-{id}"`: Cards de eventos
- `data-testid="comprar-{id}"`: Botões de compra  
- `data-testid="input-nome"`: Campos de formulário
- `data-testid="ingresso-{id}"`: Cards de ingressos
- `data-testid="qrcode-{id}"`: Imagens de QR code

## 🚀 Próximas Funcionalidades

- [ ] Integração com gateway de pagamento real (Stripe, PagSeguro)
- [ ] Sistema de autenticação de usuários
- [ ] Notificações por email/SMS
- [ ] Scanner de QR code para validação
- [ ] Dashboard administrativo
- [ ] Relatórios de vendas
- [ ] Sistema de desconto e cupons
- [ ] Integração com redes sociais

## 🤝 Contribuindo

1. Fork o projeto
2. Crie uma branch para sua feature (`git checkout -b feature/AmazingFeature`)
3. Commit suas mudanças (`git commit -m 'Add some AmazingFeature'`)
4. Push para a branch (`git push origin feature/AmazingFeature`)
5. Abra um Pull Request

## 📝 Licença

Este projeto está sob a licença MIT. Veja o arquivo [LICENSE](LICENSE) para detalhes.

## 👥 Autores

- **Seu Nome** - *Desenvolvimento inicial* - [SeuGitHub](https://github.com/seugithub)

## 📞 Suporte

Para suporte, envie um email para suporte@sistemaingressos.com ou abra uma issue no GitHub.

---

**Desenvolvido com ❤️ e Angular + Cypress**
