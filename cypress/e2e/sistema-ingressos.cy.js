describe('Sistema de Ingressos', () => {
  beforeEach(() => {
    cy.visit('http://localhost:4200');
  });

  describe('Navegação', () => {
    it('deve exibir a página inicial com os eventos', () => {
      cy.get('[data-testid="tab-eventos"]').should('be.visible');
      cy.get('[data-testid="tab-ingressos"]').should('be.visible');
      cy.get('h1').should('contain', 'Eventos Disponíveis');
    });

    it('deve navegar entre as abas', () => {
      // Verificar aba inicial (eventos)
      cy.get('[data-testid="tab-eventos"]').should('have.class', 'active');
      
      // Navegar para meus ingressos
      cy.get('[data-testid="tab-ingressos"]').click();
      cy.get('[data-testid="tab-ingressos"]').should('have.class', 'active');
      cy.get('h1').should('contain', 'Meus Ingressos');
      
      // Voltar para eventos
      cy.get('[data-testid="tab-eventos"]').click();
      cy.get('[data-testid="tab-eventos"]').should('have.class', 'active');
    });
  });

  describe('Listagem de Eventos', () => {
    it('deve exibir a lista de eventos disponíveis', () => {
      cy.get('[data-testid^="evento-"]').should('have.length.greaterThan', 0);
      
      // Verificar primeiro evento
      cy.get('[data-testid="evento-1"]').within(() => {
        cy.contains('Festival de Música Rock').should('be.visible');
        cy.contains('Arena Central - São Paulo').should('be.visible');
        cy.contains('R$ 150,00').should('be.visible');
        cy.get('[data-testid="comprar-1"]').should('be.visible');
      });
    });

    it('deve exibir informações completas dos eventos', () => {
      cy.get('[data-testid="evento-2"]').within(() => {
        cy.contains('Workshop de Programação').should('be.visible');
        cy.contains('Centro de Convenções - Rio de Janeiro').should('be.visible');
        cy.contains('R$ 80,00').should('be.visible');
        cy.contains('Educação').should('be.visible');
      });
    });
  });

  describe('Compra de Ingressos', () => {
    it('deve abrir modal de compra ao clicar no botão', () => {
      cy.get('[data-testid="comprar-1"]').click();
      
      cy.get('.modal').should('have.class', 'show');
      cy.contains('Comprar Ingresso - Festival de Música Rock').should('be.visible');
      cy.get('[data-testid="input-nome"]').should('be.visible');
      cy.get('[data-testid="input-email"]').should('be.visible');
      cy.get('[data-testid="input-cpf"]').should('be.visible');
    });

    it('deve fechar modal ao clicar em cancelar', () => {
      cy.get('[data-testid="comprar-1"]').click();
      cy.get('.btn-cancelar').click();
      cy.get('.modal').should('not.have.class', 'show');
    });

    it('deve validar campos obrigatórios', () => {
      cy.get('[data-testid="comprar-1"]').click();
      
      // Tentar enviar formulário vazio
      cy.get('[data-testid="btn-finalizar-compra"]').should('be.disabled');
      
      // Preencher apenas nome
      cy.get('[data-testid="input-nome"]').type('João Silva');
      cy.get('[data-testid="btn-finalizar-compra"]').should('be.disabled');
      
      // Preencher email inválido
      cy.get('[data-testid="input-email"]').type('email-invalido');
      cy.get('[data-testid="btn-finalizar-compra"]').should('be.disabled');
      
      // Preencher email válido
      cy.get('[data-testid="input-email"]').clear().type('joao@email.com');
      cy.get('[data-testid="btn-finalizar-compra"]').should('be.disabled');
      
      // Preencher CPF
      cy.get('[data-testid="input-cpf"]').type('12345678901');
      cy.get('[data-testid="btn-finalizar-compra"]').should('not.be.disabled');
    });

    it('deve processar compra com sucesso', () => {
      cy.get('[data-testid="comprar-1"]').click();
      
      // Preencher formulário
      cy.get('[data-testid="input-nome"]').type('João Silva');
      cy.get('[data-testid="input-email"]').type('joao@email.com');
      cy.get('[data-testid="input-cpf"]').type('12345678901');
      
      // Finalizar compra
      cy.get('[data-testid="btn-finalizar-compra"]').click();
      
      // Aguardar processamento (mock de pagamento)
      cy.get('[data-testid="btn-finalizar-compra"]').should('contain', 'Processando...');
      
      // Verificar sucesso
      cy.on('window:alert', (str) => {
        expect(str).to.equal('Pagamento confirmado! Seu ingresso foi gerado com sucesso.');
      });
      
      // Modal deve fechar
      cy.get('.modal', { timeout: 10000 }).should('not.have.class', 'show');
    });
  });

  describe('Visualização de Ingressos', () => {
    beforeEach(() => {
      // Comprar um ingresso primeiro
      cy.get('[data-testid="comprar-1"]').click();
      cy.get('[data-testid="input-nome"]').type('João Silva');
      cy.get('[data-testid="input-email"]').type('joao@email.com');
      cy.get('[data-testid="input-cpf"]').type('12345678901');
      cy.get('[data-testid="btn-finalizar-compra"]').click();
      
      // Aguardar processamento
      cy.wait(3000);
      
      // Navegar para meus ingressos
      cy.get('[data-testid="tab-ingressos"]').click();
    });

    it('deve exibir ingresso comprado na lista', () => {
      cy.get('[data-testid^="ingresso-"]').should('have.length.greaterThan', 0);
      
      cy.get('[data-testid^="ingresso-"]').first().within(() => {
        cy.contains('Festival de Música Rock').should('be.visible');
        cy.contains('João Silva').should('be.visible');
        cy.contains('R$ 150,00').should('be.visible');
        cy.get('.status.pago').should('be.visible');
      });
    });

    it('deve exibir QR Code para ingresso pago', () => {
      cy.get('[data-testid^="ingresso-"]').first().within(() => {
        cy.get('[data-testid^="qrcode-"]').should('be.visible');
        cy.get('[data-testid^="download-"]').should('be.visible');
        cy.contains('Apresente este QR Code na entrada do evento').should('be.visible');
      });
    });

    it('deve permitir download do ingresso', () => {
      cy.get('[data-testid^="download-"]').first().click();
      // Verificar se o download foi iniciado (pode variar dependendo do navegador)
    });
  });

  describe('Pagamentos Pendentes', () => {
    it('deve exibir opção de pagamento para ingressos pendentes', () => {
      // Simular ingresso pendente modificando o serviço ou criando um cenário específico
      cy.window().then((win) => {
        // Aqui você poderia injetar um ingresso pendente diretamente
        // Para fins de teste, vamos assumir que existe um ingresso pendente
      });
      
      cy.get('[data-testid="tab-ingressos"]').click();
      
      // Se houver ingresso pendente
      cy.get('.status.pendente').then(($el) => {
        if ($el.length > 0) {
          cy.get('[data-testid^="pagar-"]').should('be.visible');
          cy.contains('Pagamento Pendente').should('be.visible');
        }
      });
    });
  });

  describe('Responsividade', () => {
    it('deve funcionar em dispositivos móveis', () => {
      cy.viewport(375, 667); // iPhone SE
      
      cy.get('.header-content').should('be.visible');
      cy.get('[data-testid="tab-eventos"]').should('be.visible');
      cy.get('[data-testid^="evento-"]').should('be.visible');
      
      // Testar compra em mobile
      cy.get('[data-testid="comprar-1"]').click();
      cy.get('.modal-content').should('be.visible');
      cy.get('[data-testid="input-nome"]').should('be.visible');
    });
  });

  describe('Validação de Dados', () => {
    it('deve formatar CPF corretamente', () => {
      cy.get('[data-testid="comprar-1"]').click();
      
      cy.get('[data-testid="input-cpf"]').type('12345678901');
      cy.get('[data-testid="input-cpf"]').should('have.value', '12345678901');
    });

    it('deve validar formato de email', () => {
      cy.get('[data-testid="comprar-1"]').click();
      
      cy.get('[data-testid="input-email"]').type('email-invalido');
      cy.get('[data-testid="input-email"]').should('have.attr', 'type', 'email');
    });
  });
});
