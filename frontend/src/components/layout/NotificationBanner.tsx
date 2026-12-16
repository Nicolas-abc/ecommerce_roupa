import type { Dispatch, SetStateAction } from 'react';
import type { Notificacao } from '../../types/app';

interface NotificationBannerProps {
  notificacao: Notificacao;
  setNotificacao: Dispatch<SetStateAction<Notificacao>>;
}

/** Banner de feedback (sucesso / erro). */
export function NotificationBanner({ notificacao, setNotificacao }: NotificationBannerProps) {
  return (
    <>
      {notificacao && (
        <div
          className={`max-w-7xl mx-auto mt-4 px-4 sm:px-6 ${
            notificacao.tipo === 'ok' ? 'text-emerald-900' : 'text-rose-900'
          }`}
        >
          <div
            className={`p-3.5 rounded-lg border text-sm flex justify-between items-center ${
              notificacao.tipo === 'ok'
                ? 'bg-emerald-50 border-emerald-200'
                : 'bg-rose-50 border-rose-200'
            }`}
          >
            <span>{notificacao.texto}</span>
            <button onClick={() => setNotificacao(null)} className="font-bold px-3 -mr-1 py-2 -my-2">
              ×
            </button>
          </div>
        </div>
      )}
    </>
  );
}
