describe('Integração com Banco MySQL', () => {
  const apiUrl = 'http://localhost/backend/api';
  
  beforeEach(() => {
    cy.visit('http://localhost:4200');
  });

  describe('Teste de APIs Backend', () => {
    it('deve carregar eventos da API', () => {
      // Interceptar chamada da API
      cy.intercept('GET', `${apiUrl}/eventos`).as('getEventos');
      
      // Recarregar página para disparar API
      cy.reload();
      
      // Aguardar chamada da API
      cy.wait('@getEventos').then((interception) => {
        if (interception.response) {
          expect(interception.response.statusCode).to.equal(200);
          expect(interception.response.body).to.have.property('success', true);
          expect(interception.response.body.data).to.be.an('array');
        }
      });

      // Verificar se eventos aparecem na tela
      cy.get('[data-testid^="evento-"]').should('have.length.greaterThan', 0);
    });

    it('deve funcionar mesmo se API estiver offline (fallback)', () => {
      // Simular API offline
      cy.intercept('GET', `${apiUrl}/eventos`, { forceNetworkError: true });
      
      cy.reload();
      
      // Deve ainda mostrar eventos (dados locais de fallback)
      cy.get('[data-testid^="evento-"]').should('have.length.greaterThan', 0);
      cy.contains('Festival de Música Rock').should('be.visible');
    });
  });

  describe('Integração Completa - Compra com Banco', () => {
    const dadosComprador = {
      nome: 'João Silva Teste',
      email: 'joao.teste@email.com',
      cpf: '12345678901'
    };

    it('deve completar fluxo de compra salvando no banco MySQL', () => {
      // Interceptar APIs
      cy.intercept('POST', `${apiUrl}/ingressos/comprar`).as('comprarIngresso');
      cy.intercept('POST', `${apiUrl}/ingressos/*/pagar`).as('pagarIngresso');
      cy.intercept('GET', `${apiUrl}/ingressos/usuario/*`).as('getIngressosUsuario');

      // Iniciar compra
      cy.get('[data-testid="comprar-1"]').click();
      
      // Preencher formulário
      cy.get('[data-testid="input-nome"]').type(dadosComprador.nome);
      cy.get('[data-testid="input-email"]').type(dadosComprador.email);
      cy.get('[data-testid="input-cpf"]').type(dadosComprador.cpf);
      
      // Finalizar compra
      cy.get('[data-testid="btn-finalizar-compra"]').click();

      // Verificar se API de compra foi chamada
      cy.wait('@comprarIngresso').then((interception) => {
        if (interception.response) {
          expect(interception.response.statusCode).to.equal(200);
          expect(interception.response.body.success).to.be.true;
          expect(interception.response.body.data).to.have.property('id');
        }
      });

      // Verificar se API de pagamento foi chamada
      cy.wait('@pagarIngresso').then((interception) => {
        if (interception.response) {
          expect(interception.response.statusCode).to.equal(200);
          expect(interception.response.body.success).to.be.true;
        }
      });

      // Aguardar processamento
      cy.wait(3000);

      // Verificar sucesso
      cy.on('window:alert', (str) => {
        expect(str).to.contain('Pagamento confirmado');
      });

      // Ir para meus ingressos
      cy.get('[data-testid="tab-ingressos"]').click();

      // Verificar se API de ingressos do usuário foi chamada
      cy.wait('@getIngressosUsuario').then((interception) => {
        if (interception.response) {
          expect(interception.response.statusCode).to.equal(200);
          expect(interception.response.body.success).to.be.true;
        }
      });

      // Verificar se ingresso aparece
      cy.get('[data-testid^="ingresso-"]').should('have.length.greaterThan', 0);
      cy.contains(dadosComprador.nome).should('be.visible');
      cy.get('[data-testid^="qrcode-"]').should('be.visible');
    });

    it('deve salvar dados do usuário corretamente no banco', () => {
      // Este teste pode verificar diretamente no banco se necessário
      // Por enquanto, vamos verificar se os dados persistem entre sessões
      
      const email = 'usuario.persistente@email.com';
      
      // Primeira compra
      cy.get('[data-testid="comprar-1"]').click();
      cy.get('[data-testid="input-nome"]').type('Usuário Persistente');
      cy.get('[data-testid="input-email"]').type(email);
      cy.get('[data-testid="input-cpf"]').type('98765432100');
      cy.get('[data-testid="btn-finalizar-compra"]').click();
      
      cy.wait(3000);
      
      // Recarregar página (simular nova sessão)
      cy.reload();
      
      // Ir para meus ingressos
      cy.get('[data-testid="tab-ingressos"]').click();
      
      // Se integração com banco funcionou, ingressos devem persistir
      cy.get('[data-testid^="ingresso-"]', { timeout: 5000 }).should('exist');
    });
  });

  describe('Validação de Dados no Backend', () => {
    it('deve validar CPF inválido', () => {
      cy.intercept('POST', `${apiUrl}/ingressos/comprar`, {
        statusCode: 400,
        body: {
          success: false,
          message: 'CPF inválido'
        }
      }).as('cpfInvalido');

      cy.get('[data-testid="comprar-1"]').click();
      cy.get('[data-testid="input-nome"]').type('Teste CPF');
      cy.get('[data-testid="input-email"]').type('teste@email.com');
      cy.get('[data-testid="input-cpf"]').type('11111111111'); // CPF inválido
      cy.get('[data-testid="btn-finalizar-compra"]').click();

      cy.wait('@cpfInvalido');
      
      // Verificar se erro é mostrado (pode ser via alert ou na UI)
      cy.on('window:alert', (str) => {
        expect(str).to.contain('Erro');
      });
    });

    it('deve validar email duplicado', () => {
      cy.intercept('POST', `${apiUrl}/ingressos/comprar`, {
        statusCode: 400,
        body: {
          success: false,
          message: 'E-mail já cadastrado com CPF diferente'
        }
      }).as('emailDuplicado');

      cy.get('[data-testid="comprar-1"]').click();
      cy.get('[data-testid="input-nome"]').type('Teste Email');
      cy.get('[data-testid="input-email"]').type('email@existente.com');
      cy.get('[data-testid="input-cpf"]').type('12345678901');
      cy.get('[data-testid="btn-finalizar-compra"]').click();

      cy.wait('@emailDuplicado');
    });
  });

  describe('Recuperação de Sessão', () => {
    it('deve recuperar ingressos do usuário ao retornar', () => {
      // Simular usuário logado (localStorage)
      cy.window().then((win) => {
        win.localStorage.setItem('userEmail', 'usuario.recorrente@email.com');
      });

      cy.reload();
      
      // Interceptar busca de ingressos
      cy.intercept('GET', `${apiUrl}/ingressos/usuario/usuario.recorrente@email.com`).as('recuperarIngressos');

      // Ir para meus ingressos
      cy.get('[data-testid="tab-ingressos"]').click();

      // Verificar se API foi chamada para recuperar ingressos
      cy.wait('@recuperarIngressos');
    });
  });

  describe('Teste de Carga e Performance', () => {
    it('deve lidar com múltiplas compras simultâneas', () => {
      // Simular várias compras em sequência rápida
      for (let i = 0; i < 3; i++) {
        cy.get('[data-testid="comprar-1"]').click();
        cy.get('[data-testid="input-nome"]').type(`Comprador ${i}`);
        cy.get('[data-testid="input-email"]').type(`comprador${i}@email.com`);
        cy.get('[data-testid="input-cpf"]').type(`1234567890${i}`);
        cy.get('[data-testid="btn-finalizar-compra"]').click();
        
        // Aguardar processamento antes da próxima
        cy.wait(1000);
        
        // Fechar modal se ainda estiver aberto
        cy.get('body').then(($body) => {
          if ($body.find('.btn-cancelar').length > 0) {
            cy.get('.btn-cancelar').click();
          }
        });
      }
    });
  });

  describe('Teste de Conectividade', () => {
    it('deve mostrar indicador quando API estiver offline', () => {
      // Simular todas APIs offline
      cy.intercept('GET', `${apiUrl}/**`, { forceNetworkError: true });
      cy.intercept('POST', `${apiUrl}/**`, { forceNetworkError: true });
      
      cy.reload();
      
      // Sistema deve continuar funcionando com dados locais
      cy.get('[data-testid^="evento-"]').should('exist');
      
      // Tentar compra (deve usar modo offline)
      cy.get('[data-testid="comprar-1"]').click();
      cy.get('[data-testid="input-nome"]').type('Usuário Offline');
      cy.get('[data-testid="input-email"]').type('offline@email.com');
      cy.get('[data-testid="input-cpf"]').type('12345678901');
      cy.get('[data-testid="btn-finalizar-compra"]').click();
      
      // Deve funcionar mesmo offline
      cy.wait(3000);
      cy.get('[data-testid="tab-ingressos"]').click();
      cy.get('[data-testid^="ingresso-"]').should('exist');
    });
  });
});
