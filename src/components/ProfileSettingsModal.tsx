import React, { useRef, useState } from 'react';
import { Camera, Check, KeyRound, Trash2, Upload, User, X } from 'lucide-react';
import type { UserAccount } from '../types';
import { ROLE_LABELS } from '../data/usersSeed';
import { processAvatarFile } from '../utils/avatarImage';
import { UserAvatar } from './UserAvatar';

interface ProfileSettingsModalProps {
  currentUser: UserAccount;
  authToken: string;
  initialTab?: 'profile' | 'password';
  onUserUpdated: (updated: UserAccount) => void;
  onClose: () => void;
}

export const ProfileSettingsModal: React.FC<ProfileSettingsModalProps> = ({
  currentUser,
  authToken,
  initialTab = 'profile',
  onUserUpdated,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'profile' | 'password'>(initialTab);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Avatar state
  const [draftAvatar, setDraftAvatar] = useState<string>(currentUser.avatarUrl || '');
  const [processingImg, setProcessingImg] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  // Password state
  const [curPwd, setCurPwd] = useState('');
  const [nextPwd, setNextPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [savingPwd, setSavingPwd] = useState(false);
  const [pwdMsg, setPwdMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setProfileMsg(null);
    setProcessingImg(true);
    try {
      const processed = await processAvatarFile(file);
      setDraftAvatar(processed);
    } catch (err) {
      setProfileMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal memuat gambar.',
      });
    } finally {
      setProcessingImg(false);
    }
  };

  const handleSaveAvatar = async (avatarToSave: string) => {
    setProfileMsg(null);
    setSavingProfile(true);
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ avatarUrl: avatarToSave }),
      });
      const data = (await res.json()) as { user?: UserAccount; error?: string };
      if (!res.ok || !data.user) {
        setProfileMsg({
          type: 'err',
          text: data.error || 'Gagal menyimpan foto profil.',
        });
        return;
      }
      setDraftAvatar(data.user.avatarUrl || '');
      onUserUpdated(data.user);
      setProfileMsg({
        type: 'ok',
        text: avatarToSave
          ? 'Foto profil berhasil disimpan.'
          : 'Foto profil berhasil dihapus.',
      });
    } catch {
      setProfileMsg({ type: 'err', text: 'Terjadi kesalahan jaringan.' });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdMsg(null);
    if (nextPwd.length < 6) {
      setPwdMsg({ type: 'err', text: 'Password baru minimal 6 karakter.' });
      return;
    }
    if (nextPwd !== confirmPwd) {
      setPwdMsg({ type: 'err', text: 'Konfirmasi password tidak sesuai.' });
      return;
    }

    setSavingPwd(true);
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ currentPassword: curPwd, newPassword: nextPwd }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setPwdMsg({
          type: 'err',
          text: data.error || 'Gagal mengganti password.',
        });
        return;
      }
      setPwdMsg({ type: 'ok', text: 'Password berhasil diperbarui.' });
      setCurPwd('');
      setNextPwd('');
      setConfirmPwd('');
    } catch {
      setPwdMsg({ type: 'err', text: 'Terjadi kesalahan jaringan.' });
    } finally {
      setSavingPwd(false);
    }
  };

  const hasUnsavedAvatar = draftAvatar !== (currentUser.avatarUrl || '');

  return (
    <div className="no-print fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-lg max-w-lg w-full overflow-hidden shadow-lg">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-[#07192f] via-[#0c2d52] to-[#0f5e6e] text-white flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <UserAvatar nama={currentUser.nama} avatarUrl={draftAvatar} size="md" />
            <div className="min-w-0">
              <h3 className="font-display text-base font-semibold text-white truncate">
                Pengaturan Akun & Foto Profil
              </h3>
              <p className="text-xs text-cyan-100/90 truncate">
                {currentUser.nama} · {currentUser.jabatan}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-cyan-100 hover:text-white rounded-md hover:bg-white/10 transition-colors"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sub-tab switch */}
        <div className="px-6 pt-3 border-b border-slate-200 flex items-center gap-2 bg-slate-50">
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border-b-2 transition-colors whitespace-nowrap ${
              activeTab === 'profile'
                ? 'border-teal-700 text-teal-800 bg-white rounded-t'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            Foto & Profil Saya
          </button>

          {currentUser.id !== 'usr-env-admin' && (
            <button
              type="button"
              onClick={() => setActiveTab('password')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border-b-2 transition-colors whitespace-nowrap ${
                activeTab === 'password'
                  ? 'border-teal-700 text-teal-800 bg-white rounded-t'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              Ubah Password
            </button>
          )}
        </div>

        {activeTab === 'profile' ? (
          <div className="p-6 space-y-5">
            {profileMsg && (
              <div
                className={`p-3 rounded-md border text-xs ${
                  profileMsg.type === 'ok'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-red-50 border-red-200 text-red-800'
                }`}
              >
                {profileMsg.text}
              </div>
            )}

            {/* Avatar Upload Card */}
            <div className="flex flex-col sm:flex-row items-center gap-5 p-4 bg-slate-50 border border-slate-200 rounded-lg">
              <div className="relative shrink-0">
                <UserAvatar
                  nama={currentUser.nama}
                  avatarUrl={draftAvatar}
                  size="xl"
                  className="ring-2 ring-white shadow-sm"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={processingImg || savingProfile}
                  className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-teal-700 text-white flex items-center justify-center border-2 border-white hover:bg-teal-800 transition-colors"
                  title="Pilih foto"
                >
                  <Camera className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex-1 text-center sm:text-left space-y-2">
                <div className="text-sm font-semibold text-slate-900">
                  Foto Profil Karyawan
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Format PNG, JPG, atau WEBP. Foto otomatis dipotong kotak (1:1) agar rapi di header dan daftar tim.
                </p>
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={processingImg || savingProfile}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-md hover:bg-slate-100 transition-colors whitespace-nowrap"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    {processingImg ? 'Memproses...' : 'Pilih Foto'}
                  </button>

                  {draftAvatar && (
                    <button
                      type="button"
                      disabled={savingProfile}
                      onClick={() => {
                        setDraftAvatar('');
                        if (currentUser.avatarUrl) {
                          handleSaveAvatar('');
                        }
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-red-700 bg-white border border-red-200 rounded-md hover:bg-red-50 transition-colors whitespace-nowrap"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Hapus Foto
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Detail Akun (Read-only) */}
            <div className="grid grid-cols-2 gap-3 text-xs border-t border-slate-200 pt-4">
              <div>
                <div className="text-slate-500">Nama Lengkap</div>
                <div className="font-semibold text-slate-900 mt-0.5 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-slate-400" />
                  {currentUser.nama}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Username</div>
                <div className="font-mono font-medium text-slate-900 mt-0.5">
                  {currentUser.username}
                </div>
              </div>
              <div>
                <div className="text-slate-500">NIK</div>
                <div className="font-mono text-slate-900 mt-0.5 tabular-nums">
                  {currentUser.nik || '-'}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Jabatan · Kewenangan</div>
                <div className="font-medium text-slate-900 mt-0.5">
                  {currentUser.jabatan} ({ROLE_LABELS[currentUser.role]})
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
              >
                Tutup
              </button>
              {hasUnsavedAvatar && (
                <button
                  type="button"
                  disabled={savingProfile}
                  onClick={() => handleSaveAvatar(draftAvatar)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800 disabled:opacity-50"
                >
                  <Check className="w-3.5 h-3.5" />
                  {savingProfile ? 'Menyimpan...' : 'Simpan Foto Profil'}
                </button>
              )}
            </div>
          </div>
        ) : (
          <form onSubmit={handleChangePassword} className="p-6 space-y-4">
            {pwdMsg && (
              <div
                className={`p-3 rounded-md border text-xs ${
                  pwdMsg.type === 'ok'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-red-50 border-red-200 text-red-800'
                }`}
              >
                {pwdMsg.text}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Password Saat Ini
              </label>
              <input
                type="password"
                value={curPwd}
                onChange={(e) => setCurPwd(e.target.value)}
                className="w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-md text-slate-900"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Password Baru (min. 6 karakter)
              </label>
              <input
                type="password"
                value={nextPwd}
                onChange={(e) => setNextPwd(e.target.value)}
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
                value={confirmPwd}
                onChange={(e) => setConfirmPwd(e.target.value)}
                className="w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-md text-slate-900"
                required
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
              >
                Tutup
              </button>
              <button
                type="submit"
                disabled={savingPwd}
                className="px-4 py-2 text-xs font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800 disabled:opacity-50"
              >
                {savingPwd ? 'Menyimpan...' : 'Simpan Password'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
