import React, { useState } from 'react';
import { Eye, EyeOff, KeyRound, Lock, ShieldCheck, UserCheck } from 'lucide-react';
import type { UserAccount } from '../types';

interface AuthGateViewProps {
  adminClaimed: boolean;
  envPasscodeConfigured?: boolean;
  onAuthenticated: (token: string, user: UserAccount) => void;
}

async function parseJsonSafe<T>(res: Response): Promise<{ data: T | null; rawText: string }> {
  const rawText = await res.text();
  if (!rawText) return { data: null, rawText: '' };
  try {
    return { data: JSON.parse(rawText) as T, rawText };
  } catch {
    return { data: null, rawText };
  }
}

export const AuthGateView: React.FC<AuthGateViewProps> = ({
  adminClaimed,
  envPasscodeConfigured = false,
  onAuthenticated,
}) => {
  // Login state
  const [identifier, setIdentifier] = useState(envPasscodeConfigured ? 'admin' : '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // First-run admin claim state
  const [adminNama, setAdminNama] = useState('Administrator FIS');
  const [adminUsername, setAdminUsername] = useState('admin');
  const [adminNik, setAdminNik] = useState('');
  const [adminJabatan, setAdminJabatan] = useState('Admin Sistem');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminConfirm, setAdminConfirm] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!identifier.trim() || !password) {
      setErrorMsg('Masukkan Username atau NIK serta Password.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: identifier.trim(),
          password,
        }),
      });
      const { data } = await parseJsonSafe<{
        token?: string;
        user?: UserAccount;
        error?: string;
      }>(res);
      if (!data) {
        setErrorMsg(
          `Server sedang memuat ulang (HTTP ${res.status}). Tunggu beberapa detik lalu klik Masuk lagi.`
        );
        return;
      }
      if (!res.ok || !data.token || !data.user) {
        setErrorMsg(data.error || 'Gagal masuk. Periksa kembali akun Anda.');
        return;
      }
      onAuthenticated(data.token, data.user);
    } catch {
      setErrorMsg('Koneksi ke server terputus. Coba klik Masuk kembali.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleBootstrapSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!adminNama.trim() || !adminUsername.trim()) {
      setErrorMsg('Nama dan Username Admin wajib diisi.');
      return;
    }
    if (adminPassword.length < 6) {
      setErrorMsg('Password Admin minimal 6 karakter.');
      return;
    }
    if (adminPassword !== adminConfirm) {
      setErrorMsg('Konfirmasi password tidak cocok.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/bootstrap-admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nama: adminNama.trim(),
          username: adminUsername.trim().toLowerCase(),
          nik: adminNik.trim(),
          jabatan: adminJabatan.trim() || 'Admin Sistem',
          password: adminPassword,
        }),
      });
      const { data } = await parseJsonSafe<{
        token?: string;
        user?: UserAccount;
        error?: string;
      }>(res);
      if (!data) {
        setErrorMsg(
          `Server sedang memuat ulang (HTTP ${res.status}). Tunggu beberapa detik lalu coba lagi.`
        );
        return;
      }
      if (!res.ok || !data.token || !data.user) {
        setErrorMsg(data.error || 'Gagal mengaktifkan akun Admin.');
        return;
      }
      onAuthenticated(data.token, data.user);
    } catch {
      setErrorMsg('Koneksi ke server terputus. Coba klik tombol lagi.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-lg overflow-hidden shadow-sm">
        {/* Brand Header */}
        <div className="px-6 py-5 border-b border-slate-200 flex items-center gap-3.5 bg-gradient-to-r from-[#07192f] via-[#0c2d52] to-[#0f5e6e] text-white">
          <div className="w-12 h-11 rounded-md bg-white p-1.5 flex items-center justify-center shrink-0 shadow-sm">
            <img
              src="/assets/aistudio/FIS-Logo-Graphic-Representation-PNG_5c23ca04.png"
              alt="Logo FIS"
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain"
            />
          </div>
          <div>
            <h1 className="font-display text-lg font-bold text-white leading-tight">
              FIS Enterprise
            </h1>
            <p className="text-xs text-cyan-100/90">
              Sistem Administrasi Finance Support · Retribusi, Surat Tugas & Collection
            </p>
          </div>
        </div>

        {!adminClaimed ? (
          <form onSubmit={handleBootstrapSubmit} className="p-6 space-y-4">
            <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-md flex items-start gap-2.5 text-xs text-blue-900">
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-blue-700" />
              <div>
                <div className="font-semibold">Aktivasi Akun Admin Pertama</div>
                <p className="mt-0.5 text-blue-800 leading-relaxed">
                  Buat password Admin utama terlebih dahulu untuk masuk dan mengatur password akun Manager, SPV, dan Staff Finance Support.
                </p>
              </div>
            </div>

            {errorMsg && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-md text-xs text-red-800">
                {errorMsg}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nama Admin
                </label>
                <input
                  type="text"
                  value={adminNama}
                  onChange={(e) => setAdminNama(e.target.value)}
                  className="w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Username Login
                </label>
                <input
                  type="text"
                  value={adminUsername}
                  onChange={(e) => setAdminUsername(e.target.value)}
                  className="w-full h-9 px-3 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  NIK Admin (Opsional, kosongkan jika sudah ada di daftar Staff)
                </label>
                <input
                  type="text"
                  value={adminNik}
                  onChange={(e) => setAdminNik(e.target.value)}
                  placeholder="Kosongkan jika tidak perlu"
                  className="w-full h-9 px-3 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Jabatan
                </label>
                <input
                  type="text"
                  value={adminJabatan}
                  onChange={(e) => setAdminJabatan(e.target.value)}
                  className="w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Password Admin (min. 6 karakter)
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  placeholder="Masukkan password baru"
                  className="w-full h-9 pl-3 pr-9 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Konfirmasi Password
              </label>
              <input
                type={showPassword ? 'text' : 'password'}
                value={adminConfirm}
                onChange={(e) => setAdminConfirm(e.target.value)}
                placeholder="Ulangi password"
                className="w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                required
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-10 inline-flex items-center justify-center gap-2 px-4 text-sm font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 disabled:opacity-50 transition-colors"
            >
              <KeyRound className="w-4 h-4" />
              {submitting ? 'Mengaktifkan...' : 'Aktifkan Admin & Masuk'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleLoginSubmit} className="p-6 space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Masuk ke Akun Anda</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Gunakan Username atau NIK karyawan yang terdaftar beserta password Anda.
              </p>
            </div>

            {envPasscodeConfigured && (
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-md text-xs text-blue-900 leading-relaxed">
                <span className="font-semibold">Passcode Admin aktif:</span> Login sebagai Admin menggunakan username{' '}
                <span className="font-mono font-semibold">admin</span> dan password{' '}
                <span className="font-mono font-semibold">ADMIN_PASSCODE</span> dari Secrets.
              </div>
            )}

            {errorMsg && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-md text-xs text-red-800">
                {errorMsg}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Username atau NIK
              </label>
              <div className="relative">
                <UserCheck className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Contoh: admin atau 260511036"
                  autoComplete="username"
                  className="w-full h-10 pl-9 pr-3 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  autoComplete="current-password"
                  className="w-full h-10 pl-9 pr-9 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-10 inline-flex items-center justify-center gap-2 px-4 text-sm font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 disabled:opacity-50 transition-colors"
            >
              {submitting ? 'Memeriksa...' : 'Masuk'}
            </button>

            <div className="pt-3 border-t border-slate-200 text-[11px] text-slate-500 space-y-1">
              <div className="font-medium text-slate-700">Hak Akses Jabatan:</div>
              <div>· <span className="font-medium text-slate-800">Manager & SPV</span>: Input data + ACC persetujuan dokumen.</div>
              <div>· <span className="font-medium text-slate-800">Staff</span>: Input data retribusi, surat tugas, pembaharuan draf, dan collection.</div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
