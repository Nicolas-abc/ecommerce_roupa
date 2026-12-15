import type { VarianteProduto } from '../services/api';

export interface ItemSacola {
  produtoId: number;
  nomeProduto: string;
  precoUnitario: number;
  variante: VarianteProduto;
  quantidade: number;
  imagemCapa?: string | null;
}

export type Notificacao = { tipo: 'ok' | 'erro'; texto: string } | null;

export type AbaAtiva = 'vitrine' | 'trocas' | 'admin';
