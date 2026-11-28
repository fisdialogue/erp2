import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AtSign,
  Briefcase,
  Camera,
  Check,
  Download,
  FileArchive,
  KeyRound,
  MessageSquare,
  Pencil,
  Plus,
  Save,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  UserCheck,
  UserCog,
  UserX,
  X,
} from 'lucide-react';
import type { AppSettings, UserAccount, UserRole } from '../types';
import { inferRoleFromJabatan, ROLE_LABELS } from '../data/usersSeed';
import { processAvatarFile } from '../utils/avatarImage';
import { UserAvatar } from './UserAvatar';

interface AdminUsersViewProps {
  users: UserAccount[];
  currentUser: UserAccount;
  authToken: string;
  settings?: AppSettings;
  onUpdateSettings?: (next: AppSettings) => void;
  onUsersChanged: (nextUsers: UserAccount[]) => void;
  onCurrentUserUpdated?: (updated: UserAccount) => void;
}

const JABATAN_PRESETS = [
  'Manager Finance Support',
  'Spv Finance Support',
  'Staff Finance Support',
  'Admin Sistem',
];

function suggestUsername(nama: string): string {
  const cleaned = nama
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .join('.');
  return cleaned || '';
}

export const AdminUsersView: React.FC<AdminUsersViewProps> = ({
  users,
  currentUser,
  authToken,
  settings,
  onUpdateSettings,
  onUsersChanged,
  onCurrentUserUpdated,
}) => {
  const isAdminAccount = currentUser.role === 'admin';
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'ALL' | UserRole>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'active' | 'inactive'>('ALL');
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [downloadingZip, setDownloadingZip] = useState(false);

  const [welcomeDraft, setWelcomeDraft] = useState(
    settings?.dashboardWelcomeMessage || ''
  );
  useEffect(() => {
    setWelcomeDraft(settings?.dashboardWelcomeMessage || '');
  }, [settings?.dashboardWelcomeMessage]);

  const handleSaveWelcomeMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings || !onUpdateSettings) return;
    onUpdateSettings({
      ...settings,
      dashboardWelcomeMessage: welcomeDraft.trim(),
    });
    setBanner({
      type: 'ok',
      text: 'Pesan sambutan pada banner Dashboard berhasil diperbarui.',
    });
  };

  const handleDownloadSourceZip = async () => {
    setBanner(null);
    setDownloadingZip(true);
    try {
      const res = await fetch('/api/admin/export-zip', {
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });
      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as { error?: string };
        setBanner({
          type: 'err',
          text: errData.error || 'Gagal mengunduh file ZIP kode aplikasi.',
        });
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'fis-enterprise-source.zip';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setBanner({
        type: 'ok',
        text: 'File ZIP seluruh source code FIS Enterprise berhasil diunduh.',
      });
    } catch {
      setBanner({
        type: 'err',
        text: 'Terjadi kesalahan jaringan saat membuat file ZIP.',
      });
    } finally {
      setDownloadingZip(false);
    }
  };

  // Add / Edit User Modal
  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserAccount | null>(null);
  const [formNama, setFormNama] = useState('');
  const [formNik, setFormNik] = useState('');
  const [formUsername, setFormUsername] = useState('');
  const [formJabatan, setFormJabatan] = useState('Staff Finance Support');
  const [formRole, setFormRole] = useState<UserRole>('staff');
  const [formActive, setFormActive] = useState(true);
  const [formPassword, setFormPassword] = useState('');
  const [formAvatar, setFormAvatar] = useState('');
  const [savingUser, setSavingUser] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const avatarFileInputRef = useRef<HTMLInputElement | null>(null);

  // Password Reset Modal
  const [passwordTarget, setPasswordTarget] = useState<UserAccount | null>(null);
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  // Quick Admin Menu selection
  const [quickTargetId, setQuickTargetId] = useState<string>(() => users[0]?.id || '');
  useEffect(() => {
    if (!users.some((u) => u.id === quickTargetId)) {
      setQuickTargetId(users[0]?.id || '');
    }
  }, [users, quickTargetId]);

  const quickTargetUser = useMemo(
    () => users.find((u) => u.id === quickTargetId) || users[0] || null,
    [users, quickTargetId]
  );

  // Dedicated Modal: Ubah Nama & Username (Admin-only)
  const [identityTarget, setIdentityTarget] = useState<UserAccount | null>(null);
  const [identityNama, setIdentityNama] = useState('');
  const [identityUsername, setIdentityUsername] = useState('');
  const [savingIdentity, setSavingIdentity] = useState(false);
  const [identityError, setIdentityError] = useState<string | null>(null);

  // Dedicated Modal: Ubah Jabatan & NIK (Admin-only)
  const [positionTarget, setPositionTarget] = useState<UserAccount | null>(null);
  const [positionNik, setPositionNik] = useState('');
  const [positionJabatan, setPositionJabatan] = useState('');
  const [positionRole, setPositionRole] = useState<UserRole>('staff');
  const [savingPosition, setSavingPosition] = useState(false);
  const [positionError, setPositionError] = useState<string | null>(null);

  const stats = useMemo(() => {
    const total = users.length;
    const accLevel = users.filter(
      (u) => u.active && (u.role === 'manager' || u.role === 'spv')
    ).length;
    const staffCount = users.filter((u) => u.active && u.role === 'staff').length;
    const withoutPass = users.filter((u) => !u.hasPassword).length;
    return { total, accLevel, staffCount, withoutPass };
  }, [users]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
      if (statusFilter === 'active' && !u.active) return false;
      if (statusFilter === 'inactive' && u.active) return false;
      if (!q) return true;
      return (
        u.nama.toLowerCase().includes(q) ||
        u.nik.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q) ||
        u.jabatan.toLowerCase().includes(q)
      );
    });
  }, [users, search, roleFilter, statusFilter]);

  const openAddModal = () => {
    setEditingUser(null);
    setFormNama('');
    setFormNik('');
    setFormUsername('');
    setFormJabatan('Staff Finance Support');
    setFormRole('staff');
    setFormActive(true);
    setFormPassword('');
    setFormAvatar('');
    setModalError(null);
    setShowUserModal(true);
  };

  const openEditModal = (u: UserAccount) => {
    setEditingUser(u);
    setFormNama(u.nama);
    setFormNik(u.nik);
    setFormUsername(u.username);
    setFormJabatan(u.jabatan);
    setFormRole(u.role);
    setFormActive(u.active);
    setFormPassword('');
    setFormAvatar(u.avatarUrl || '');
    setModalError(null);
    setShowUserModal(true);
  };

  const handleModalAvatarPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setModalError(null);
    try {
      const processed = await processAvatarFile(file);
      setFormAvatar(processed);
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Gagal memproses gambar.');
    }
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    if (!formNama.trim() || !formUsername.trim() || !formJabatan.trim()) {
      setModalError('Nama, Username, dan Jabatan wajib diisi.');
      return;
    }
    if (!editingUser && formPassword && formPassword.length < 6) {
      setModalError('Password awal minimal 6 karakter (atau kosongkan dulu).');
      return;
    }

    setSavingUser(true);
    try {
      const url = editingUser ? `/api/users/${editingUser.id}` : '/api/users';
      const method = editingUser ? 'PUT' : 'POST';
      const payload: Record<string, unknown> = {
        nama: formNama.trim(),
        nik: formNik.trim(),
        username: formUsername.trim().toLowerCase(),
        jabatan: formJabatan.trim(),
        role: formRole,
        active: formActive,
      };
      if (!editingUser && formPassword) {
        payload.password = formPassword;
      }

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { user?: UserAccount; error?: string };
      if (!res.ok || !data.user) {
        setModalError(data.error || 'Gagal menyimpan data pengguna.');
        return;
      }

      let savedUser = data.user;
      if (formAvatar !== (editingUser?.avatarUrl || '')) {
        const avRes = await fetch(`/api/users/${savedUser.id}/avatar`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ avatarUrl: formAvatar }),
        });
        const avData = (await avRes.json()) as { user?: UserAccount; error?: string };
        if (avRes.ok && avData.user) {
          savedUser = avData.user;
        }
      }

      const nextUsers = editingUser
        ? users.map((u) => (u.id === savedUser.id ? savedUser : u))
        : [...users, savedUser];
      onUsersChanged(nextUsers);
      if (savedUser.id === currentUser.id) {
        onCurrentUserUpdated?.(savedUser);
      }
      setShowUserModal(false);
      setBanner({
        type: 'ok',
        text: editingUser
          ? `Data akun ${savedUser.nama} berhasil diperbarui.`
          : `Akun baru ${savedUser.nama} (${savedUser.jabatan}) berhasil ditambahkan.`,
      });
    } catch {
      setModalError('Terjadi kesalahan jaringan.');
    } finally {
      setSavingUser(false);
    }
  };

  const openIdentityModal = (u: UserAccount) => {
    if (!isAdminAccount) return;
    setIdentityTarget(u);
    setIdentityNama(u.nama);
    setIdentityUsername(u.username);
    setIdentityError(null);
  };

  const handleSaveIdentity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identityTarget || !isAdminAccount) return;
    setIdentityError(null);

    const nama = identityNama.trim();
    const username = identityUsername.trim().toLowerCase();
    if (!nama || !username) {
      setIdentityError('Nama lengkap dan Username wajib diisi.');
      return;
    }
    if (username.length < 3) {
      setIdentityError('Username minimal 3 karakter.');
      return;
    }

    setSavingIdentity(true);
    try {
      const res = await fetch(`/api/users/${identityTarget.id}/identity`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ nama, username }),
      });
      const data = (await res.json()) as { user?: UserAccount; error?: string };
      if (!res.ok || !data.user) {
        setIdentityError(data.error || 'Gagal memperbarui nama dan username.');
        return;
      }

      const savedUser = data.user;
      onUsersChanged(users.map((u) => (u.id === savedUser.id ? savedUser : u)));
      if (savedUser.id === currentUser.id) {
        onCurrentUserUpdated?.(savedUser);
      }
      setIdentityTarget(null);
      setBanner({
        type: 'ok',
        text: `Nama & Username berhasil diubah menjadi ${savedUser.nama} (@${savedUser.username}). User dapat langsung login memakai username baru ini.`,
      });
    } catch {
      setIdentityError('Terjadi kesalahan jaringan.');
    } finally {
      setSavingIdentity(false);
    }
  };

  const openPositionModal = (u: UserAccount) => {
    if (!isAdminAccount) return;
    setPositionTarget(u);
    setPositionNik(u.nik);
    setPositionJabatan(u.jabatan);
    setPositionRole(u.role);
    setPositionError(null);
  };

  const handleSavePosition = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!positionTarget || !isAdminAccount) return;
    setPositionError(null);

    const jabatan = positionJabatan.trim();
    const nik = positionNik.trim();
    if (!jabatan) {
      setPositionError('Jabatan wajib diisi.');
      return;
    }

    setSavingPosition(true);
    try {
      const res = await fetch(`/api/users/${positionTarget.id}/position`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ nik, jabatan, role: positionRole }),
      });
      const data = (await res.json()) as { user?: UserAccount; error?: string };
      if (!res.ok || !data.user) {
        setPositionError(data.error || 'Gagal memperbarui jabatan dan NIK.');
        return;
      }

      const savedUser = data.user;
      onUsersChanged(users.map((u) => (u.id === savedUser.id ? savedUser : u)));
      if (savedUser.id === currentUser.id) {
        onCurrentUserUpdated?.(savedUser);
      }
      setPositionTarget(null);
      setBanner({
        type: 'ok',
        text: `Jabatan & NIK untuk ${savedUser.nama} berhasil diperbarui (${savedUser.jabatan} · NIK: ${savedUser.nik || '-'}).`,
      });
    } catch {
      setPositionError('Terjadi kesalahan jaringan.');
    } finally {
      setSavingPosition(false);
    }
  };

  const handleSetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordTarget) return;
    setPasswordError(null);
    if (newPasswordInput.length < 6) {
      setPasswordError('Password minimal 6 karakter.');
      return;
    }
    if (newPasswordInput !== confirmPasswordInput) {
      setPasswordError('Konfirmasi password tidak sesuai.');
      return;
    }

    setSavingPassword(true);
    try {
      const res = await fetch(`/api/users/${passwordTarget.id}/password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ password: newPasswordInput }),
      });
      const data = (await res.json()) as { user?: UserAccount; error?: string };
      if (!res.ok || !data.user) {
        setPasswordError(data.error || 'Gagal menyimpan password.');
        return;
      }
      onUsersChanged(users.map((u) => (u.id === data.user!.id ? data.user! : u)));
      setPasswordTarget(null);
      setNewPasswordInput('');
      setConfirmPasswordInput('');
      setBanner({
        type: 'ok',
        text: `Password untuk ${data.user.nama} berhasil diatur. User sudah bisa login menggunakan Username (${data.user.username})${data.user.nik ? ` atau NIK (${data.user.nik})` : ''}.`,
      });
    } catch {
      setPasswordError('Terjadi kesalahan jaringan.');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleToggleActive = async (u: UserAccount) => {
    setBanner(null);
    try {
      const res = await fetch(`/api/users/${u.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          nama: u.nama,
          nik: u.nik,
          username: u.username,
          jabatan: u.jabatan,
          role: u.role,
          active: !u.active,
        }),
      });
      const data = (await res.json()) as { user?: UserAccount; error?: string };
      if (!res.ok || !data.user) {
        setBanner({ type: 'err', text: data.error || 'Gagal mengubah status akun.' });
        return;
      }
      onUsersChanged(users.map((item) => (item.id === data.user!.id ? data.user! : item)));
    } catch {
      setBanner({ type: 'err', text: 'Terjadi kesalahan jaringan.' });
    }
  };

  const handleDeleteUser = async (u: UserAccount) => {
    setBanner(null);
    try {
      const res = await fetch(`/api/users/${u.id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setBanner({ type: 'err', text: data.error || 'Gagal menghapus akun.' });
        return;
      }
      onUsersChanged(users.filter((item) => item.id !== u.id));
      setBanner({ type: 'ok', text: `Akun ${u.nama} telah dihapus.` });
    } catch {
      setBanner({ type: 'err', text: 'Terjadi kesalahan jaringan.' });
    }
  };

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">Total Akun Terdaftar</div>
          <div className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {stats.total}
          </div>
          <div className="mt-1 text-xs text-slate-500">Personel Finance Support & Admin</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">Pejabat ACC (Manager & SPV)</div>
          <div className="mt-2 font-mono text-2xl font-bold text-blue-700 tabular-nums">
            {stats.accLevel}
          </div>
          <div className="mt-1 text-xs text-slate-500">Berwenang melakukan ACC dokumen</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">Staff Input</div>
          <div className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {stats.staffCount}
          </div>
          <div className="mt-1 text-xs text-slate-500">Input nota & draf pembaharuan data</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">Belum Atur Password</div>
          <div className="mt-2 font-mono text-2xl font-bold text-amber-700 tabular-nums">
            {stats.withoutPass}
          </div>
          <div className="mt-1 text-xs text-slate-500">Klik Atur Password agar dapat login</div>
        </div>
      </section>

      {banner && (
        <div
          className={`flex items-center justify-between gap-3 px-4 py-3 border rounded-md text-xs ${
            banner.type === 'ok'
              ? 'bg-green-50 border-green-200 text-green-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          <span>{banner.text}</span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="p-0.5 opacity-70 hover:opacity-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Matriks Kewenangan Singkat */}
      <section className="bg-white border border-slate-200 rounded-lg p-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        <div className="p-3 bg-slate-50 border border-slate-200 rounded">
          <div className="font-semibold text-slate-900">1. Manager & SPV (Hak ACC)</div>
          <p className="text-slate-600 mt-1 leading-relaxed">
            Dapat melakukan input sekaligus menyetujui (ACC) Konversi Pembaharuan Data dan ACC Nota Retribusi.
          </p>
        </div>
        <div className="p-3 bg-slate-50 border border-slate-200 rounded">
          <div className="font-semibold text-slate-900">2. Staff Finance Support (Input)</div>
          <p className="text-slate-600 mt-1 leading-relaxed">
            Fokus menginput Nota Retribusi, draf Pembaharuan Data, dan Generator Collection tanpa akses tombol ACC.
          </p>
        </div>
        <div className="p-3 bg-slate-50 border border-slate-200 rounded">
          <div className="font-semibold text-slate-900">3. Admin Sistem</div>
          <p className="text-slate-600 mt-1 leading-relaxed">
            Mengelola daftar karyawan, NIK, jabatan, tingkat kewenangan, serta mengatur atau mereset password akun.
          </p>
        </div>
      </section>

      {/* Pengaturan Pesan Sambutan Banner Dashboard & Export Source ZIP */}
      {settings && onUpdateSettings && (
        <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-5">
          <form onSubmit={handleSaveWelcomeMessage} className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-teal-700" />
                  Pengaturan Tulisan Sambutan Dashboard
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pesan ini akan tampil di bawah tulisan &ldquo;Selamat datang&rdquo; pada halaman Dashboard untuk seluruh user.
                </p>
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800 whitespace-nowrap"
              >
                <Save className="w-3.5 h-3.5" />
                Simpan Pesan Sambutan
              </button>
            </div>
            <textarea
              rows={2}
              value={welcomeDraft}
              onChange={(e) => setWelcomeDraft(e.target.value)}
              placeholder="Contoh: Selamat datang di FIS Enterprise. Gunakan menu di atas untuk bekerja atau pantau rangkuman data yang sudah terinput."
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </form>

          <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <FileArchive className="w-4 h-4 text-blue-700" />
                Backup &amp; Unduh Source Code (.zip)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Unduh seluruh file source code frontend, server, aset logo, dan konfigurasi aplikasi dalam format .zip.
              </p>
            </div>
            <button
              type="button"
              disabled={downloadingZip}
              onClick={handleDownloadSourceZip}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-2 text-xs font-medium text-white bg-[#061829] rounded-md hover:bg-[#0d2d4d] disabled:opacity-50 whitespace-nowrap w-full sm:w-auto"
            >
              <Download className="w-3.5 h-3.5" />
              {downloadingZip ? 'Menyiapkan ZIP...' : 'Download Semua Code (.zip)'}
            </button>
          </div>
        </section>
      )}

      {/* Menu Khusus Administrator: Ubah Nama/Username & Ubah Jabatan/NIK */}
      {isAdminAccount && users.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <UserCog className="w-4 h-4 text-blue-700" />
                Menu Ubah Nama, Username, Jabatan &amp; NIK (Khusus Administrator)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Gunakan menu ini untuk membantu user mengubah nama/username login jika mengalami kendala masuk, atau memperbarui jabatan &amp; NIK.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <select
              value={quickTargetUser?.id || ''}
              onChange={(e) => setQuickTargetId(e.target.value)}
              aria-label="Pilih akun user"
              className="h-10 sm:h-9 px-3 text-xs font-medium bg-slate-50 border border-slate-300 rounded-md text-slate-900 w-full lg:w-auto lg:min-w-80 max-w-full"
            >
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.nama} (@{u.username}) — {u.jabatan}
                </option>
              ))}
            </select>

            {quickTargetUser && (
              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => openIdentityModal(quickTargetUser)}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 sm:py-2 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 whitespace-nowrap flex-1 sm:flex-initial"
                >
                  <AtSign className="w-3.5 h-3.5" />
                  Ubah Nama &amp; Username
                </button>
                <button
                  type="button"
                  onClick={() => openPositionModal(quickTargetUser)}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 sm:py-2 text-xs font-medium text-slate-800 bg-amber-50 border border-amber-300 rounded-md hover:bg-amber-100 whitespace-nowrap flex-1 sm:flex-initial"
                >
                  <Briefcase className="w-3.5 h-3.5 text-amber-700" />
                  Ubah Jabatan &amp; NIK
                </button>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Tabel Daftar Akun & Jabatan */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 sm:gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Daftar Akun Pengguna & Jabatan
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Setiap personel dapat login menggunakan Username atau NIK beserta password masing-masing.
            </p>
          </div>

          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-2 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 whitespace-nowrap w-full sm:w-auto"
          >
            <Plus className="w-4 h-4" />
            Tambah Akun Karyawan
          </button>
        </div>

        <div className="px-4 sm:px-6 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
            <div className="relative w-full sm:w-auto">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama, NIK, jabatan..."
                className="h-9 pl-9 pr-3 text-xs bg-white border border-slate-300 rounded-md text-slate-900 w-full sm:w-56 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as 'ALL' | UserRole)}
              className="h-9 px-2.5 text-xs bg-white border border-slate-300 rounded-md text-slate-800 w-full sm:w-auto"
            >
              <option value="ALL">Semua Kewenangan</option>
              <option value="manager">Manager (ACC)</option>
              <option value="spv">SPV (ACC)</option>
              <option value="staff">Staff (Input)</option>
              <option value="admin">Admin Sistem</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'ALL' | 'active' | 'inactive')
              }
              className="h-9 px-2.5 text-xs bg-white border border-slate-300 rounded-md text-slate-800 w-full sm:w-auto"
            >
              <option value="ALL">Semua Status</option>
              <option value="active">Aktif</option>
              <option value="inactive">Nonaktif</option>
            </select>
          </div>

          <div className="text-xs text-slate-500 font-mono tabular-nums">
            Menampilkan {filteredUsers.length} dari {users.length} akun
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600">
                <th className="py-2.5 px-4 text-center w-12">No</th>
                <th className="py-2.5 px-4">Nama Lengkap</th>
                <th className="py-2.5 px-4">NIK</th>
                <th className="py-2.5 px-4">Jabatan</th>
                <th className="py-2.5 px-4">Kewenangan</th>
                <th className="py-2.5 px-4">Username</th>
                <th className="py-2.5 px-4">Password</th>
                <th className="py-2.5 px-4 text-center">Status</th>
                <th className="py-2.5 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-500 text-sm">
                    Tidak ada akun yang sesuai filter.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u, idx) => {
                  const isSelf = u.id === currentUser.id;
                  return (
                    <tr key={u.id} className="hover:bg-slate-50">
                      <td className="py-2.5 px-4 text-center font-mono text-slate-500 tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-4 font-semibold text-slate-900 whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <UserAvatar nama={u.nama} avatarUrl={u.avatarUrl} size="sm" />
                          <div>
                            <span>{u.nama}</span>
                            {isSelf && (
                              <span className="ml-2 text-[10px] font-medium text-teal-700">
                                (Anda)
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-4 font-mono text-slate-700 tabular-nums whitespace-nowrap">
                        {u.nik || <span className="text-amber-600 italic">Belum diisi</span>}
                      </td>
                      <td className="py-2.5 px-4 text-slate-800 whitespace-nowrap">
                        {u.jabatan}
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] font-medium ${
                            u.role === 'manager' || u.role === 'spv'
                              ? 'bg-blue-50 border-blue-200 text-blue-800'
                              : u.role === 'admin'
                                ? 'bg-slate-800 border-slate-800 text-white'
                                : 'bg-slate-100 border-slate-200 text-slate-700'
                          }`}
                        >
                          {(u.role === 'manager' || u.role === 'spv') && (
                            <ShieldCheck className="w-3 h-3" />
                          )}
                          {ROLE_LABELS[u.role]}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 font-mono text-slate-600 whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <span>{u.username}</span>
                          {isAdminAccount && (
                            <button
                              type="button"
                              onClick={() => openIdentityModal(u)}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 font-sans text-[11px] font-medium"
                              title="Ubah Nama & Username Login"
                            >
                              <AtSign className="w-3 h-3" />
                              Ubah Username
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setPasswordTarget(u);
                            setNewPasswordInput('');
                            setConfirmPasswordInput('');
                            setPasswordError(null);
                          }}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded border text-[11px] font-medium transition-colors ${
                            u.hasPassword
                              ? 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                              : 'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100'
                          }`}
                        >
                          <KeyRound className="w-3 h-3" />
                          {u.hasPassword ? 'Reset Password' : 'Atur Password'}
                        </button>
                      </td>
                      <td className="py-2.5 px-4 text-center whitespace-nowrap">
                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={() => handleToggleActive(u)}
                          title={isSelf ? 'Akun sedang login' : 'Klik untuk ubah status'}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium border disabled:opacity-60 ${
                            u.active
                              ? 'bg-green-50 border-green-200 text-green-800'
                              : 'bg-red-50 border-red-200 text-red-700'
                          }`}
                        >
                          {u.active ? (
                            <>
                              <UserCheck className="w-3 h-3" />
                              Aktif
                            </>
                          ) : (
                            <>
                              <UserX className="w-3 h-3" />
                              Nonaktif
                            </>
                          )}
                        </button>
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {isAdminAccount && (
                            <button
                              type="button"
                              onClick={() => openPositionModal(u)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 text-[11px] font-medium"
                              title="Ubah Jabatan & NIK"
                            >
                              <Briefcase className="w-3 h-3" />
                              Ubah Jabatan &amp; NIK
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openEditModal(u)}
                            className="p-1.5 text-slate-600 hover:text-blue-700 hover:bg-blue-50 rounded"
                            title="Edit lengkap akun"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          {!isSelf && (
                            <button
                              type="button"
                              onClick={() => handleDeleteUser(u)}
                              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded"
                              title="Hapus akun"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Modal Tambah / Edit Akun */}
      {showUserModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveUser}
            className="bg-white border border-slate-200 rounded-lg max-w-lg w-full p-4 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-base font-semibold text-slate-900">
                {editingUser ? `Edit Akun — ${editingUser.nama}` : 'Tambah Akun Karyawan'}
              </h3>
              <button
                type="button"
                onClick={() => setShowUserModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {modalError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded text-xs text-red-800">
                {modalError}
              </div>
            )}

            <div className="flex items-center gap-4 p-3 bg-slate-50 border border-slate-200 rounded-md">
              <UserAvatar
                nama={formNama || 'User'}
                avatarUrl={formAvatar}
                size="lg"
              />
              <div className="flex-1 space-y-1.5">
                <div className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5 text-teal-700" />
                  Foto Profil Karyawan (Opsional)
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={avatarFileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handleModalAvatarPick}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => avatarFileInputRef.current?.click()}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-100"
                  >
                    <Upload className="w-3 h-3" />
                    Pilih Foto
                  </button>
                  {formAvatar && (
                    <button
                      type="button"
                      onClick={() => setFormAvatar('')}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-red-700 bg-white border border-red-200 rounded hover:bg-red-50"
                    >
                      <Trash2 className="w-3 h-3" />
                      Hapus
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  value={formNama}
                  onChange={(e) => {
                    const v = e.target.value;
                    setFormNama(v);
                    if (!editingUser && !formUsername) {
                      setFormUsername(suggestUsername(v));
                    }
                  }}
                  placeholder="Contoh: Susy Ferawaty"
                  className="w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-md text-slate-900"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  NIK (Nomor Induk Karyawan)
                </label>
                <input
                  type="text"
                  value={formNik}
                  onChange={(e) => setFormNik(e.target.value)}
                  placeholder="Contoh: 260511036"
                  className="w-full h-9 px-3 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Username Login
                </label>
                <input
                  type="text"
                  value={formUsername}
                  onChange={(e) => setFormUsername(e.target.value)}
                  placeholder="Contoh: susy.ferawaty"
                  className="w-full h-9 px-3 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Tingkat Kewenangan
                </label>
                <select
                  value={formRole}
                  onChange={(e) => setFormRole(e.target.value as UserRole)}
                  className="w-full h-9 px-2.5 text-sm bg-white border border-slate-300 rounded-md text-slate-900"
                >
                  <option value="staff">Staff (Input Data Saja)</option>
                  <option value="spv">SPV (Input + Hak ACC)</option>
                  <option value="manager">Manager (Input + Hak ACC)</option>
                  <option value="admin">Admin Sistem (Kelola Akun + Full)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Jabatan
              </label>
              <input
                type="text"
                value={formJabatan}
                onChange={(e) => setFormJabatan(e.target.value)}
                list="jabatan-preset-list"
                placeholder="Contoh: Staff Finance Support"
                className="w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-md text-slate-900"
                required
              />
              <datalist id="jabatan-preset-list">
                {JABATAN_PRESETS.map((j) => (
                  <option key={j} value={j} />
                ))}
              </datalist>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {JABATAN_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setFormJabatan(preset);
                      setFormRole(inferRoleFromJabatan(preset));
                    }}
                    className="px-2 py-0.5 text-[11px] bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded text-slate-700"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            {!editingUser && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Password Awal (Opsional, min. 6 karakter)
                </label>
                <input
                  type="password"
                  value={formPassword}
                  onChange={(e) => setFormPassword(e.target.value)}
                  placeholder="Kosongkan jika ingin diatur nanti"
                  className="w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-md text-slate-900"
                />
              </div>
            )}

            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={formActive}
                onChange={(e) => setFormActive(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-blue-700"
              />
              <span>Akun Aktif (diizinkan masuk ke aplikasi)</span>
            </label>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setShowUserModal(false)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingUser}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 disabled:opacity-50"
              >
                <Check className="w-3.5 h-3.5" />
                {savingUser ? 'Menyimpan...' : 'Simpan Akun'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Atur / Reset Password */}
      {passwordTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSetPasswordSubmit}
            className="bg-white border border-slate-200 rounded-lg max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  {passwordTarget.hasPassword ? 'Reset Password' : 'Atur Password Awal'}
                </h3>
                <p className="text-xs text-slate-500">
                  {passwordTarget.nama} · {passwordTarget.jabatan}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPasswordTarget(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {passwordError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded text-xs text-red-800">
                {passwordError}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Password Baru (min. 6 karakter)
              </label>
              <input
                type="password"
                value={newPasswordInput}
                onChange={(e) => setNewPasswordInput(e.target.value)}
                placeholder="Masukkan password baru"
                className="w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-md text-slate-900"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Konfirmasi Password Baru
              </label>
              <input
                type="password"
                value={confirmPasswordInput}
                onChange={(e) => setConfirmPasswordInput(e.target.value)}
                placeholder="Ulangi password baru"
                className="w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-md text-slate-900"
                required
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setPasswordTarget(null)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingPassword}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 disabled:opacity-50"
              >
                <KeyRound className="w-3.5 h-3.5" />
                {savingPassword ? 'Menyimpan...' : 'Simpan Password'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Ubah Nama & Username (Khusus Administrator) */}
      {isAdminAccount && identityTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveIdentity}
            className="bg-white border border-slate-200 rounded-lg max-w-md w-full p-4 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                  <AtSign className="w-4 h-4 text-blue-700" />
                  Ubah Nama &amp; Username
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Khusus Administrator · Perbarui nama atau username login user
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIdentityTarget(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-3 p-3 bg-slate-50 border border-slate-200 rounded-md">
              <UserAvatar
                nama={identityTarget.nama}
                avatarUrl={identityTarget.avatarUrl}
                size="sm"
              />
              <div className="min-w-0 text-xs">
                <div className="font-semibold text-slate-900 truncate">
                  {identityTarget.jabatan}
                </div>
                <div className="font-mono text-slate-500">
                  NIK: {identityTarget.nik || '-'}
                </div>
              </div>
            </div>

            {identityError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded text-xs text-red-800">
                {identityError}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nama Lengkap
              </label>
              <input
                type="text"
                value={identityNama}
                onChange={(e) => setIdentityNama(e.target.value)}
                placeholder="Masukkan nama lengkap user"
                className="w-full h-10 sm:h-9 px-3 text-sm bg-white border border-slate-300 rounded-md text-slate-900"
                required
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-medium text-slate-700">
                  Username Login (Min. 3 karakter)
                </label>
                <button
                  type="button"
                  onClick={() => setIdentityUsername(suggestUsername(identityNama))}
                  className="text-[11px] font-medium text-blue-700 hover:underline"
                >
                  Buat dari Nama
                </button>
              </div>
              <input
                type="text"
                value={identityUsername}
                onChange={(e) => setIdentityUsername(e.target.value.toLowerCase())}
                placeholder="Contoh: rian.sofyan"
                className="w-full h-10 sm:h-9 px-3 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900"
                required
              />
              <p className="mt-1 text-[11px] text-slate-500">
                Hanya huruf kecil, angka, titik (.), underscore (_), atau tanda hubung (-).
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setIdentityTarget(null)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingIdentity}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 disabled:opacity-50"
              >
                <Check className="w-3.5 h-3.5" />
                {savingIdentity ? 'Menyimpan...' : 'Simpan Nama & Username'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Ubah Jabatan & NIK (Khusus Administrator) */}
      {isAdminAccount && positionTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSavePosition}
            className="bg-white border border-slate-200 rounded-lg max-w-md w-full p-4 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-amber-600" />
                  Ubah Jabatan &amp; NIK
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {positionTarget.nama} · @{positionTarget.username}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPositionTarget(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {positionError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded text-xs text-red-800">
                {positionError}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                NIK (Nomor Induk Karyawan)
              </label>
              <input
                type="text"
                value={positionNik}
                onChange={(e) => setPositionNik(e.target.value)}
                placeholder="Contoh: 260511036"
                className="w-full h-10 sm:h-9 px-3 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Jabatan
              </label>
              <input
                type="text"
                value={positionJabatan}
                onChange={(e) => setPositionJabatan(e.target.value)}
                list="jabatan-preset-position-list"
                placeholder="Contoh: Spv Finance Support"
                className="w-full h-10 sm:h-9 px-3 text-sm bg-white border border-slate-300 rounded-md text-slate-900"
                required
              />
              <datalist id="jabatan-preset-position-list">
                {JABATAN_PRESETS.map((j) => (
                  <option key={j} value={j} />
                ))}
              </datalist>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {JABATAN_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setPositionJabatan(preset);
                      if (positionTarget.id !== currentUser.id) {
                        setPositionRole(inferRoleFromJabatan(preset));
                      }
                    }}
                    className="px-2 py-1 text-[11px] bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded text-slate-700"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Tingkat Kewenangan
              </label>
              <select
                value={positionRole}
                disabled={positionTarget.id === currentUser.id}
                onChange={(e) => setPositionRole(e.target.value as UserRole)}
                className="w-full h-10 sm:h-9 px-2.5 text-sm bg-white border border-slate-300 rounded-md text-slate-900 disabled:bg-slate-100 disabled:text-slate-500"
              >
                <option value="staff">Staff (Input Data Saja)</option>
                <option value="spv">SPV (Input + Hak ACC)</option>
                <option value="manager">Manager (Input + Hak ACC)</option>
                <option value="admin">Admin Sistem (Kelola Akun + Full)</option>
              </select>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setPositionTarget(null)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingPosition}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 disabled:opacity-50"
              >
                <Check className="w-3.5 h-3.5" />
                {savingPosition ? 'Menyimpan...' : 'Simpan Jabatan & NIK'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
