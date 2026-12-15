import type { Dispatch, FormEventHandler, SetStateAction } from 'react';

interface AdminLoginPageProps {
  abaAtiva: 'vitrine' | 'trocas' | 'admin';
  adminLogado: boolean;
  handleLoginAdmin: FormEventHandler<HTMLFormElement>;
  loginEmail: string;
  setLoginEmail: Dispatch<SetStateAction<string>>;
  loginSenha: string;
  setLoginSenha: Dispatch<SetStateAction<string>>;
  autenticando: boolean;
}

export function AdminLoginPage(props: AdminLoginPageProps) {
  const {
    abaAtiva,
    adminLogado,
    handleLoginAdmin,
    loginEmail,
    setLoginEmail,
    loginSenha,
    setLoginSenha,
    autenticando,
  } = props;

  return <>
      {/* --------------------------------------------------------------------
          8.5 ABA 3A: TELA DE LOGIN RESTRITA DO LOJISTA (/admin)
         -------------------------------------------------------------------- */}
      {abaAtiva === 'admin' && !adminLogado && (
        <main className="max-w-md mx-auto px-4 sm:px-6 py-16">
          <div className="bg-white border border-stone-200 rounded-2xl p-8 shadow-sm">
            <span className="text-xs uppercase tracking-[0.2em] text-stone-400">
              Área Restrita
            </span>
            <h1 className="text-2xl font-light mt-1 mb-2">Acesso ao Painel Lojista</h1>
            <p className="text-xs text-stone-500 mb-6">
              Identifique-se para gerenciar o catálogo, ajustar estoque por SKU e confirmar entregas.
            </p>

            <form onSubmit={handleLoginAdmin} className="space-y-4">
              <div>
                <label className="block text-xs uppercase tracking-wider text-stone-500 mb-1">
                  E-mail Administrativo
                </label>
                <input
                  type="email"
                  required
                  placeholder="admin@ateliermoda.com.br"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-stone-300 rounded-lg text-sm"
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-stone-500 mb-1">
                  Senha
                </label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={loginSenha}
                  onChange={(e) => setLoginSenha(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-stone-300 rounded-lg text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={autenticando}
                className="w-full py-3 bg-stone-900 text-white rounded-lg text-xs uppercase tracking-widest font-medium hover:bg-stone-800"
              >
                {autenticando ? 'Verificando...' : 'Entrar no Painel'}
              </button>
            </form>
          </div>
        </main>
      )}


  </>;
}
