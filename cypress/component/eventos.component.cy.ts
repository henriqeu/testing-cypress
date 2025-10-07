import { EventosComponent } from '../../src/app/components/eventos.component';
import { IngressoService } from '../../src/app/services/ingresso.service';
import { of } from 'rxjs';

describe('EventosComponent', () => {
  let mockIngressoService: Partial<IngressoService>;
  
  beforeEach(() => {
    // Mock do serviço
    mockIngressoService = {
      getEventos: () => of([
        {
          id: '1',
          nome: 'Evento Teste',
          descricao: 'Descrição do evento teste',
          data: new Date('2024-12-15T20:00:00'),
          local: 'Local Teste',
          capacidade: 100,
          valor: 50.00,
          categoria: 'Teste'
        }
      ]),
      comprarIngresso: cy.stub().resolves({
        id: 'ingresso-1',
        evento: 'Evento Teste',
        data: new Date('2024-12-15T20:00:00'),
        local: 'Local Teste',
        valor: 50.00,
        comprador: {
          nome: 'João Silva',
          email: 'joao@email.com',
          cpf: '12345678901'
        },
        status: 'pendente',
        dataCompra: new Date(),
        dataVencimento: new Date(Date.now() + 24 * 60 * 60 * 1000)
      }),
      confirmarPagamento: cy.stub().resolves('data:image/png;base64,mock-qr-code')
    };

    cy.mount(EventosComponent, {
      providers: [
        { provide: IngressoService, useValue: mockIngressoService }
      ]
    });
  });

  it('deve renderizar lista de eventos', () => {
    cy.get('[data-testid="evento-1"]').should('be.visible');
    cy.contains('Evento Teste').should('be.visible');
    cy.contains('R$ 50,00').should('be.visible');
    cy.get('[data-testid="comprar-1"]').should('be.visible');
  });

  it('deve abrir modal ao clicar em comprar', () => {
    cy.get('[data-testid="comprar-1"]').click();
    cy.get('.modal.show').should('be.visible');
    cy.contains('Comprar Ingresso - Evento Teste').should('be.visible');
  });

  it('deve validar formulário de compra', () => {
    cy.get('[data-testid="comprar-1"]').click();
    
    // Formulário vazio deve estar inválido
    cy.get('[data-testid="btn-finalizar-compra"]').should('be.disabled');
    
    // Preencher campos
    cy.get('[data-testid="input-nome"]').type('João Silva');
    cy.get('[data-testid="input-email"]').type('joao@email.com');
    cy.get('[data-testid="input-cpf"]').type('12345678901');
    
    // Agora deve estar válido
    cy.get('[data-testid="btn-finalizar-compra"]').should('not.be.disabled');
  });

  it('deve processar compra com sucesso', () => {
    cy.get('[data-testid="comprar-1"]').click();
    
    // Preencher formulário
    cy.get('[data-testid="input-nome"]').type('João Silva');
    cy.get('[data-testid="input-email"]').type('joao@email.com');
    cy.get('[data-testid="input-cpf"]').type('12345678901');
    
    // Submeter formulário
    cy.get('[data-testid="btn-finalizar-compra"]').click();
    
    // Verificar se os métodos do serviço foram chamados
    cy.then(() => {
      expect(mockIngressoService.comprarIngresso).to.have.been.called;
      expect(mockIngressoService.confirmarPagamento).to.have.been.called;
    });
  });

  it('deve fechar modal após compra bem-sucedida', () => {
    cy.window().then((win) => {
      cy.stub(win, 'alert').as('windowAlert');
    });
    
    cy.get('[data-testid="comprar-1"]').click();
    
    // Preencher e submeter
    cy.get('[data-testid="input-nome"]').type('João Silva');
    cy.get('[data-testid="input-email"]').type('joao@email.com');
    cy.get('[data-testid="input-cpf"]').type('12345678901');
    cy.get('[data-testid="btn-finalizar-compra"]').click();
    
    // Modal deve fechar após processamento
    cy.get('.modal').should('not.have.class', 'show');
    cy.get('@windowAlert').should('have.been.calledWith', 'Pagamento confirmado! Seu ingresso foi gerado com sucesso.');
  });
});
