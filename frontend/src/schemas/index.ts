import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().min(1, 'Email wajib diisi.').email('Format email tidak valid.'),
  password: z.string().min(6, 'Kata sandi minimal 6 karakter.'),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const productSchema = z.object({
  sku: z
    .string()
    .min(1, 'SKU wajib diisi.')
    .max(64, 'SKU maksimal 64 karakter.')
    .regex(/^[A-Za-z0-9_-]+$/, 'SKU hanya boleh berisi huruf, angka, tanda hubung (-), atau garis bawah (_).'),
  name: z.string().min(1, 'Nama barang wajib diisi.').max(200, 'Nama maksimal 200 karakter.'),
  category_id: z.coerce.number().int().positive('Kategori wajib dipilih.'),
  unit: z.string().min(1, 'Satuan wajib diisi.').max(30, 'Satuan maksimal 30 karakter.'),
  minimum_stock: z.coerce.number().int().min(0, 'Minimum stock tidak boleh negatif.'),
  description: z.string().optional().nullable(),
  is_active: z.boolean().default(true),
});

export type ProductFormValues = z.infer<typeof productSchema>;

export const categorySchema = z.object({
  name: z.string().min(1, 'Nama kategori wajib diisi.').max(100, 'Maksimal 100 karakter.'),
  description: z.string().optional().nullable(),
});

export type CategoryFormValues = z.infer<typeof categorySchema>;

export const supplierSchema = z.object({
  name: z.string().min(1, 'Nama pemasok wajib diisi.').max(150, 'Maksimal 150 karakter.'),
  contact_person: z.string().max(100, 'Maksimal 100 karakter.').optional().nullable(),
  phone: z.string().max(30, 'Maksimal 30 karakter.').optional().nullable(),
  email: z
    .string()
    .email('Format email tidak valid.')
    .max(150)
    .optional()
    .or(z.literal(''))
    .nullable(),
  address: z.string().optional().nullable(),
  is_active: z.boolean().default(true),
});

export type SupplierFormValues = z.infer<typeof supplierSchema>;

export const transactionInSchema = z.object({
  supplier_id: z.coerce.number().int().positive().optional().nullable().or(z.literal('')),
  transaction_date: z.string().min(1, 'Tanggal transaksi wajib diisi.'),
  reference_number: z.string().max(100).optional().nullable(),
  notes: z.string().optional().nullable(),
  items: z
    .array(
      z.object({
        product_id: z.coerce.number().int().positive('Barang wajib dipilih.'),
        quantity: z.coerce.number().int().min(1, 'Kuantitas minimal 1.'),
        unit_cost: z.coerce.number().min(0, 'Harga satuan tidak boleh negatif.').optional().nullable(),
        notes: z.string().max(255).optional().nullable(),
      })
    )
    .min(1, 'Minimal harus terdapat 1 barang.'),
});

export type TransactionInFormValues = z.infer<typeof transactionInSchema>;

export const transactionOutSchema = z.object({
  transaction_date: z.string().min(1, 'Tanggal transaksi wajib diisi.'),
  reference_number: z.string().max(100).optional().nullable(),
  notes: z.string().optional().nullable(),
  items: z
    .array(
      z.object({
        product_id: z.coerce.number().int().positive('Barang wajib dipilih.'),
        quantity: z.coerce.number().int().min(1, 'Kuantitas minimal 1.'),
        notes: z.string().max(255).optional().nullable(),
      })
    )
    .min(1, 'Minimal harus terdapat 1 barang.'),
});

export type TransactionOutFormValues = z.infer<typeof transactionOutSchema>;

export const adjustmentSchema = z.object({
  product_id: z.coerce.number().int().positive('Barang wajib dipilih.'),
  quantity_after: z.coerce.number().int().min(0, 'Stok setelah penyesuaian minimal 0.'),
  reason: z.string().min(5, 'Alasan penyesuaian wajib diisi minimal 5 karakter.'),
});

export type AdjustmentFormValues = z.infer<typeof adjustmentSchema>;

export const userCreateSchema = z.object({
  name: z.string().min(1, 'Nama wajib diisi.').max(150),
  email: z.string().min(1, 'Email wajib diisi.').email('Format email tidak valid.').max(150),
  password: z.string().min(8, 'Kata sandi minimal 8 karakter.'),
  role: z.string().min(1, 'Role wajib dipilih.'),
  is_active: z.boolean().default(true),
});

export const userUpdateSchema = z.object({
  name: z.string().min(1, 'Nama wajib diisi.').max(150),
  email: z.string().min(1, 'Email wajib diisi.').email('Format email tidak valid.').max(150),
  password: z.string().min(8, 'Kata sandi minimal 8 karakter.').optional().or(z.literal('')),
  role: z.string().min(1, 'Role wajib dipilih.'),
  is_active: z.boolean().default(true),
});

