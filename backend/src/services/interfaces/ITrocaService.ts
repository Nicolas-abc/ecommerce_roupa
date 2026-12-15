import type { SolicitacaoTroca } from '../../generated/prisma/client.js';

/** Pós-venda: troca de tamanho, vale-compras e direito de arrependimento. */
export interface ITrocaService {
  solicitarTroca(dados: unknown): Promise<SolicitacaoTroca>;
  marcarSolicitacaoRecebida(idInformado: string | undefined): Promise<SolicitacaoTroca>;
  concluirSolicitacao(idInformado: string | undefined): Promise<SolicitacaoTroca>;
}
