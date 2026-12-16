import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { NotificationBanner } from '../components/layout/NotificationBanner';
import type { Notificacao } from '../types/app';
import { formatarMoeda } from '../utils/display';

describe('formatarMoeda', () => {
  it('formata números e textos em reais', () => {
    expect(formatarMoeda(1234.5)).toBe('R$ 1.234,50');
    expect(formatarMoeda('99.9')).toBe('R$ 99,90');
  });
});

describe('NotificationBanner', () => {
  function BannerComEstado() {
    const [notificacao, setNotificacao] = useState<Notificacao>({ tipo: 'ok', texto: 'Pedido registrado.' });
    return <NotificationBanner notificacao={notificacao} setNotificacao={setNotificacao} />;
  }

  it('mostra a mensagem e some ao clicar no ×', async () => {
    render(<BannerComEstado />);
    expect(screen.getByText('Pedido registrado.')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: '×' }));

    expect(screen.queryByText('Pedido registrado.')).not.toBeInTheDocument();
  });
});
