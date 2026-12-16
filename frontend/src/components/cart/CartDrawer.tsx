import type { StorefrontState } from '../../types/storefront';
import { CartItems } from './CartItems';
import { CartSummary } from './CartSummary';
import { CheckoutForm } from './CheckoutForm';
import { OrderReview } from './OrderReview';
import { PaymentStep } from './PaymentStep';

interface CartDrawerProps {
  loja: StorefrontState;
}

/**
 * Gaveta lateral da sacola. O checkout passa por três etapas, cada uma exibida pela própria
 * condição: dados do comprador → revisão → pagamento simulado.
 */
export function CartDrawer({ loja }: CartDrawerProps) {
  const { sacolaAberta, setSacolaAberta, setCheckoutAberto } = loja;

  return (
    <>
      {sacolaAberta && (
        <div className="fixed inset-0 z-50 bg-black/50 flex justify-end">
          <div className="bg-white w-full max-w-md h-full flex flex-col justify-between p-6 overflow-y-auto shadow-2xl">
            <div>
              <div className="flex justify-between items-center pb-4 border-b border-stone-200">
                <h2 className="text-lg font-medium">Sua Sacola</h2>
                <button
                  onClick={() => {
                    setSacolaAberta(false);
                    setCheckoutAberto(false);
                  }}
                  className="p-3 -m-3 text-xl text-stone-400 hover:text-stone-900"
                >
                  ×
                </button>
              </div>

              <CartItems {...loja} />
              <CheckoutForm {...loja} />
              <OrderReview {...loja} />
              <PaymentStep {...loja} />
            </div>

            <CartSummary {...loja} />
          </div>
        </div>
      )}
    </>
  );
}
