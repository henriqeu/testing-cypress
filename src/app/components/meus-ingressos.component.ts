import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IngressoService } from '../services/ingresso.service';
import { Ingresso } from '../models/ingresso.model';

@Component({
  selector: 'app-meus-ingressos',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="container py-4">
      <h1 class="text-center mb-4 text-purple fw-bold">Meus Ingressos</h1>
      <div *ngIf="ingressos.length === 0" class="alert alert-info text-center shadow-sm">
        <h4 class="mb-2">Você ainda não possui ingressos</h4>
        <p>Compre seus ingressos na seção de eventos!</p>
      </div>
      <div class="row g-4 justify-content-center">
        <div *ngFor="let ingresso of ingressos" class="col-md-6 col-lg-4">
          <div class="card shadow-lg border-0 rounded-4 bg-light position-relative ingresso-card-bootstrap">
            <div class="card-header bg-gradient text-white d-flex justify-content-between align-items-center rounded-top-4" style="background: linear-gradient(135deg, #764ba2 0%, #667eea 100%);">
              <h3 class="mb-0 fw-bold">{{ ingresso.evento }}</h3>
              <span class="badge px-3 py-2" [ngClass]="{
                'bg-success': ingresso.status === 'pago',
                'bg-warning text-dark': ingresso.status === 'pendente',
                'bg-danger': ingresso.status === 'cancelado'
              }">
                {{ getStatusText(ingresso.status) }}
              </span>
            </div>
            <div class="card-body">
              <ul class="list-group list-group-flush mb-3">
                <li class="list-group-item d-flex justify-content-between align-items-center">
                  <span class="fw-semibold text-purple">Data:</span>
                  <span>{{ ingresso.data | date:'dd/MM/yyyy HH:mm' }}</span>
                </li>
                <li class="list-group-item d-flex justify-content-between align-items-center">
                  <span class="fw-semibold text-purple">Local:</span>
                  <span>{{ ingresso.local }}</span>
                </li>
                <li class="list-group-item d-flex justify-content-between align-items-center">
                  <span class="fw-semibold text-purple">Comprador:</span>
                  <span>{{ ingresso.comprador.nome }}</span>
                </li>
                <li class="list-group-item d-flex justify-content-between align-items-center">
                  <span class="fw-semibold text-purple">Valor:</span>
                  <span class="fw-bold">R$ {{ ingresso.valor.toFixed(2) }}</span>
                </li>
                <li class="list-group-item d-flex justify-content-between align-items-center">
                  <span class="fw-semibold text-purple">Data da Compra:</span>
                  <span>{{ ingresso.dataCompra | date:'dd/MM/yyyy HH:mm' }}</span>
                </li>
              </ul>
              <div *ngIf="ingresso.status === 'pago' && ingresso.qrCode" class="text-center mb-3">
                <h5 class="fw-bold text-purple mb-2">QR Code do Ingresso</h5>
                <img [src]="ingresso.qrCode" alt="QR Code do ingresso" class="img-fluid rounded-3 border border-3 border-purple shadow-sm mb-2" style="width: 180px; height: 180px; background: #fff;" [attr.data-testid]="'qrcode-' + ingresso.id" />
                <p class="text-muted fst-italic small">Apresente este QR Code na entrada do evento</p>
                <div class="d-flex justify-content-center gap-2 mt-2">
                  <button class="btn btn-gradient-purple fw-bold" [attr.data-testid]="'download-' + ingresso.id" (click)="baixarIngresso(ingresso)">
                    <i class="bi bi-download"></i> Baixar Ingresso
                  </button>
                  <button class="btn btn-outline-purple fw-bold" (click)="compartilharIngresso(ingresso)">
                    <i class="bi bi-share"></i> Compartilhar
                  </button>
                </div>
              </div>
              <div *ngIf="ingresso.status === 'pendente'" class="alert alert-warning text-center mt-3 rounded-3">
                <h5 class="mb-2">⚠️ Pagamento Pendente</h5>
                <p class="mb-2">Vencimento: {{ ingresso.dataVencimento | date:'dd/MM/yyyy HH:mm' }}</p>
                <button class="btn btn-gradient-purple fw-bold" [attr.data-testid]="'pagar-' + ingresso.id" (click)="processarPagamento(ingresso)" [disabled]="processandoPagamento">
                  {{ processandoPagamento ? 'Processando...' : 'Pagar Agora' }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .text-purple { color: #764ba2 !important; }
    .bg-purple { background-color: #764ba2 !important; }
    .border-purple { border-color: #764ba2 !important; }
    .btn-gradient-purple {
      background: linear-gradient(135deg, #764ba2 0%, #667eea 100%);
      color: #fff;
      border: none;
      box-shadow: 0 2px 8px rgba(118,75,162,0.12);
      transition: all 0.2s;
    }
    .btn-gradient-purple:hover {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: #fff;
      transform: scale(1.05);
    }
    .btn-outline-purple {
      border: 2px solid #764ba2;
      color: #764ba2;
      background: #fff;
      transition: all 0.2s;
    }
    .btn-outline-purple:hover {
      background: #764ba2;
      color: #fff;
      transform: scale(1.05);
    }
    .ingresso-card-bootstrap {
      border: none;
      box-shadow: 0 4px 24px rgba(118,75,162,0.10);
      transition: box-shadow 0.3s, transform 0.3s;
    }
    .ingresso-card-bootstrap:hover {
      box-shadow: 0 8px 32px rgba(118,75,162,0.18);
      transform: translateY(-4px) scale(1.02);
    }
    .badge.bg-success {
      background: linear-gradient(135deg, #764ba2 0%, #28a745 100%);
      color: #fff;
      font-weight: bold;
      font-size: 1rem;
    }
    .badge.bg-warning {
      background: linear-gradient(135deg, #ffc107 0%, #764ba2 100%);
      color: #333;
      font-weight: bold;
      font-size: 1rem;
    }
    .badge.bg-danger {
      background: linear-gradient(135deg, #dc3545 0%, #764ba2 100%);
      color: #fff;
      font-weight: bold;
      font-size: 1rem;
    }
    .border-purple {
      border-color: #764ba2 !important;
    }
    .rounded-4 {
      border-radius: 1.5rem !important;
    }
    .card-header {
      border-top-left-radius: 1.5rem !important;
      border-top-right-radius: 1.5rem !important;
    }
    .img-fluid {
      max-width: 100%;
      height: auto;
    }
    @media (max-width: 768px) {
      .row.g-4 > .col-md-6 {
        max-width: 100%;
        flex: 0 0 100%;
      }
    }
  `]
})
export class MeusIngressosComponent implements OnInit {
  ingressos: Ingresso[] = [];
  processandoPagamento = false;

  constructor(private ingressoService: IngressoService) {}

  ngOnInit() {
    this.ingressoService.getIngressos().subscribe(ingressos => {
      this.ingressos = ingressos;
    });
    
    // Carregar ingressos se houver email armazenado
    const emailArmazenado = localStorage.getItem('userEmail');
    if (emailArmazenado) {
      this.ingressoService.carregarIngressosUsuario(emailArmazenado);
    }
  }

  getStatusText(status: string): string {
    switch (status) {
      case 'pago': return 'Pago';
      case 'pendente': return 'Pendente';
      case 'cancelado': return 'Cancelado';
      default: return status;
    }
  }

  async processarPagamento(ingresso: Ingresso) {
    this.processandoPagamento = true;
    
    try {
      await this.ingressoService.confirmarPagamento(ingresso.id);
      alert('Pagamento confirmado! Seu QR Code foi gerado.');
    } catch (error) {
      alert('Erro ao processar pagamento. Tente novamente.');
    } finally {
      this.processandoPagamento = false;
    }
  }

  baixarIngresso(ingresso: Ingresso) {
    if (!ingresso.qrCode) return;
    
    // Criar um canvas para gerar a imagem do ingresso
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    
    if (!ctx) return;
    
    canvas.width = 600;
    canvas.height = 800;
    
    // Fundo
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Header
    ctx.fillStyle = '#667eea';
    ctx.fillRect(0, 0, canvas.width, 120);
    
    // Título
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('INGRESSO ELETRÔNICO', canvas.width / 2, 40);
    ctx.fillText(ingresso.evento, canvas.width / 2, 80);
    
    // Informações
    ctx.fillStyle = '#333333';
    ctx.font = '16px Arial';
    ctx.textAlign = 'left';
    
    const startY = 160;
    const lineHeight = 30;
    
    ctx.fillText(`Data: ${new Date(ingresso.data).toLocaleString('pt-BR')}`, 40, startY);
    ctx.fillText(`Local: ${ingresso.local}`, 40, startY + lineHeight);
    ctx.fillText(`Comprador: ${ingresso.comprador.nome}`, 40, startY + lineHeight * 2);
    ctx.fillText(`Valor: R$ ${ingresso.valor.toFixed(2)}`, 40, startY + lineHeight * 3);
    
    // Carregar e desenhar QR Code
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, (canvas.width - 200) / 2, startY + lineHeight * 5, 200, 200);
      
      // Instruções
      ctx.font = '14px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('Apresente este código na entrada', canvas.width / 2, startY + lineHeight * 5 + 240);
      
      // Download
      const link = document.createElement('a');
      link.download = `ingresso-${ingresso.id}.png`;
      link.href = canvas.toDataURL();
      link.click();
    };
    
    img.src = ingresso.qrCode;
  }

  compartilharIngresso(ingresso: Ingresso) {
    if (navigator.share && ingresso.qrCode) {
      navigator.share({
        title: `Ingresso - ${ingresso.evento}`,
        text: `Meu ingresso para ${ingresso.evento} em ${new Date(ingresso.data).toLocaleDateString('pt-BR')}`,
        url: ingresso.qrCode
      }).catch(console.error);
    } else {
      // Fallback para navegadores que não suportam Web Share API
      const texto = `Ingresso para ${ingresso.evento}\nData: ${new Date(ingresso.data).toLocaleString('pt-BR')}\nLocal: ${ingresso.local}`;
      
      if (navigator.clipboard) {
        navigator.clipboard.writeText(texto).then(() => {
          alert('Informações do ingresso copiadas para a área de transferência!');
        });
      } else {
        alert('Compartilhamento não disponível neste navegador.');
      }
    }
  }
}
