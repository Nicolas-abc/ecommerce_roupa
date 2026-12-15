import { AppError } from '../errors/appError.js';

const UFS_NORDESTE = ['BA', 'CE', 'MA', 'PB', 'PE', 'PI', 'RN', 'SE'];
const UFS_SUDESTE = ['ES', 'MG', 'RJ', 'SP'];
const UFS_CENTRO_OESTE = ['DF', 'GO', 'MS', 'MT'];
const UFS_SUL = ['PR', 'RS', 'SC'];
const UFS_NORTE = ['AC', 'AM', 'AP', 'PA', 'RO', 'RR', 'TO'];
const UFS_BRASIL = ['AL', ...UFS_NORDESTE, ...UFS_SUDESTE, ...UFS_CENTRO_OESTE, ...UFS_SUL, ...UFS_NORTE];

/** Estimativa acadêmica em centavos, usando Maceió/AL como origem. */
export function calcularFreteCentavos(estadoDestino: string, subtotalCentavos: number): number {
  const uf = estadoDestino.trim().toUpperCase();
  if (!Number.isSafeInteger(subtotalCentavos) || subtotalCentavos < 0) {
    throw new AppError('Subtotal inválido para estimar o frete.', 400);
  }
  if (!UFS_BRASIL.includes(uf)) throw new AppError('Informe uma UF brasileira válida para estimar o frete.', 400);
  if (subtotalCentavos >= 29_900) return 0;
  if (uf === 'AL') return 1_490;
  if (UFS_NORDESTE.includes(uf)) return 1_990;
  if (UFS_SUDESTE.includes(uf)) return 2_490;
  if (UFS_CENTRO_OESTE.includes(uf)) return 2_990;
  if (UFS_SUL.includes(uf)) return 3_490;
  if (UFS_NORTE.includes(uf)) return 3_990;
  throw new AppError('Informe uma UF brasileira válida para estimar o frete.', 400);
}
