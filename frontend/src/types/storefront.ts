import type { useStorefront } from '../hooks/useStorefront';

/** Estado e ações da vitrine, sacola e checkout (vindos do hook useStorefront). */
export type StorefrontState = ReturnType<typeof useStorefront>;
