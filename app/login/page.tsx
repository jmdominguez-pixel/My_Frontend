'use client';

import { useState, FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'https://my-backend-fzk0.onrender.com';

function createFallbackBearerToken(payload: Record<string, string | number | null>): string {
  const toB64Url = (str: string) =>
    btoa(unescape(encodeURIComponent(str)))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  return `${toB64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))}.${toB64Url(
    JSON.stringify({ ...payload, iat: Math.floor(Date.now() / 1000) }),
  )}.local_bearer_sig`;
}

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const trimmed = username.trim();
      const res = await fetch(`${API_BASE}/users/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(trimmed ? { username: trimmed, email: trimmed } : {}),
          password,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || 'Invalid credentials.');
      }

      const rawRole = (data.user?.role || data.role || 'customer').toString().toLowerCase();
      const role = rawRole === 'admin' ? 'admin' : 'customer';
      const customerId = data.user?.customer_id ?? '';
      const displayUser = data.user?.email || data.user?.username || trimmed;

      const bearerToken =
        data.access_token ||
        data.token ||
        createFallbackBearerToken({
          sub: displayUser || 'user',
          role,
          customer_id: customerId || null,
        });

      localStorage.setItem('auth_token', bearerToken);
      localStorage.setItem('user_email', displayUser);
      localStorage.setItem('user_role', role);
      localStorage.setItem('customer_id', String(customerId));

      if (role === 'admin') {
        router.push('/dashboard?portal=admin');
      } else {
        router.push('/dashboard?portal=customer');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in right now.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <Link href="/" className="text-sm font-semibold text-orange-600">
          &lt;- Back to Home
        </Link>
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">Sign in to KusinaFlow</h1>
        <p className="mt-1 text-sm text-slate-600">
          Both admin and customer logins automatically attach a Bearer token.
        </p>

        {error && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="username" className="block text-sm font-medium text-slate-700">
              Username or Email <span className="text-xs font-normal text-slate-400">(optional)</span>
            </label>
            <input
              id="username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter username or email"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-slate-700">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-60"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          New customer?{' '}
          <Link href="/register" className="font-semibold text-orange-600 hover:text-orange-700">
            Create a customer account
          </Link>
        </p>
      </div>
    </div>
  );
}