import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { StatusBadge } from '../components/data-display/StatusBadge';
import { productSchema, transactionOutSchema } from '../schemas';

describe('StatusBadge component', () => {
  it('renders IN and OUT badges with explicit labels', () => {
    render(
      <div>
        <StatusBadge status="IN" />
        <StatusBadge status="OUT" />
      </div>
    );
    expect(screen.getByText('Barang Masuk')).toBeInTheDocument();
    expect(screen.getByText('Barang Keluar')).toBeInTheDocument();
  });
});

describe('Zod validation schemas', () => {
  it('rejects negative minimum_stock on productSchema', () => {
    const res = productSchema.safeParse({
      sku: 'SKU-01',
      name: 'Test Item',
      category_id: 1,
      unit: 'pcs',
      minimum_stock: -1,
      is_active: true,
    });
    expect(res.success).toBe(false);
  });

  it('rejects zero quantity on transactionOutSchema', () => {
    const res = transactionOutSchema.safeParse({
      transaction_date: '2026-12-08T10:00',
      items: [{ product_id: 1, quantity: 0 }],
    });
    expect(res.success).toBe(false);
  });
});

