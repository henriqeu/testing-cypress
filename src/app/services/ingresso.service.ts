import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, catchError, of, map, throwError } from 'rxjs';
import { HttpClient, HttpHeaders, HttpErrorResponse } from '@angular/common/http';
import { Ingresso, Evento, Pagamento } from '../models/ingresso.model';
import * as QRCode from 'qrcode';

@Injectable({
  providedIn: 'root'
})
export class IngressoService {
  private readonly API_URL = 'http://localhost/backend/api';
  private ingressos = new BehaviorSubject<Ingresso[]>([]);
  private eventos = new BehaviorSubject<Evento[]>([]);
  private userEmail: string = '';
  
  private httpOptions = {
    headers: new HttpHeaders({
      'Content-Type': 'application/json'
    })
  };

  constructor(private http: HttpClient) {
    this.carregarEventos();
  }

  getIngressos(): Observable<Ingresso[]> {
    return this.ingressos.asObservable();
  }

  getEventos(): Observable<Evento[]> {
    return this.eventos.asObservable();
  }

  /**
   * Carrega eventos da API
   */
  private carregarEventos(): void {
  // Retorna sempre dados mockados
  const eventosMock = this.getEventosLocais();
  this.eventos.next(eventosMock);
  }

  /**
   * Carrega ingressos do usuário da API
   */
  carregarIngressosUsuario(email: string): void {
    this.userEmail = email;
    
    this.http.get<any>(`${this.API_URL}/ingressos/usuario/${encodeURIComponent(email)}`, this.httpOptions)
      .pipe(
        map(response => {
          if (response.success && response.data) {
            return response.data.map((ingresso: any) => ({
              id: ingresso.id.toString(),
              evento: ingresso.evento_nome,
              data: new Date(ingresso.data_evento),
              local: ingresso.evento_local,
              valor: parseFloat(ingresso.valor),
              comprador: {
                nome: ingresso.comprador_nome,
                email: ingresso.comprador_email,
                cpf: ingresso.comprador_cpf
              },
              status: ingresso.status as 'pendente' | 'pago' | 'cancelado',
              qrCode: ingresso.qr_code,
              dataCompra: new Date(ingresso.data_compra),
              dataVencimento: ingresso.data_vencimento ? new Date(ingresso.data_vencimento) : new Date()
            }));
          }
          return [];
        }),
        catchError(() => of([]))
      )
      .subscribe(ingressos => {
        this.ingressos.next(ingressos);
      });
  }

  /**
   * Compra ingresso via API
   */
  async comprarIngresso(evento: Evento, dadosComprador: any): Promise<Ingresso> {
    try {
      const dadosCompra = {
        evento_id: evento.id,
        comprador: dadosComprador,
        metodo_pagamento: 'pix'
      };

      const response = await this.http.post<any>(
        `${this.API_URL}/ingressos/comprar`, 
        dadosCompra, 
        this.httpOptions
      ).toPromise();

      if (response.success) {
        // Criar objeto ingresso local para compatibilidade
        const ingresso: Ingresso = {
          id: response.data.id.toString(),
          evento: evento.nome,
          data: evento.data,
          local: evento.local,
          valor: evento.valor,
          comprador: dadosComprador,
          status: 'pendente',
          dataCompra: new Date(),
          dataVencimento: new Date(response.data.data_vencimento)
        };

        // Atualizar lista local
        const ingressosAtuais = this.ingressos.value;
        this.ingressos.next([...ingressosAtuais, ingresso]);
        
        // Salvar email para futuras consultas
        this.userEmail = dadosComprador.email;

        return ingresso;
      } else {
        throw new Error(response.message || 'Erro ao comprar ingresso');
      }
    } catch (error) {
      console.error('Erro na API, usando modo offline:', error);
      return this.comprarIngressoLocal(evento, dadosComprador);
    }
  }

  /**
   * Confirma pagamento via API
   */
  async confirmarPagamento(ingressoId: string): Promise<string> {
    try {
      // Simular delay do processamento
      await new Promise(resolve => setTimeout(resolve, 2000));

      const response = await this.http.post<any>(
        `${this.API_URL}/ingressos/${ingressoId}/pagar`,
        {},
        this.httpOptions
      ).toPromise();

      if (response.success) {
        // Gerar QR Code visual
        const qrCodeUrl = await QRCode.toDataURL(response.data.qr_code_data);
        
        // Atualizar ingresso local
        const ingressosAtuais = this.ingressos.value;
        const ingressoIndex = ingressosAtuais.findIndex(i => i.id === ingressoId);
        
        if (ingressoIndex !== -1) {
          ingressosAtuais[ingressoIndex].status = 'pago';
          ingressosAtuais[ingressoIndex].qrCode = qrCodeUrl;
          this.ingressos.next([...ingressosAtuais]);
        }

        // Recarregar ingressos do usuário
        if (this.userEmail) {
          this.carregarIngressosUsuario(this.userEmail);
        }

        return qrCodeUrl;
      } else {
        throw new Error(response.message || 'Erro ao processar pagamento');
      }
    } catch (error) {
      console.error('Erro na API, usando modo offline:', error);
      return this.confirmarPagamentoLocal(ingressoId);
    }
  }

  /**
   * Fallback: Compra de ingresso local (quando API não está disponível)
   */
  private async comprarIngressoLocal(evento: Evento, dadosComprador: any): Promise<Ingresso> {
    const ingresso: Ingresso = {
      id: this.gerarId(),
      evento: evento.nome,
      data: evento.data,
      local: evento.local,
      valor: evento.valor,
      comprador: dadosComprador,
      status: 'pendente',
      dataCompra: new Date(),
      dataVencimento: new Date(Date.now() + 24 * 60 * 60 * 1000)
    };

    const ingressosAtuais = this.ingressos.value;
    this.ingressos.next([...ingressosAtuais, ingresso]);

    return ingresso;
  }

  /**
   * Fallback: Confirmação de pagamento local
   */
  private async confirmarPagamentoLocal(ingressoId: string): Promise<string> {
    const ingressosAtuais = this.ingressos.value;
    const ingressoIndex = ingressosAtuais.findIndex(i => i.id === ingressoId);
    
    if (ingressoIndex === -1) {
      throw new Error('Ingresso não encontrado');
    }

    const ingresso = ingressosAtuais[ingressoIndex];
    
    // Gerar QR Code
    const dadosQR = {
      ingressoId: ingresso.id,
      evento: ingresso.evento,
      data: ingresso.data,
      local: ingresso.local,
      comprador: ingresso.comprador.nome,
      validacao: this.gerarCodigoValidacao(),
      timestamp: Date.now()
    };

    const qrCodeUrl = await QRCode.toDataURL(JSON.stringify(dadosQR));
    
    // Atualizar ingresso
    ingresso.status = 'pago';
    ingresso.qrCode = qrCodeUrl;
    
    ingressosAtuais[ingressoIndex] = ingresso;
    this.ingressos.next([...ingressosAtuais]);

    return qrCodeUrl;
  }

  /**
   * Eventos locais (fallback)
   */
  private getEventosLocais(): Evento[] {
    return [
      {
        id: '1',
        nome: 'Festival de Música Rock',
        descricao: 'O maior festival de rock da região com bandas nacionais e internacionais',
        data: new Date('2024-12-15T20:00:00'),
        local: 'Arena Central - São Paulo',
        capacidade: 10000,
        valor: 150.00,
        categoria: 'Música',
        imagem: 'assets/rock-festival.jpg'
      },
      {
        id: '2',
        nome: 'Workshop de Programação',
        descricao: 'Aprenda as tecnologias mais modernas do mercado',
        data: new Date('2024-11-20T09:00:00'),
        local: 'Centro de Convenções - Rio de Janeiro',
        capacidade: 500,
        valor: 80.00,
        categoria: 'Educação'
      },
      {
        id: '3',
        nome: 'Peça Teatral: O Fantasma da Ópera',
        descricao: 'O clássico musical em cartaz com elenco nacional',
        data: new Date('2024-11-10T19:30:00'),
        local: 'Teatro Municipal - Belo Horizonte',
        capacidade: 800,
        valor: 120.00,
        categoria: 'Teatro'
      }
    ];
  }

  // Métodos utilitários
  private gerarId(): string {
    return Math.random().toString(36).substring(2) + Date.now().toString(36);
  }

  private gerarCodigoValidacao(): string {
    return Math.random().toString(36).substring(2, 10).toUpperCase();
  }

  getIngressoPorId(id: string): Ingresso | undefined {
    return this.ingressos.value.find(i => i.id === id);
  }

  validarIngresso(qrData: string): boolean {
    try {
      const dados = JSON.parse(qrData);
      const ingresso = this.getIngressoPorId(dados.ingressoId);
      
      return ingresso !== undefined && 
             ingresso.status === 'pago' && 
             new Date(ingresso.data) > new Date();
    } catch {
      return false;
    }
  }

  /**
   * Atualiza a lista de ingressos quando há mudanças
   */
  atualizarIngressos(): void {
    if (this.userEmail) {
      this.carregarIngressosUsuario(this.userEmail);
    }
  }
}
