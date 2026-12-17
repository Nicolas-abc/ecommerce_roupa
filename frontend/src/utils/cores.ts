/** Tons usados nas bolinhas de cor dos filtros. A busca ignora acentos e maiúsculas. */
const TONS: Record<string, string> = {
  'off-white': '#f4efe4',
  'off white': '#f4efe4',
  'azul marinho': '#1f2a44',
  'azul claro': '#9cc3e6',
  'verde oliva': '#6b7036',
  'verde militar': '#4b5320',
  preto: '#1c1917',
  branco: '#ffffff',
  creme: '#f1e6cf',
  bege: '#d8c3a0',
  nude: '#e3c4a8',
  caramelo: '#b07940',
  marrom: '#6b4226',
  chocolate: '#4e2f1e',
  cinza: '#9ca3af',
  chumbo: '#4b5563',
  grafite: '#3f3f46',
  marinho: '#1f2a44',
  azul: '#2c5aa0',
  jeans: '#4a6fa5',
  verde: '#3f7d4e',
  oliva: '#6b7036',
  vinho: '#6d1f2f',
  bordo: '#6d1f2f',
  vermelho: '#c0392b',
  rosa: '#e8a0b4',
  pink: '#e05a8c',
  amarelo: '#e5c33c',
  mostarda: '#c99a2e',
  laranja: '#e07b39',
  terracota: '#b5562f',
  roxo: '#6b4c9a',
  lilas: '#b9a3d6',
  dourado: '#c9a54a',
  prata: '#c0c0c0',
};

const normalizar = (texto: string) =>
  texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

// Nomes mais longos primeiro, para "azul marinho" vencer "azul".
const NOMES = Object.keys(TONS).sort((a, b) => b.length - a.length);

/** Hex da cor pelo nome cadastrado (ex.: "Azul Marinho"); null quando não reconhece. */
export function tomDaCor(nome: string): string | null {
  const alvo = normalizar(nome);
  if (TONS[alvo]) return TONS[alvo];
  const parecido = NOMES.find((chave) => alvo.includes(chave));
  return parecido ? TONS[parecido] : null;
}
