import { useEffect, useState } from 'react';

const CHAVE_FAVORITOS = 'atelier-moda:favoritos';

function lerFavoritosSalvos(): number[] {
  try {
    const salvo = JSON.parse(window.localStorage.getItem(CHAVE_FAVORITOS) ?? '[]');
    return Array.isArray(salvo) ? salvo.filter((id): id is number => Number.isInteger(id)) : [];
  } catch {
    return [];
  }
}

/** Produtos favoritados pelo cliente, guardados só neste navegador (sem conta nem backend). */
export function useFavoritos() {
  const [favoritos, setFavoritos] = useState<number[]>(lerFavoritosSalvos);

  useEffect(() => {
    try {
      window.localStorage.setItem(CHAVE_FAVORITOS, JSON.stringify(favoritos));
    } catch {
      // Navegação privada ou armazenamento cheio: os favoritos valem só nesta visita.
    }
  }, [favoritos]);

  const ehFavorito = (produtoId: number) => favoritos.includes(produtoId);
  const alternarFavorito = (produtoId: number) =>
    setFavoritos((atuais) =>
      atuais.includes(produtoId) ? atuais.filter((id) => id !== produtoId) : [...atuais, produtoId]
    );

  return { favoritos, ehFavorito, alternarFavorito };
}
