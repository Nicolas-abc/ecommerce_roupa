import { describe, expect, it } from 'vitest';
import { tomDaCor } from '../utils/cores';

describe('tom das bolinhas de cor', () => {
  it('reconhece nomes com acento, maiúsculas e compostos', () => {
    expect(tomDaCor('Preto')).toBe('#1c1917');
    expect(tomDaCor('LILÁS')).toBe('#b9a3d6');
    expect(tomDaCor('Azul Marinho')).toBe('#1f2a44');
    expect(tomDaCor('off-white')).toBe('#f4efe4');
    expect(tomDaCor('Verde musgo')).toBe('#3f7d4e');
  });

  it('devolve null para cor desconhecida', () => {
    expect(tomDaCor('Estampado floral')).toBeNull();
  });
});
