import { beforeEach, expect, test, vi } from 'vitest';

import { getProducts } from './ProductsService';

const { order } = vi.hoisted(() => ({ order: vi.fn() }));

vi.mock('../config/supabase', () => ({
  supabase: {
    from: () => ({ select: () => ({ order }) }),
  },
}));

beforeEach(() => {
  order.mockReset();
});

test('devuelve los productos obtenidos de Supabase', async () => {
  const products = [{ id: 1, titulo: 'Producto', created_at: '2026-01-01' }];
  order.mockResolvedValue({ data: products, error: null });

  await expect(getProducts()).resolves.toEqual(products);
});

test('muestra el mensaje de error devuelto por Supabase', async () => {
  const error = { message: 'No se encuentra la tabla products', code: 'PGRST205' };
  order.mockResolvedValue({ data: null, error });

  await expect(getProducts()).rejects.toThrow(error.message);
});
