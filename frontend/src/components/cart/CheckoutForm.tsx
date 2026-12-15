import type { StorefrontState } from '../../types/storefront';
import { formatarMoeda } from '../../utils/display';

type CheckoutFormProps = Pick<StorefrontState, 'checkoutAberto' | 'sacola' | 'pedidoParaPagamento' | 'revisandoPedido' | 'finalizarCompra' | 'clienteNome' | 'setClienteNome' | 'clienteEmail' | 'setClienteEmail' | 'clienteCpf' | 'setClienteCpf' | 'enderecoEntrega' | 'setEnderecoEntrega' | 'mensagemCep' | 'buscandoCep' | 'buscandoFrete' | 'erroFrete' | 'freteDisponivel' | 'freteSacola' | 'subtotalSacola' | 'metodoPagamento' | 'setMetodoPagamento' | 'processandoPedido'>;

/** Formulário com dados do comprador, endereço (com busca de CEP), frete e forma de pagamento. */
export function CheckoutForm({ checkoutAberto, sacola, pedidoParaPagamento, revisandoPedido, finalizarCompra, clienteNome, setClienteNome, clienteEmail, setClienteEmail, clienteCpf, setClienteCpf, enderecoEntrega, setEnderecoEntrega, mensagemCep, buscandoCep, buscandoFrete, erroFrete, freteDisponivel, freteSacola, subtotalSacola, metodoPagamento, setMetodoPagamento, processandoPedido }: CheckoutFormProps) {
  return (
    <>
      {checkoutAberto && sacola.length > 0 && !pedidoParaPagamento && !revisandoPedido && (
        <form
          onSubmit={finalizarCompra}
          className="mt-4 pt-4 border-t border-stone-200 space-y-3"
        >
          <p className="text-xs uppercase tracking-wider font-semibold text-stone-700">
            Dados do comprador e forma de pagamento
          </p>
          <input
            required
            placeholder="Nome completo"
            value={clienteNome}
            onChange={(e) => setClienteNome(e.target.value)}
            className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
          />
          <input
            type="email"
            required
            placeholder="E-mail para acompanhamento"
            value={clienteEmail}
            onChange={(e) => setClienteEmail(e.target.value)}
            className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
          />
          <input
            required
            placeholder="CPF (apenas números)"
            value={clienteCpf}
            onChange={(e) => setClienteCpf(e.target.value)}
            className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
          />
          <p className="text-xs uppercase tracking-wider font-semibold text-stone-700 pt-2">Endereço de entrega</p>
          <input required id="endereco-cep" inputMode="numeric" pattern="[0-9]{8}" maxLength={8} placeholder="CEP (8 números)"
            aria-describedby="mensagem-consulta-cep"
            value={enderecoEntrega.cep} onChange={(e) => {
              const cep = e.target.value.replace(/\D/g, '').slice(0, 8);
              setEnderecoEntrega((atual) => cep === atual.cep ? atual : {
                ...atual, cep, logradouro: '', bairro: '', cidade: '', estado: '',
              });
            }}
            className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm" />
          <p id="mensagem-consulta-cep" role="status" aria-live="polite" className={`text-xs ${mensagemCep.includes('não encontrado') || mensagemCep.includes('Não foi possível') ? 'text-amber-800' : 'text-stone-500'}`}>
            {buscandoCep ? 'Consultando o CEP...' : mensagemCep}
          </p>
          <input required placeholder="Rua / Avenida" value={enderecoEntrega.logradouro}
            onChange={(e) => setEnderecoEntrega({ ...enderecoEntrega, logradouro: e.target.value })}
            className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm" />
          <div className="grid grid-cols-2 gap-2">
            <input required placeholder="Número" value={enderecoEntrega.numero} onChange={(e) => setEnderecoEntrega({ ...enderecoEntrega, numero: e.target.value })} className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm" />
            <input placeholder="Complemento (opcional)" value={enderecoEntrega.complemento} onChange={(e) => setEnderecoEntrega({ ...enderecoEntrega, complemento: e.target.value })} className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm" />
          </div>
          <input required placeholder="Bairro" value={enderecoEntrega.bairro} onChange={(e) => setEnderecoEntrega({ ...enderecoEntrega, bairro: e.target.value })} className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm" />
          <div className="grid grid-cols-2 gap-2">
            <input required placeholder="Cidade" value={enderecoEntrega.cidade} onChange={(e) => setEnderecoEntrega({ ...enderecoEntrega, cidade: e.target.value })} className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm" />
            <input required placeholder="UF" maxLength={2} value={enderecoEntrega.estado} onChange={(e) => setEnderecoEntrega({ ...enderecoEntrega, estado: e.target.value.toUpperCase() })} className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm" />
          </div>
          <p className="text-xs text-stone-500">
            {buscandoFrete
              ? 'Calculando estimativa para envio a partir de Maceió/AL...'
              : erroFrete
                ? erroFrete
                : !freteDisponivel
                  ? 'Informe um CEP válido para calcular a UF de destino e estimar o frete.'
                  : `Frete estimado desde Maceió/AL: ${freteSacola === 0 ? 'Grátis' : formatarMoeda(freteSacola)}${subtotalSacola >= 299 ? ' (grátis para compras a partir de R$ 299)' : ' (simulação acadêmica)'}`}
          </p>
          <select
            value={metodoPagamento}
            onChange={(e) => setMetodoPagamento(e.target.value)}
            className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm bg-white"
          >
            <option value="PIX">PIX (simulação)</option>
            <option value="CARTAO_CREDITO">Cartão de Crédito (simulação)</option>
            <option value="BOLETO">Boleto Bancário (simulação)</option>
          </select>
          <p className="text-xs text-amber-800 bg-amber-50 rounded-lg p-3">
            O frete é uma estimativa acadêmica baseada no CEP e não consulta transportadoras.
            Primeiro você revisa o pedido; depois ele será registrado e o pagamento simulado poderá ser aprovado.
          </p>
          <button
            type="submit"
            disabled={processandoPedido || buscandoFrete || !freteDisponivel}
            className="w-full py-3 bg-emerald-800 text-white rounded-lg text-xs uppercase tracking-widest font-medium hover:bg-emerald-900"
          >
            {processandoPedido
              ? 'Processando...'
              : 'Revisar pedido'}
          </button>
        </form>
      )}
    </>
  );
}
