import { useEffect, useState } from 'react';
import { api, type Pedido, type Produto } from '../services/api';
import type { Notificacao } from '../types/app';
import { useAdminPanel } from './useAdminPanel';
import { useExchangePortal } from './useExchangePortal';
import { useStorefront } from './useStorefront';

export function useAppController() {
  const isRotaAdmin = () =>
    window.location.pathname.startsWith('/admin') ||
    window.location.hostname.startsWith('admin.');

  const [abaAtiva, setAbaAtiva] = useState<'vitrine' | 'trocas' | 'admin'>(() =>
    isRotaAdmin() ? 'admin' : 'vitrine'
  );
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [erroHistoricoVendas, setErroHistoricoVendas] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [notificacao, setNotificacao] = useState<Notificacao>(null);

  const avisar = (tipo: 'ok' | 'erro', texto: string) => {
    setNotificacao({ tipo, texto });
    window.setTimeout(() => setNotificacao(null), 5000);
  };

  const carregarDados = async () => {
    try {
      setCarregando(true);
      const listaProdutos = await api.listarProdutos();
      setProdutos(listaProdutos);

      if (api.isAdminAutenticado()) {
        try {
          const listaPedidos = await api.listarPedidos();
          setPedidos(listaPedidos);
          setErroHistoricoVendas(null);
        } catch (erro: unknown) {
          console.error('Não foi possível carregar o histórico de vendas:', erro);
          setErroHistoricoVendas(
            erro instanceof Error ? erro.message : 'Erro ao carregar vendas.'
          );
          setPedidos([]);
        }
      } else {
        setPedidos([]);
      }
    } catch (erro: unknown) {
      avisar('erro', erro instanceof Error ? erro.message : 'Erro ao conectar com o servidor.');
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => void carregarDados(), 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const aoVoltarNoHistorico = () => setAbaAtiva(isRotaAdmin() ? 'admin' : 'vitrine');
    window.addEventListener('popstate', aoVoltarNoHistorico);
    return () => window.removeEventListener('popstate', aoVoltarNoHistorico);
  }, []);

  const abrirLoja = () => {
    window.history.pushState({}, '', '/');
    setAbaAtiva('vitrine');
  };

  const loja = useStorefront({ produtos, avisar, carregarDados });
  const trocas = useExchangePortal({ produtos, avisar, carregarDados });
  const admin = useAdminPanel({
    produtos,
    pedidos,
    setPedidos,
    erroHistoricoVendas,
    carregarDados,
    avisar,
    abrirLoja,
  });

  return {
    abaAtiva,
    setAbaAtiva,
    produtos,
    pedidos,
    erroHistoricoVendas,
    carregando,
    notificacao,
    setNotificacao,
    avisar,
    carregarDados,
    ...loja,
    ...trocas,
    admin,
  };
}
