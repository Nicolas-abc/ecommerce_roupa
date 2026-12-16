import { useEffect, useMemo, useState, type FormEvent } from 'react';
import type { useAdminPanel } from '../../hooks/useAdminPanel';
import type { Produto } from '../../services/api';
import { CATEGORIAS_PRODUTO, FALLBACK_IMG } from '../../utils/display';

type EditModalModel = ReturnType<typeof useAdminPanel>['editModal'];

interface EditProductModalProps {
  editModal: EditModalModel;
}

const TIPOS_IMAGEM = ['image/jpeg', 'image/png', 'image/webp'];

/** Modal do lojista para editar os dados de uma peça já cadastrada (SKUs e estoque ficam no inventário). */
export function EditProductModal({ editModal }: EditProductModalProps) {
  const { produtoEmEdicao } = editModal;
  if (!produtoEmEdicao) return null;
  // A key recria o formulário com os dados certos sempre que outra peça é aberta.
  return <FormularioEdicao key={produtoEmEdicao.id} produto={produtoEmEdicao} editModal={editModal} />;
}

function FormularioEdicao({ produto, editModal }: { produto: Produto; editModal: EditModalModel }) {
  const { setProdutoEmEdicao, salvandoEdicao, handleSalvarEdicao, avisar } = editModal;
  const [nome, setNome] = useState(produto.nome);
  const [preco, setPreco] = useState(String(Number(produto.precoBase)));
  const [categoria, setCategoria] = useState(produto.categoria);
  const [composicao, setComposicao] = useState(produto.composicaoTextil ?? '');
  const [descricao, setDescricao] = useState(produto.descricao ?? '');
  const [imagem, setImagem] = useState<File | null>(null);

  const previaImagem = useMemo(() => (imagem ? URL.createObjectURL(imagem) : null), [imagem]);
  useEffect(() => {
    if (!previaImagem) return;
    return () => URL.revokeObjectURL(previaImagem);
  }, [previaImagem]);

  const categorias = CATEGORIAS_PRODUTO.includes(produto.categoria)
    ? CATEGORIAS_PRODUTO
    : [produto.categoria, ...CATEGORIAS_PRODUTO];

  const fechar = () => setProdutoEmEdicao(null);

  const salvar = (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    void handleSalvarEdicao(
      {
        nome,
        precoBase: Number(preco),
        categoria,
        composicaoTextil: composicao,
        descricao,
      },
      imagem ?? undefined
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-medium">Editar peça</h3>
          <button
            type="button"
            aria-label="Fechar edição"
            onClick={fechar}
            className="p-3 -m-3 text-stone-400 hover:text-stone-900 font-bold"
          >
            ×
          </button>
        </div>
        <form onSubmit={salvar} className="space-y-3">
          <div>
            <label className="block text-xs text-stone-500 mb-1">Nome da Peça *</label>
            <input
              required
              minLength={2}
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-stone-500 mb-1">Preço Base (R$) *</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={preco}
                onChange={(e) => setPreco(e.target.value)}
                className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-stone-500 mb-1">Categoria *</label>
              <select
                value={categoria}
                onChange={(e) => setCategoria(e.target.value)}
                className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm bg-white"
              >
                {categorias.map((opcao) => (
                  <option key={opcao}>{opcao}</option>
                ))}
              </select>
            </div>
          </div>
          <p className="text-[11px] text-stone-500 -mt-1">
            Mudar o preço vale para novas compras. Pedidos já feitos mantêm o valor pago.
          </p>
          <div>
            <label className="block text-xs text-stone-500 mb-1">Composição Têxtil</label>
            <input
              value={composicao}
              onChange={(e) => setComposicao(e.target.value)}
              className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-stone-500 mb-1">Descrição</label>
            <textarea
              rows={2}
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-stone-500 mb-1">Foto</label>
            <div className="flex items-center gap-3">
              <img
                src={previaImagem || produto.imagemUrl || FALLBACK_IMG}
                alt={`Foto de ${produto.nome}`}
                className="h-20 w-16 rounded-md object-cover border border-stone-200"
              />
              <div className="min-w-0 flex-1">
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => {
                    const arquivo = e.currentTarget.files?.[0];
                    if (!arquivo) return;
                    if (!TIPOS_IMAGEM.includes(arquivo.type)) {
                      e.currentTarget.value = '';
                      avisar('erro', 'Escolha uma imagem JPG, PNG ou WEBP.');
                      return;
                    }
                    if (arquivo.size > 5 * 1024 * 1024) {
                      e.currentTarget.value = '';
                      avisar('erro', 'A imagem deve ter no máximo 5 MB.');
                      return;
                    }
                    setImagem(arquivo);
                  }}
                  className="w-full text-xs file:mr-3 file:rounded-md file:border-0 file:bg-stone-100 file:px-3 file:py-1.5 file:text-xs"
                />
                <p className="mt-1 text-[11px] text-stone-400">
                  {imagem ? 'A foto nova substitui a atual ao salvar.' : 'Deixe em branco para manter a foto atual.'}
                </p>
              </div>
            </div>
          </div>
          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={fechar}
              className="flex-1 py-2.5 border border-stone-300 rounded-lg text-xs uppercase tracking-widest font-medium"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={salvandoEdicao}
              className="flex-1 py-2.5 bg-stone-900 text-white rounded-lg text-xs uppercase tracking-widest font-medium disabled:cursor-not-allowed disabled:opacity-60"
            >
              {salvandoEdicao ? 'Salvando...' : 'Salvar alterações'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
