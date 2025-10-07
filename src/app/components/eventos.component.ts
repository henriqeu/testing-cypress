import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IngressoService } from '../services/ingresso.service';
import { Evento, Ingresso } from '../models/ingresso.model';

@Component({
  selector: 'app-eventos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="eventos-container">
      <h1>Eventos Disponíveis</h1>
      
      <div class="eventos-grid">
        <div 
          *ngFor="let evento of eventos" 
          class="evento-card"
          [attr.data-testid]="'evento-' + evento.id"
        >
          <div class="evento-header">
            <h3>{{ evento.nome }}</h3>
            <span class="categoria">{{ evento.categoria }}</span>
          </div>
          
          <div class="evento-info">
            <p><strong>Data:</strong> {{ evento.data | date:'dd/MM/yyyy HH:mm' }}</p>
            <p><strong>Local:</strong> {{ evento.local }}</p>
            <p><strong>Capacidade:</strong> {{ evento.capacidade }} pessoas</p>
            <p class="descricao">{{ evento.descricao }}</p>
          </div>
          
          <div class="evento-footer">
            <span class="preco">R$ {{ evento.valor.toFixed(2) }}</span>
            <button 
              class="btn-comprar"
              [attr.data-testid]="'comprar-' + evento.id"
              (click)="selecionarEvento(evento)"
            >
              Comprar Ingresso
            </button>
          </div>
        </div>
      </div>

      <!-- Modal de Compra -->
      <div class="modal" [class.show]="mostrarModal" *ngIf="eventoSelecionado">
        <div class="modal-content">
          <div class="modal-header">
            <h2>Comprar Ingresso - {{ eventoSelecionado.nome }}</h2>
            <button class="btn-close" (click)="fecharModal()">&times;</button>
          </div>
          
          <form (ngSubmit)="comprarIngresso()" #formCompra="ngForm">
            <div class="form-group">
              <label for="nome">Nome Completo:</label>
              <input 
                type="text" 
                id="nome" 
                name="nome"
                data-testid="input-nome"
                [(ngModel)]="dadosComprador.nome" 
                required 
                class="form-control"
              />
            </div>
            
            <div class="form-group">
              <label for="email">E-mail:</label>
              <input 
                type="email" 
                id="email" 
                name="email"
                data-testid="input-email"
                [(ngModel)]="dadosComprador.email" 
                required 
                class="form-control"
              />
            </div>
            
            <div class="form-group">
              <label for="cpf">CPF:</label>
              <input 
                type="text" 
                id="cpf" 
                name="cpf"
                data-testid="input-cpf"
                [(ngModel)]="dadosComprador.cpf" 
                required 
                class="form-control"
                maxlength="14"
                placeholder="000.000.000-00"
              />
            </div>
            
            <div class="resumo-compra">
              <h3>Resumo da Compra</h3>
              <p><strong>Evento:</strong> {{ eventoSelecionado.nome }}</p>
              <p><strong>Data:</strong> {{ eventoSelecionado.data | date:'dd/MM/yyyy HH:mm' }}</p>
              <p><strong>Local:</strong> {{ eventoSelecionado.local }}</p>
              <p><strong>Valor:</strong> R$ {{ eventoSelecionado.valor.toFixed(2) }}</p>
            </div>
            
            <div class="modal-footer">
              <button type="button" class="btn-cancelar" (click)="fecharModal()">Cancelar</button>
              <button 
                type="submit" 
                class="btn-finalizar"
                data-testid="btn-finalizar-compra"
                [disabled]="!formCompra.valid || processandoPagamento"
              >
                {{ processandoPagamento ? 'Processando...' : 'Finalizar Compra' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .eventos-container {
      max-width: 1200px;
      margin: 0 auto;
      padding: 20px;
    }

    h1 {
      text-align: center;
      color: #333;
      margin-bottom: 30px;
    }

    .eventos-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(350px, 1fr));
      gap: 20px;
    }

    .evento-card {
      background: white;
      border-radius: 12px;
      box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
      overflow: hidden;
      transition: transform 0.3s ease, box-shadow 0.3s ease;
    }

    .evento-card:hover {
      transform: translateY(-5px);
      box-shadow: 0 8px 15px rgba(0, 0, 0, 0.2);
    }

    .evento-header {
      padding: 20px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      position: relative;
    }

    .evento-header h3 {
      margin: 0;
      font-size: 1.4rem;
    }

    .categoria {
      position: absolute;
      top: 15px;
      right: 15px;
      background: rgba(255, 255, 255, 0.2);
      padding: 4px 8px;
      border-radius: 15px;
      font-size: 0.8rem;
    }

    .evento-info {
      padding: 20px;
    }

    .evento-info p {
      margin: 8px 0;
      color: #555;
    }

    .descricao {
      font-style: italic;
      color: #777;
    }

    .evento-footer {
      padding: 20px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-top: 1px solid #eee;
    }

    .preco {
      font-size: 1.5rem;
      font-weight: bold;
      color: #28a745;
    }

    .btn-comprar {
      background: linear-gradient(135deg, #28a745 0%, #20c997 100%);
      color: white;
      border: none;
      padding: 12px 24px;
      border-radius: 25px;
      cursor: pointer;
      font-weight: bold;
      transition: all 0.3s ease;
    }

    .btn-comprar:hover {
      transform: scale(1.05);
      box-shadow: 0 4px 8px rgba(40, 167, 69, 0.3);
    }

    /* Modal Styles */
    .modal {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0, 0, 0, 0.5);
      display: flex;
      justify-content: center;
      align-items: center;
      opacity: 0;
      visibility: hidden;
      transition: all 0.3s ease;
      z-index: 1000;
    }

    .modal.show {
      opacity: 1;
      visibility: visible;
    }

    .modal-content {
      background: white;
      border-radius: 12px;
      width: 90%;
      max-width: 500px;
      max-height: 90vh;
      overflow-y: auto;
    }

    .modal-header {
      padding: 20px;
      border-bottom: 1px solid #eee;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .modal-header h2 {
      margin: 0;
      color: #333;
    }

    .btn-close {
      background: none;
      border: none;
      font-size: 24px;
      cursor: pointer;
      color: #999;
    }

    .btn-close:hover {
      color: #333;
    }

    .form-group {
      margin-bottom: 20px;
      padding: 0 20px;
    }

    .form-group label {
      display: block;
      margin-bottom: 5px;
      font-weight: bold;
      color: #333;
    }

    .form-control {
      width: 100%;
      padding: 10px;
      border: 1px solid #ddd;
      border-radius: 6px;
      font-size: 16px;
      transition: border-color 0.3s ease;
    }

    .form-control:focus {
      outline: none;
      border-color: #667eea;
      box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
    }

    .resumo-compra {
      background: #f8f9fa;
      padding: 20px;
      margin: 20px;
      border-radius: 8px;
    }

    .resumo-compra h3 {
      margin-top: 0;
      color: #333;
    }

    .modal-footer {
      padding: 20px;
      border-top: 1px solid #eee;
      display: flex;
      gap: 10px;
      justify-content: flex-end;
    }

    .btn-cancelar, .btn-finalizar {
      padding: 10px 20px;
      border: none;
      border-radius: 6px;
      cursor: pointer;
      font-weight: bold;
      transition: all 0.3s ease;
    }

    .btn-cancelar {
      background: #6c757d;
      color: white;
    }

    .btn-cancelar:hover {
      background: #5a6268;
    }

    .btn-finalizar {
      background: linear-gradient(135deg, #28a745 0%, #20c997 100%);
      color: white;
    }

    .btn-finalizar:hover:not(:disabled) {
      transform: scale(1.05);
    }

    .btn-finalizar:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }
  `]
})
export class EventosComponent implements OnInit {
  eventos: Evento[] = [];
  eventoSelecionado: Evento | null = null;
  mostrarModal = false;
  processandoPagamento = false;
  
  dadosComprador = {
    nome: '',
    email: '',
    cpf: ''
  };

  constructor(private ingressoService: IngressoService) {}

  ngOnInit() {
    this.ingressoService.getEventos().subscribe(eventos => {
      this.eventos = eventos;
    });
  }

  selecionarEvento(evento: Evento) {
    this.eventoSelecionado = evento;
    this.mostrarModal = true;
  }

  fecharModal() {
    this.mostrarModal = false;
    this.eventoSelecionado = null;
    this.dadosComprador = { nome: '', email: '', cpf: '' };
  }

  async comprarIngresso() {
    if (!this.eventoSelecionado) return;

    this.processandoPagamento = true;
    
    try {
      // Armazenar email para futuras consultas
      localStorage.setItem('userEmail', this.dadosComprador.email);
      
      const ingresso = await this.ingressoService.comprarIngresso(
        this.eventoSelecionado, 
        this.dadosComprador
      );
      
      // Carregar ingressos do usuário
      this.ingressoService.carregarIngressosUsuario(this.dadosComprador.email);
      
      // Simular processamento de pagamento
      const qrCode = await this.ingressoService.confirmarPagamento(ingresso.id);
      
      alert('Pagamento confirmado! Seu ingresso foi gerado com sucesso.');
      this.fecharModal();
      
    } catch (error) {
      console.error('Erro ao processar compra:', error);
      alert('Erro ao processar pagamento. Tente novamente.');
    } finally {
      this.processandoPagamento = false;
    }
  }
}
