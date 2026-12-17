import { useCallback, useEffect, useRef, useState } from 'react';
import { api, type PaginaPedidos, type ResumoPedidos } from '../services/api';
import type { StatusVenda } from '../types/adminDashboard';

export const VENDAS_POR_PAGINA = 10;
const ESPERA_BUSCA_MS = 350;
const RESUMO_VAZIO: ResumoPedidos = { totalPedidos: 0, faturamento: 0, pendentes: [] };

/**
 * Histórico de vendas do painel, paginado no servidor: só a página aberta é
 * baixada, com busca, status e datas aplicados pela API. O resumo (totais e
 * trocas pendentes) vem à parte porque não depende da página.
 */
export function useVendasAdmin(adminLogado: boolean) {
  const [buscaVenda, setBuscaVenda] = useState('');
  const [buscaAplicada, setBuscaAplicada] = useState('');
  const [filtroStatusVendas, setFiltroStatusVendas] = useState<StatusVenda>('TODOS');
  const [dataInicialVendas, setDataInicialVendas] = useState('');
  const [dataFinalVendas, setDataFinalVendas] = useState('');

  // Mudar qualquer filtro volta para a página 1; recarregar os dados não.
  const chaveFiltros = `${buscaAplicada}|${filtroStatusVendas}|${dataInicialVendas}|${dataFinalVendas}`;
  const [estadoPagina, setEstadoPagina] = useState({ pagina: 1, chave: chaveFiltros });
  const paginaAtual = estadoPagina.chave === chaveFiltros ? estadoPagina.pagina : 1;

  const [paginaVendas, setPaginaVendas] = useState<PaginaPedidos | null>(null);
  const [resumoVendas, setResumoVendas] = useState<ResumoPedidos>(RESUMO_VAZIO);
  const [erroHistoricoVendas, setErroHistoricoVendas] = useState<string | null>(null);
  const [carregandoVendas, setCarregandoVendas] = useState(false);
  const ultimaRequisicao = useRef(0);

  // Espera o lojista parar de digitar antes de buscar no servidor.
  useEffect(() => {
    const timer = window.setTimeout(() => setBuscaAplicada(buscaVenda.trim()), ESPERA_BUSCA_MS);
    return () => window.clearTimeout(timer);
  }, [buscaVenda]);

  const carregarVendas = useCallback(async () => {
    if (!api.isAdminAutenticado()) return;
    const requisicao = ++ultimaRequisicao.current;
    setCarregandoVendas(true);
    try {
      const [pagina, resumo] = await Promise.all([
        api.listarVendas({
          pagina: paginaAtual,
          porPagina: VENDAS_POR_PAGINA,
          busca: buscaAplicada,
          status: filtroStatusVendas,
          dataInicial: dataInicialVendas,
          dataFinal: dataFinalVendas,
        }),
        api.resumoVendas(),
      ]);
      // Uma resposta antiga (de um filtro já trocado) não sobrescreve a mais nova.
      if (requisicao !== ultimaRequisicao.current) return;
      setPaginaVendas(pagina);
      setResumoVendas(resumo);
      setErroHistoricoVendas(null);
      // O servidor devolve a última página quando a pedida deixou de existir.
      if (pagina.pagina !== paginaAtual) setEstadoPagina({ pagina: pagina.pagina, chave: chaveFiltros });
    } catch (erro: unknown) {
      if (requisicao !== ultimaRequisicao.current) return;
      console.error('Não foi possível carregar o histórico de vendas:', erro);
      setErroHistoricoVendas(erro instanceof Error ? erro.message : 'Erro ao carregar vendas.');
    } finally {
      if (requisicao === ultimaRequisicao.current) setCarregandoVendas(false);
    }
  }, [paginaAtual, buscaAplicada, filtroStatusVendas, dataInicialVendas, dataFinalVendas, chaveFiltros]);

  useEffect(() => {
    if (!adminLogado) return;
    const timer = window.setTimeout(() => void carregarVendas(), 0);
    return () => window.clearTimeout(timer);
  }, [adminLogado, carregarVendas]);

  const irParaPagina = (pagina: number) => setEstadoPagina({ pagina, chave: chaveFiltros });

  const limparVendas = () => {
    ultimaRequisicao.current += 1;
    setPaginaVendas(null);
    setResumoVendas(RESUMO_VAZIO);
    setErroHistoricoVendas(null);
  };

  return {
    buscaVenda,
    setBuscaVenda,
    filtroStatusVendas,
    setFiltroStatusVendas,
    dataInicialVendas,
    setDataInicialVendas,
    dataFinalVendas,
    setDataFinalVendas,
    paginaAtual,
    irParaPagina,
    paginaVendas,
    resumoVendas,
    erroHistoricoVendas,
    carregandoVendas,
    carregarVendas,
    limparVendas,
  };
}
