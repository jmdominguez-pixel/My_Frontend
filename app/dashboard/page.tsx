'use client';

import { useEffect, useState, useCallback, FormEvent, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

type UserRole = 'admin' | 'customer';

type ResourceKey =
  | 'food-item'
  | 'category'
  | 'restaurant'
  | 'orders'
  | 'order-item'
  | 'payment'
  | 'delivery'
  | 'customer'
  | 'staff'
  | 'users';

interface FieldDef {
  name: string;
  label: string;
  type?: 'text' | 'number';
  placeholder?: string;
  required?: boolean;
  updateEndpoint?: string;
}

interface ResourceConfig {
  key: ResourceKey;
  label: string;
  tableName: string;
  idField: string;
  fields: FieldDef[];
}

interface CartItem {
  food_id: number;
  food_name: string;
  price: number;
  category_id: number;
  image_url?: string | null;
  quantity: number;
}

const SAMPLE_FOOD_PHOTOS = [
  {
    label: 'Rice Meal',
    url: 'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=800&q=80',
  },
  {
    label: 'Burger & Fries',
    url: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80',
  },
  {
    label: 'Pasta',
    url: 'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=800&q=80',
  },
  {
    label: 'Iced Drink',
    url: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=800&q=80',
  },
];

const FALLBACK_FOOD_IMG =
  'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80';

const ADMIN_RESOURCES: ResourceConfig[] = [
  {
    key: 'food-item',
    label: 'Food Products',
    tableName: 'Food_Item',
    idField: 'food_id',
    fields: [
      { name: 'category_id', label: 'Category', type: 'number', placeholder: '1', required: true },
      { name: 'food_name', label: 'Food Product Name', placeholder: 'Classic Bicol Express', required: true },
      { name: 'description', label: 'Description', placeholder: 'Creamy coconut pork simmered with chilies' },
      { name: 'image_url', label: 'Picture URL', placeholder: 'https://images.unsplash.com/...' },
      { name: 'price', label: 'Price (PHP)', type: 'number', placeholder: '165.00', required: true },
      { name: 'availability', label: 'Availability (1 = Available, 0 = Sold Out)', type: 'number', placeholder: '1' },
    ],
  },
  {
    key: 'category',
    label: 'Categories',
    tableName: 'Category',
    idField: 'category_id',
    fields: [
      { name: 'restaurant_id', label: 'Restaurant ID', type: 'number', placeholder: '1', required: true },
      { name: 'category_name', label: 'Category Name', placeholder: 'Rice Meals', required: true },
    ],
  },
  {
    key: 'restaurant',
    label: 'Restaurants',
    tableName: 'Restaurant',
    idField: 'restaurant_id',
    fields: [
      { name: 'restaurant_name', label: 'Restaurant Name', placeholder: 'Bicol Kusina', required: true },
      { name: 'phone', label: 'Phone', placeholder: '+63544721234', required: true },
      { name: 'address', label: 'Address', placeholder: 'Naga City', required: true },
    ],
  },
  {
    key: 'orders',
    label: 'Orders',
    tableName: 'Orders',
    idField: 'order_id',
    fields: [
      { name: 'customer_id', label: 'Customer ID', type: 'number', placeholder: '1', required: true },
      { name: 'restaurant_id', label: 'Restaurant ID', type: 'number', placeholder: '1', required: true },
      { name: 'total_amount', label: 'Total Amount', type: 'number', placeholder: '165.00', required: true },
      { name: 'order_status', label: 'Order Status (Pending / Preparing / Completed)', placeholder: 'Pending' },
    ],
  },
  {
    key: 'order-item',
    label: 'Order Items',
    tableName: 'Order_Item',
    idField: 'order_item_id',
    fields: [
      { name: 'order_id', label: 'Order ID', type: 'number', placeholder: '1', required: true },
      { name: 'food_id', label: 'Food ID', type: 'number', placeholder: '1', required: true },
      { name: 'quantity', label: 'Quantity', type: 'number', placeholder: '1', required: true },
      { name: 'subtotal', label: 'Subtotal', type: 'number', placeholder: '165.00', required: true },
    ],
  },
  {
    key: 'payment',
    label: 'Payments',
    tableName: 'Payment',
    idField: 'payment_id',
    fields: [
      { name: 'order_id', label: 'Order ID', type: 'number', placeholder: '1', required: true },
      { name: 'payment_method', label: 'Payment Method', placeholder: 'GCash', required: true },
      { name: 'payment_status', label: 'Payment Status (Pending / Paid)', placeholder: 'Paid' },
      { name: 'amount', label: 'Amount', type: 'number', placeholder: '165.00', required: true },
    ],
  },
  {
    key: 'delivery',
    label: 'Deliveries',
    tableName: 'Delivery',
    idField: 'delivery_id',
    fields: [
      { name: 'order_id', label: 'Order ID', type: 'number', placeholder: '1', required: true },
      { name: 'delivery_address', label: 'Delivery Address', placeholder: 'Milaor, Camarines Sur', required: true },
      { name: 'delivery_status', label: 'Delivery Status (Pending / On the way / Delivered)', placeholder: 'Pending' },
    ],
  },
  {
    key: 'customer',
    label: 'Customers',
    tableName: 'Customer',
    idField: 'customer_id',
    fields: [
      { name: 'first_name', label: 'First Name', placeholder: 'Juan', required: true },
      { name: 'last_name', label: 'Last Name', placeholder: 'Dela Cruz', required: true },
      { name: 'email', label: 'Email', placeholder: 'juan@example.com', required: true },
      { name: 'phone', label: 'Phone', placeholder: '+639171234567', required: true },
      { name: 'address', label: 'Address', placeholder: 'Milaor, Camarines Sur', required: true },
    ],
  },
  {
    key: 'staff',
    label: 'Staff',
    tableName: 'Staff',
    idField: 'staff_id',
    fields: [
      { name: 'restaurant_id', label: 'Restaurant ID', type: 'number', placeholder: '1', required: true },
      { name: 'first_name', label: 'First Name', placeholder: 'Ana', required: true },
      { name: 'last_name', label: 'Last Name', placeholder: 'Reyes', required: true },
      { name: 'role', label: 'Role', placeholder: 'Chef', required: true },
      { name: 'phone', label: 'Phone', placeholder: '+639181112233', required: true },
    ],
  },
  {
    key: 'users',
    label: 'Users & Roles',
    tableName: 'users',
    idField: 'user_id',
    fields: [
      { name: 'username', label: 'Username / Email', placeholder: 'admin', required: true },
      { name: 'password', label: 'Password', placeholder: 'Secret123!', required: true },
      { name: 'role', label: 'Role (admin / customer)', placeholder: 'admin', required: true },
      { name: 'customer_id', label: 'Customer ID (optional)', type: 'number', placeholder: '1' },
    ],
  },
];

/* ============================================================================
   1. ADMIN PORTAL COMPONENT (Full GET, POST, PUT, DELETE across all tables)
   ============================================================================ */
function AdminPortal({
  token,
  userEmail,
  onLogout,
}: {
  token: string;
  userEmail: string;
  onLogout: () => void;
}) {
  const [activeKey, setActiveKey] = useState<ResourceKey>('food-item');
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [categories, setCategories] = useState<Record<string, unknown>[]>([]);
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [editingId, setEditingId] = useState<number | string | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const activeResource =
    ADMIN_RESOURCES.find((r) => r.key === activeKey) || ADMIN_RESOURCES[0];

  const headers = useCallback(
    (): HeadersInit => ({
      'Content-Type': 'application/json',
      'x-user-role': 'admin',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    }),
    [token],
  );

  const loadCounts = useCallback(async () => {
    const next: Record<string, number> = {};
    await Promise.all(
      ADMIN_RESOURCES.map(async (resItem) => {
        try {
          const res = await fetch(`${API_BASE}/${resItem.key}`, { headers: headers() });
          if (res.ok) {
            const data = await res.json();
            next[resItem.key] = Array.isArray(data) ? data.length : 0;
          }
        } catch {
          // Ignore single count error
        }
      }),
    );
    setCounts(next);
  }, [headers]);

  const loadRows = useCallback(
    async (key: ResourceKey) => {
      setLoading(true);
      setError('');
      try {
        const [listRes, catRes] = await Promise.all([
          fetch(`${API_BASE}/${key}`, { headers: headers() }),
          fetch(`${API_BASE}/category`, { headers: headers() }),
        ]);
        const listData = await listRes.json().catch(() => []);
        if (!listRes.ok) {
          throw new Error(listData.message || `GET /${key} failed (${listRes.status}).`);
        }
        const safeList = Array.isArray(listData) ? listData : [];
        setRows(safeList);
        setCounts((prev) => ({ ...prev, [key]: safeList.length }));

        if (catRes.ok) {
          const catData = await catRes.json().catch(() => []);
          setCategories(Array.isArray(catData) ? catData : []);
        }
      } catch (err) {
        setRows([]);
        setError(err instanceof Error ? err.message : 'Unable to fetch records.');
      } finally {
        setLoading(false);
      }
    },
    [headers],
  );

  useEffect(() => {
    loadCounts();
  }, [loadCounts]);

  useEffect(() => {
    setEditingId(null);
    setFormValues({});
    setMessage('');
    loadRows(activeKey);
  }, [activeKey, loadRows]);

  function startEdit(row: Record<string, unknown>) {
    const id = row[activeResource.idField];
    if (id === undefined || id === null) return;
    setEditingId(id as number | string);
    setError('');
    setMessage('');

    const prefilled: Record<string, string> = {};
    for (const field of activeResource.fields) {
      if (field.name === 'password') {
        prefilled[field.name] = '';
      } else {
        prefilled[field.name] = row[field.name] !== undefined && row[field.name] !== null ? String(row[field.name]) : '';
      }
    }
    setFormValues(prefilled);
  }

  function cancelEdit() {
    setEditingId(null);
    setFormValues({});
  }

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setMessage('');

    const payload: Record<string, string | number> = {};
    for (const field of activeResource.fields) {
      const raw = (formValues[field.name] ?? '').trim();
      if (raw !== '') {
        payload[field.name] = field.type === 'number' ? Number(raw) : raw;
      }
    }

    const isUpdate = editingId !== null;
    // UsersController updates role via PUT /users/:id/role; all other resources use PUT /:resource/:id
    const url =
      isUpdate && activeResource.key === 'users'
        ? `${API_BASE}/users/${editingId}/role`
        : isUpdate
          ? `${API_BASE}/${activeResource.key}/${editingId}`
          : `${API_BASE}/${activeResource.key}`;

    const method = isUpdate ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: headers(),
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || `${method} request failed (${res.status}).`);
      }

      setEditingId(null);
      setFormValues({});
      setMessage(
        isUpdate
          ? `Updated ${activeResource.tableName} #${editingId} (PUT).`
          : `Created new ${activeResource.tableName} record (POST).`,
      );
      await loadRows(activeKey);
      await loadCounts();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: unknown) {
    if (id === undefined || id === null) return;
    setError('');
    setMessage('');
    try {
      const res = await fetch(`${API_BASE}/${activeResource.key}/${id}`, {
        method: 'DELETE',
        headers: headers(),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || `DELETE failed (${res.status}).`);
      }
      if (editingId === id) {
        cancelEdit();
      }
      setMessage(`Deleted ${activeResource.tableName} #${id} (DELETE).`);
      await loadRows(activeKey);
      await loadCounts();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    }
  }

  const columns = rows.length > 0 ? Object.keys(rows[0]) : [];
  const previewImageUrl = (formValues.image_url || '').trim();

  return (
    <div className="min-h-screen bg-slate-100">
      {/* Admin Top Header */}
      <header className="border-b border-slate-800 bg-slate-900 text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-600 text-sm font-bold text-white"
            >
              KF
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold">KusinaFlow Admin Portal</h1>
                <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300 ring-1 ring-inset ring-emerald-500/40">
                  ADMIN • FULL CRUD (GET / POST / PUT / DELETE)
                </span>
              </div>
              <p className="text-xs text-slate-400">Signed in as {userEmail || 'Admin'}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => loadRows(activeKey)}
              className="rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700"
            >
              Refresh (GET)
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="rounded-lg bg-orange-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-orange-700"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-6 py-8">
        {/* All-Table KPI Summary Cards */}
        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-5">
          {ADMIN_RESOURCES.map((item) => {
            const selected = item.key === activeKey;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveKey(item.key)}
                className={`rounded-xl border p-3.5 text-left transition ${
                  selected
                    ? 'border-orange-600 bg-white ring-2 ring-orange-600/20'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">{item.label}</span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-900">
                    {counts[item.key] ?? 0}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-400">Table: {item.tableName}</p>
              </button>
            );
          })}
        </div>

        {error && (
          <div className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}
        {message && (
          <div className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {message}
          </div>
        )}

        {/* Main 2-Column CRUD Workspace */}
        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          {/* POST / PUT Form */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-1">
            <div className="flex items-center justify-between">
              <div>
                <span
                  className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-bold uppercase ${
                    editingId !== null
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {editingId !== null ? `PUT /${activeResource.key}/${editingId}` : `POST /${activeResource.key}`}
                </span>
                <h2 className="mt-2 text-base font-bold text-slate-900">
                  {editingId !== null
                    ? `Edit ${activeResource.tableName} #${editingId}`
                    : `Create ${activeResource.tableName}`}
                </h2>
              </div>

              {editingId !== null && (
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
              )}
            </div>

            {activeResource.key === 'food-item' && (
              <div className="mt-4">
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                  <img
                    src={previewImageUrl || FALLBACK_FOOD_IMG}
                    alt="Food preview"
                    className="h-36 w-full object-cover"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = FALLBACK_FOOD_IMG;
                    }}
                  />
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {SAMPLE_FOOD_PHOTOS.map((sample) => (
                    <button
                      key={sample.label}
                      type="button"
                      onClick={() =>
                        setFormValues((prev) => ({ ...prev, image_url: sample.url }))
                      }
                      className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-orange-50 hover:text-orange-700"
                    >
                      + {sample.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <form onSubmit={handleSave} className="mt-4 space-y-3.5">
              {activeResource.fields.map((field) => {
                // When editing a user, only role is updated via PUT /users/:id/role
                if (editingId !== null && activeResource.key === 'users' && field.name !== 'role') {
                  return null;
                }

                if (
                  activeResource.key === 'food-item' &&
                  field.name === 'category_id' &&
                  categories.length > 0
                ) {
                  return (
                    <div key={field.name}>
                      <label className="block text-xs font-medium text-slate-700">
                        Category <span className="text-orange-600">*</span>
                      </label>
                      <select
                        required
                        value={formValues.category_id ?? ''}
                        onChange={(e) =>
                          setFormValues((prev) => ({ ...prev, category_id: e.target.value }))
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                      >
                        <option value="">Select category...</option>
                        {categories.map((cat) => (
                          <option key={String(cat.category_id)} value={String(cat.category_id)}>
                            #{String(cat.category_id)} — {String(cat.category_name)}
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                }

                return (
                  <div key={field.name}>
                    <label className="block text-xs font-medium text-slate-700">
                      {field.label} {field.required && <span className="text-orange-600">*</span>}
                    </label>
                    <input
                      type={field.type || 'text'}
                      step={field.type === 'number' ? 'any' : undefined}
                      required={field.required}
                      value={formValues[field.name] ?? ''}
                      onChange={(e) =>
                        setFormValues((prev) => ({ ...prev, [field.name]: e.target.value }))
                      }
                      placeholder={field.placeholder}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                );
              })}

              <button
                type="submit"
                disabled={submitting}
                className={`w-full rounded-lg px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60 ${
                  editingId !== null
                    ? 'bg-amber-600 hover:bg-amber-700'
                    : 'bg-orange-600 hover:bg-orange-700'
                }`}
              >
                {submitting
                  ? 'Saving...'
                  : editingId !== null
                    ? `Update ${activeResource.tableName} (PUT)`
                    : `Create ${activeResource.tableName} (POST)`}
              </button>
            </form>
          </div>

          {/* GET / PUT / DELETE Records View */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-2">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {activeResource.label} ({rows.length})
                </h2>
                <p className="text-xs text-slate-500">
                  GET <code className="text-slate-700">/{activeResource.key}</code> • Click{' '}
                  <strong>Edit</strong> to load into PUT form or <strong>Delete</strong> to remove
                </p>
              </div>
            </div>

            {loading ? (
              <p className="mt-6 text-sm text-slate-500">Loading records...</p>
            ) : rows.length === 0 ? (
              <p className="mt-6 text-sm text-slate-500">
                No records found in <span className="font-semibold">{activeResource.tableName}</span>.
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                      {columns.map((col) => (
                        <th key={col} className="px-3 py-2.5 font-semibold">
                          {col}
                        </th>
                      ))}
                      <th className="px-3 py-2.5 text-right font-semibold">CRUD Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rows.map((row, idx) => {
                      const recordId = row[activeResource.idField];
                      const isBeingEdited = editingId === recordId;
                      return (
                        <tr
                          key={String(recordId ?? idx)}
                          className={isBeingEdited ? 'bg-amber-50/70' : 'hover:bg-slate-50/70'}
                        >
                          {columns.map((col) => (
                            <td key={col} className="max-w-50 truncate px-3 py-2.5 text-slate-800 whitespace-nowrap">
                              {col === 'image_url' && row[col] ? (
                                <img
                                  src={String(row[col])}
                                  alt="thumb"
                                  className="h-9 w-12 rounded-md object-cover border border-slate-200"
                                  onError={(e) => {
                                    (e.currentTarget as HTMLImageElement).src = FALLBACK_FOOD_IMG;
                                  }}
                                />
                              ) : (
                                String(row[col] ?? '')
                              )}
                            </td>
                          ))}
                          <td className="px-3 py-2.5 text-right whitespace-nowrap">
                            {recordId !== undefined && (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => startEdit(row)}
                                  className="rounded-md border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                                >
                                  Edit (PUT)
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDelete(recordId)}
                                  className="rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-100"
                                >
                                  Delete
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   2. CUSTOMER ORDERING PORTAL COMPONENT (Browse Menu, Cart, Checkout, My Orders)
   ============================================================================ */
function CustomerPortal({
  token,
  userEmail,
  customerId,
  onLogout,
}: {
  token: string;
  userEmail: string;
  customerId: string;
  onLogout: () => void;
}) {
  const [tab, setTab] = useState<'menu' | 'my-orders'>('menu');
  const [foods, setFoods] = useState<Record<string, unknown>[]>([]);
  const [categories, setCategories] = useState<Record<string, unknown>[]>([]);
  const [restaurants, setRestaurants] = useState<Record<string, unknown>[]>([]);
  const [myOrders, setMyOrders] = useState<Record<string, unknown>[]>([]);
  const [myPayments, setMyPayments] = useState<Record<string, unknown>[]>([]);
  const [myDeliveries, setMyDeliveries] = useState<Record<string, unknown>[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [paymentMethod, setPaymentMethod] = useState('GCash');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [loading, setLoading] = useState(false);
  const [checkingOut, setCheckingOut] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const headers = useCallback(
    (): HeadersInit => ({
      'Content-Type': 'application/json',
      'x-user-role': 'customer',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    }),
    [token],
  );

  const loadCustomerPortalData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [foodRes, catRes, restRes, ordRes, payRes, delRes] = await Promise.all([
        fetch(`${API_BASE}/food-item`, { headers: headers() }),
        fetch(`${API_BASE}/category`, { headers: headers() }),
        fetch(`${API_BASE}/restaurant`, { headers: headers() }),
        fetch(`${API_BASE}/orders`, { headers: headers() }),
        fetch(`${API_BASE}/payment`, { headers: headers() }),
        fetch(`${API_BASE}/delivery`, { headers: headers() }),
      ]);

      const foodData = foodRes.ok ? await foodRes.json() : [];
      const catData = catRes.ok ? await catRes.json() : [];
      const restData = restRes.ok ? await restRes.json() : [];
      const ordData = ordRes.ok ? await ordRes.json() : [];
      const payData = payRes.ok ? await payRes.json() : [];
      const delData = delRes.ok ? await delRes.json() : [];

      setFoods(
        (Array.isArray(foodData) ? foodData : []).filter(
          (item) => Number(item.availability ?? 1) === 1,
        ),
      );
      setCategories(Array.isArray(catData) ? catData : []);
      setRestaurants(Array.isArray(restData) ? restData : []);

      const filteredOrders = (Array.isArray(ordData) ? ordData : []).filter((o) =>
        customerId ? String(o.customer_id) === customerId : true,
      );
      const orderIds = new Set(filteredOrders.map((o) => Number(o.order_id)));

      setMyOrders(filteredOrders);
      setMyPayments(
        (Array.isArray(payData) ? payData : []).filter((p) => orderIds.has(Number(p.order_id))),
      );
      setMyDeliveries(
        (Array.isArray(delData) ? delData : []).filter((d) => orderIds.has(Number(d.order_id))),
      );

      if (customerId) {
        const custRes = await fetch(`${API_BASE}/customer/${customerId}`, { headers: headers() });
        if (custRes.ok) {
          const custData = await custRes.json();
          if (custData?.address) {
            setDeliveryAddress((prev) => prev || String(custData.address));
          }
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load menu.');
    } finally {
      setLoading(false);
    }
  }, [customerId, headers]);

  useEffect(() => {
    loadCustomerPortalData();
  }, [loadCustomerPortalData]);

  function addToCart(food: Record<string, unknown>) {
    const foodId = Number(food.food_id);
    setCart((prev) => {
      const existing = prev.find((item) => item.food_id === foodId);
      if (existing) {
        return prev.map((item) =>
          item.food_id === foodId ? { ...item, quantity: item.quantity + 1 } : item,
        );
      }
      return [
        ...prev,
        {
          food_id: foodId,
          food_name: String(food.food_name),
          price: Number(food.price || 0),
          category_id: Number(food.category_id),
          image_url: typeof food.image_url === 'string' ? food.image_url : null,
          quantity: 1,
        },
      ];
    });
    setMessage(`Added "${food.food_name}" to your order cart.`);
    setError('');
  }

  function updateCartQty(foodId: number, delta: number) {
    setCart((prev) =>
      prev
        .map((item) =>
          item.food_id === foodId ? { ...item, quantity: item.quantity + delta } : item,
        )
        .filter((item) => item.quantity > 0),
    );
  }

  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  async function handleCheckout(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!cart.length) return;
    setCheckingOut(true);
    setError('');
    setMessage('');

    const activeCustomerId = Number(customerId);
    if (!activeCustomerId) {
      setError('Your login is not linked to a Customer profile yet. Register as a customer first.');
      setCheckingOut(false);
      return;
    }

    try {
      const firstCat = categories.find((c) => Number(c.category_id) === cart[0].category_id);
      const restaurantId =
        Number(firstCat?.restaurant_id) || Number(restaurants[0]?.restaurant_id) || 1;

      // 1. Create Order
      const orderRes = await fetch(`${API_BASE}/orders`, {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({
          customer_id: activeCustomerId,
          restaurant_id: restaurantId,
          total_amount: Number(cartTotal.toFixed(2)),
          order_status: 'Pending',
        }),
      });
      const orderData = await orderRes.json().catch(() => ({}));
      if (!orderRes.ok || !orderData.order_id) {
        throw new Error(orderData.message || 'Could not create your order.');
      }

      const orderId = Number(orderData.order_id);

      // 2. Create Order_Items
      await Promise.all(
        cart.map((item) =>
          fetch(`${API_BASE}/order-item`, {
            method: 'POST',
            headers: headers(),
            body: JSON.stringify({
              order_id: orderId,
              food_id: item.food_id,
              quantity: item.quantity,
              subtotal: Number((item.price * item.quantity).toFixed(2)),
            }),
          }),
        ),
      );

      // 3. Create Payment record
      await fetch(`${API_BASE}/payment`, {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({
          order_id: orderId,
          payment_method: paymentMethod,
          payment_status: paymentMethod === 'Cash on Delivery' ? 'Pending' : 'Paid',
          amount: Number(cartTotal.toFixed(2)),
        }),
      });

      // 4. Create Delivery record if address provided
      if (deliveryAddress.trim()) {
        await fetch(`${API_BASE}/delivery`, {
          method: 'POST',
          headers: headers(),
          body: JSON.stringify({
            order_id: orderId,
            delivery_address: deliveryAddress.trim(),
            delivery_status: 'Pending',
          }),
        });
      }

      setCart([]);
      setMessage(`Order #${orderId} placed successfully! Check "My Orders" to track status.`);
      setTab('my-orders');
      await loadCustomerPortalData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout failed.');
    } finally {
      setCheckingOut(false);
    }
  }

  const visibleFoods =
    selectedCategory === 'all'
      ? foods
      : foods.filter((f) => String(f.category_id) === selectedCategory);

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Customer Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-600 text-sm font-bold text-white"
            >
              KF
            </Link>
            <div>
              <h1 className="text-lg font-bold text-slate-900">KusinaFlow Online Ordering</h1>
              <p className="text-xs text-slate-500">
                Welcome, {userEmail || 'Customer'}
                {customerId ? ` (Customer #${customerId})` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setTab('menu')}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold ${
                tab === 'menu'
                  ? 'bg-orange-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              Browse Menu
            </button>
            <button
              type="button"
              onClick={() => setTab('my-orders')}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold ${
                tab === 'my-orders'
                  ? 'bg-orange-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              My Orders ({myOrders.length})
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-6 py-8">
        {error && (
          <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}
        {message && (
          <div className="mb-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {message}
          </div>
        )}

        {tab === 'menu' ? (
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Food Menu Grid */}
            <div className="lg:col-span-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                    selectedCategory === 'all'
                      ? 'bg-slate-900 text-white'
                      : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  All Dishes ({foods.length})
                </button>
                {categories.map((cat) => (
                  <button
                    key={String(cat.category_id)}
                    type="button"
                    onClick={() => setSelectedCategory(String(cat.category_id))}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                      selectedCategory === String(cat.category_id)
                        ? 'bg-slate-900 text-white'
                        : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {String(cat.category_name)}
                  </button>
                ))}
              </div>

              {loading ? (
                <p className="mt-6 text-sm text-slate-500">Loading menu...</p>
              ) : visibleFoods.length === 0 ? (
                <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                  No available dishes in this category yet.
                </div>
              ) : (
                <div className="mt-5 grid gap-5 sm:grid-cols-2">
                  {visibleFoods.map((food) => {
                    const foodId = Number(food.food_id);
                    const catObj = categories.find(
                      (c) => Number(c.category_id) === Number(food.category_id),
                    );
                    const imgSrc =
                      typeof food.image_url === 'string' && food.image_url.trim()
                        ? food.image_url
                        : FALLBACK_FOOD_IMG;

                    return (
                      <div
                        key={foodId}
                        className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition hover:shadow-md"
                      >
                        <div className="relative h-44 w-full overflow-hidden bg-slate-100">
                          <img
                            src={imgSrc}
                            alt={String(food.food_name)}
                            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).src = FALLBACK_FOOD_IMG;
                            }}
                          />
                          <span className="absolute right-3 bottom-3 rounded-lg bg-slate-900/90 px-2.5 py-1 text-xs font-bold text-white">
                            PHP {Number(food.price || 0).toFixed(2)}
                          </span>
                        </div>

                        <div className="p-4">
                          <p className="text-[11px] font-semibold uppercase tracking-wide text-orange-600">
                            {catObj ? String(catObj.category_name) : 'Specialty'}
                          </p>
                          <h3 className="mt-0.5 text-base font-bold text-slate-900">
                            {String(food.food_name)}
                          </h3>
                          <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                            {food.description ? String(food.description) : 'Freshly prepared meal.'}
                          </p>

                          <button
                            type="button"
                            onClick={() => addToCart(food)}
                            className="mt-4 w-full rounded-lg bg-orange-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-orange-700"
                          >
                            + Add to Cart
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Customer Order Cart & Checkout */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-1 h-fit">
              <h2 className="text-base font-bold text-slate-900">
                Your Order Cart ({cart.reduce((s, i) => s + i.quantity, 0)})
              </h2>

              {cart.length === 0 ? (
                <p className="mt-4 text-xs text-slate-500">
                  Your cart is empty. Click <strong>+ Add to Cart</strong> on any dish to start ordering.
                </p>
              ) : (
                <form onSubmit={handleCheckout} className="mt-4 space-y-4">
                  <div className="divide-y divide-slate-100">
                    {cart.map((item) => (
                      <div key={item.food_id} className="flex items-center justify-between py-2.5 text-xs">
                        <div>
                          <p className="font-semibold text-slate-900">{item.food_name}</p>
                          <p className="text-slate-500">
                            PHP {item.price.toFixed(2)} x {item.quantity}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.food_id, -1)}
                            className="h-6 w-6 rounded border border-slate-300 font-bold text-slate-700 hover:bg-slate-100"
                          >
                            -
                          </button>
                          <span className="w-5 text-center font-semibold">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.food_id, 1)}
                            className="h-6 w-6 rounded border border-slate-300 font-bold text-slate-700 hover:bg-slate-100"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="border-t border-slate-200 pt-3 flex items-center justify-between text-sm font-bold text-slate-900">
                    <span>Total</span>
                    <span>PHP {cartTotal.toFixed(2)}</span>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700">Payment Method</label>
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                    >
                      <option value="GCash">GCash</option>
                      <option value="Cash on Delivery">Cash on Delivery</option>
                      <option value="Card">Debit / Credit Card</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700">Delivery Address</label>
                    <input
                      type="text"
                      required
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      placeholder="Enter delivery address"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={checkingOut}
                    className="w-full rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-60"
                  >
                    {checkingOut ? 'Placing Order...' : 'Place Order'}
                  </button>
                </form>
              )}
            </div>
          </div>
        ) : (
          /* Customer My Orders, Payments & Delivery Tracking */
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="text-base font-bold text-slate-900">My Orders & Delivery Status</h2>
            {myOrders.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">You have not placed any orders yet.</p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                      <th className="px-3 py-2.5 font-semibold">Order #</th>
                      <th className="px-3 py-2.5 font-semibold">Date</th>
                      <th className="px-3 py-2.5 font-semibold">Total</th>
                      <th className="px-3 py-2.5 font-semibold">Order Status</th>
                      <th className="px-3 py-2.5 font-semibold">Payment</th>
                      <th className="px-3 py-2.5 font-semibold">Delivery</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {myOrders.map((ord) => {
                      const oid = Number(ord.order_id);
                      const pay = myPayments.find((p) => Number(p.order_id) === oid);
                      const del = myDeliveries.find((d) => Number(d.order_id) === oid);
                      return (
                        <tr key={oid} className="hover:bg-slate-50">
                          <td className="px-3 py-2.5 font-bold text-slate-900">#{oid}</td>
                          <td className="px-3 py-2.5 text-slate-600">
                            {String(ord.order_date ?? '')}
                          </td>
                          <td className="px-3 py-2.5 font-semibold text-slate-900">
                            PHP {Number(ord.total_amount || 0).toFixed(2)}
                          </td>
                          <td className="px-3 py-2.5">
                            <span className="rounded-full bg-orange-100 px-2.5 py-0.5 text-[11px] font-semibold text-orange-800">
                              {String(ord.order_status ?? 'Pending')}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-slate-700">
                            {pay
                              ? `${String(pay.payment_method)} (${String(pay.payment_status)})`
                              : 'Unpaid'}
                          </td>
                          <td className="px-3 py-2.5 text-slate-700">
                            {del
                              ? `${String(del.delivery_status)} — ${String(del.delivery_address)}`
                              : 'Pickup / Pending'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
   3. ROLE-ENFORCED ROUTER SHELL (Strictly separates Admin vs Customer)
   ============================================================================ */
function DashboardRouter() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [ready, setReady] = useState(false);
  const [role, setRole] = useState<UserRole>('customer');
  const [token, setToken] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [customerId, setCustomerId] = useState('');

  useEffect(() => {
    const storedRole = (localStorage.getItem('user_role') || '').toLowerCase();
    const storedToken = localStorage.getItem('auth_token') || '';
    const storedEmail = localStorage.getItem('user_email') || '';
    const storedCustomerId = localStorage.getItem('customer_id') || '';

    if (!storedRole) {
      router.replace('/login');
      return;
    }

    const resolvedRole: UserRole = storedRole === 'admin' ? 'admin' : 'customer';
    const requestedPortal = searchParams.get('portal');

    if (resolvedRole === 'admin' && requestedPortal !== 'admin') {
      router.replace('/dashboard?portal=admin');
    } else if (resolvedRole === 'customer' && requestedPortal !== 'customer') {
      router.replace('/dashboard?portal=customer');
    }

    setRole(resolvedRole);
    setToken(storedToken);
    setUserEmail(storedEmail);
    setCustomerId(storedCustomerId);
    setReady(true);
  }, [router, searchParams]);

  function handleLogout() {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user_email');
    localStorage.removeItem('user_role');
    localStorage.removeItem('customer_id');
    router.push('/login');
  }

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-500">
        Loading portal...
      </div>
    );
  }

  if (role === 'admin') {
    return <AdminPortal token={token} userEmail={userEmail} onLogout={handleLogout} />;
  }

  return (
    <CustomerPortal
      token={token}
      userEmail={userEmail}
      customerId={customerId}
      onLogout={handleLogout}
    />
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-500">
          Loading...
        </div>
      }
    >
      <DashboardRouter />
    </Suspense>
  );
}