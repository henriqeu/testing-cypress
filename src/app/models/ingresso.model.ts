export interface Ingresso {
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

export interface Evento {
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

export interface Pagamento {
  id: string;
  ingressoId: string;
  valor: number;
  metodoPagamento: 'pix' | 'cartao' | 'boleto';
  status: 'pendente' | 'aprovado' | 'recusado';
  dataPagamento?: Date;
}
