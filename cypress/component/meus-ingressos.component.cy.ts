import { MeusIngressosComponent } from '../../src/app/components/meus-ingressos.component';
import { IngressoService } from '../../src/app/services/ingresso.service';
import { of } from 'rxjs';

describe('MeusIngressosComponent', () => {
  let mockIngressoService: Partial<IngressoService>;
  
  beforeEach(() => {
    mockIngressoService = {
      getIngressos: () => of([
        {
          id: 'ingresso-1',
          evento: 'Festival de Rock',
          data: new Date('2024-12-15T20:00:00'),
          local: 'Arena Central',
          valor: 150.00,
          comprador: {
            nome: 'João Silva',
            email: 'joao@email.com',
            cpf: '12345678901'
          },
          status: 'pago',
          qrCode: 'data:image/png;base64,mock-qr-code',
          dataCompra: new Date(),
          dataVencimento: new Date(Date.now() + 24 * 60 * 60 * 1000)
        },
        {
          id: 'ingresso-2',
          evento: 'Workshop de TI',
          data: new Date('2024-11-20T09:00:00'),
          local: 'Centro de Convenções',
          valor: 80.00,
          comprador: {
            nome: 'Maria Santos',
            email: 'maria@email.com',
            cpf: '98765432100'
          },
          status: 'pendente',
          dataCompra: new Date(),
          dataVencimento: new Date(Date.now() + 12 * 60 * 60 * 1000)
        }
      ]),
      confirmarPagamento: cy.stub().resolves('data:image/png;base64,new-qr-code')
    };

    cy.mount(MeusIngressosComponent, {
      providers: [
        { provide: IngressoService, useValue: mockIngressoService }
      ]
    });
  });

  it('deve renderizar lista de ingressos', () => {
    cy.get('[data-testid^="ingresso-"]').should('have.length', 2);
    
    // Verificar ingresso pago
    cy.get('[data-testid="ingresso-ingresso-1"]').within(() => {
      cy.contains('Festival de Rock').should('be.visible');
      cy.contains('João Silva').should('be.visible');
      cy.contains('R$ 150,00').should('be.visible');
      cy.get('.status.pago').should('be.visible');
    });
    
    // Verificar ingresso pendente
    cy.get('[data-testid="ingresso-ingresso-2"]').within(() => {
      cy.contains('Workshop de TI').should('be.visible');
      cy.contains('Maria Santos').should('be.visible');
      cy.contains('R$ 80,00').should('be.visible');
      cy.get('.status.pendente').should('be.visible');
    });
  });

  it('deve exibir QR Code para ingresso pago', () => {
    cy.get('[data-testid="ingresso-ingresso-1"]').within(() => {
      cy.get('[data-testid="qrcode-ingresso-1"]').should('be.visible');
      cy.get('[data-testid="download-ingresso-1"]').should('be.visible');
      cy.contains('Apresente este QR Code na entrada do evento').should('be.visible');
    });
  });

  it('deve exibir opção de pagamento para ingresso pendente', () => {
    cy.get('[data-testid="ingresso-ingresso-2"]').within(() => {
      cy.contains('Pagamento Pendente').should('be.visible');
      cy.get('[data-testid="pagar-ingresso-2"]').should('be.visible');
    });
  });

  it('deve processar pagamento de ingresso pendente', () => {
    cy.get('[data-testid="pagar-ingresso-2"]').click();
    
    // Verificar se o método foi chamado
    cy.then(() => {
      expect(mockIngressoService.confirmarPagamento).to.have.been.calledWith('ingresso-2');
    });
  });

  it('deve permitir download do ingresso', () => {
    // Mock do canvas e contexto
    cy.window().then((win) => {
      const mockCanvas = {
        width: 0,
        height: 0,
        getContext: () => ({
          fillStyle: '',
          fillRect: cy.stub(),
          fillText: cy.stub(),
          drawImage: cy.stub(),
          font: '',
          textAlign: ''
        }),
        toDataURL: () => 'data:image/png;base64,mock-canvas-data'
      };
      
      cy.stub(win.document, 'createElement').returns(mockCanvas);
    });
    
    cy.get('[data-testid="download-ingresso-1"]').click();
    
    // Verificar se o processo de download foi iniciado
    // (O teste real dependeria de mais configurações do ambiente)
  });

  it('deve exibir mensagem quando não há ingressos', () => {
    // Remover ingressos do mock
    mockIngressoService.getIngressos = () => of([]);
    
    cy.mount(MeusIngressosComponent, {
      providers: [
        { provide: IngressoService, useValue: mockIngressoService }
      ]
    });
    
    cy.contains('Você ainda não possui ingressos').should('be.visible');
    cy.contains('Compre seus ingressos na seção de eventos!').should('be.visible');
  });

  it('deve exibir status correto dos ingressos', () => {
    cy.get('[data-testid="ingresso-ingresso-1"]').within(() => {
      cy.get('.status.pago').should('contain', 'Pago');
    });
    
    cy.get('[data-testid="ingresso-ingresso-2"]').within(() => {
      cy.get('.status.pendente').should('contain', 'Pendente');
    });
  });

  it('deve formatar datas corretamente', () => {
    cy.get('[data-testid="ingresso-ingresso-1"]').within(() => {
      // Verificar se as datas estão formatadas no padrão brasileiro
      cy.contains(/\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}/).should('be.visible');
    });
  });

  it('deve desabilitar botão durante processamento de pagamento', () => {
    cy.get('[data-testid="pagar-ingresso-2"]').click();
    
    // Durante o processamento, o botão deve estar desabilitado
    cy.get('[data-testid="pagar-ingresso-2"]').should('contain', 'Processando...');
  });
});
