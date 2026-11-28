import React, { useMemo } from 'react';
import {
  ArrowRight,
  Building2,
  CheckSquare,
  Clock,
  FileText,
  Receipt,
  ShieldCheck,
} from 'lucide-react';
import type { ActiveTab, AppDatabase, MainModule, UserAccount } from '../types';
import { canApproveAcc, ROLE_LABELS } from '../data/usersSeed';
import { formatRupiah, formatTanggalIndo } from '../utils/formatters';
import { UserAvatar } from './UserAvatar';

interface DashboardViewProps {
  db: AppDatabase;
  currentUser?: UserAccount;
  onNavigateModule: (module: MainModule, retribusiTab?: ActiveTab) => void;
  onOpenMemo: (noInputan: number) => void;
  onOpenKwitansi: (noInputan: number) => void;
  onOpenProfileSettings?: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  db,
  currentUser,
  onNavigateModule,
  onOpenMemo,
  onOpenKwitansi,
  onOpenProfileSettings,
}) => {
  const stats = useMemo(() => {
    const totalInputans = db.inputans.length;
    const totalNominal = db.inputans.reduce((acc, r) => acc + r.total, 0);
    const pendingInputans = db.inputans.filter((r) => r.accStatus === 'pending').length;
    const pendingSemesters = db.semesters.filter((s) => !s.accApproved).length;
    const totalMasters = db.masters.length;
    const totalKota = new Set(db.masters.map((m) => m.kota)).size;

    const suratTugasRecords = db.suratTugas?.records ?? [];
    const suratTugasCount = suratTugasRecords.length;
    const latestSurat = suratTugasRecords[suratTugasRecords.length - 1];

    const collectionCompanies = db.collection?.companies ?? [];
    const collectionEntryCount = collectionCompanies.reduce((sum, c) => {
      const mainCount = Object.values(c.entriesByMonth || {}).reduce(
        (s, rows) => s + rows.length,
        0
      );
      const dsCount = Object.values(c.dsEntriesByMonth || {}).reduce(
        (s, rows) => s + rows.length,
        0
      );
      const distCount = Object.values(c.distEntriesByMonth || {}).reduce(
        (s, rows) => s + rows.length,
        0
      );
      return sum + mainCount + dsCount + distCount;
    }, 0);

    const asuransiKendaraanCount = Array.isArray(db.asuransiKendaraan)
      ? db.asuransiKendaraan.length
      : 0;
    const asuransiStokCount = Array.isArray(db.asuransiStok)
      ? db.asuransiStok.length
      : 0;
    const pengajuanSupplierCount = Array.isArray(db.pengajuanSupplier)
      ? db.pengajuanSupplier.length
      : 0;

    return {
      totalInputans,
      totalNominal,
      pendingInputans,
      pendingSemesters,
      totalMasters,
      totalKota,
      suratTugasCount,
      latestSuratNo: latestSurat?.noSurat || '-',
      collectionCompaniesCount: collectionCompanies.length,
      collectionEntryCount,
      asuransiKendaraanCount,
      asuransiStokCount,
      pengajuanSupplierCount,
    };
  }, [db]);

  const recentInputans = useMemo(
    () => [...db.inputans].sort((a, b) => b.no - a.no).slice(0, 5),
    [db.inputans]
  );

  // Rangkuman otomatis hanya menampilkan modul yang sudah memiliki data terinput.
  // Project lain (Asuransi Kendaraan, Asuransi Stok, Pengajuan Supplier) otomatis masuk ketika ada datanya.
  const inputtedSummaries = useMemo(() => {
    const items: Array<{
      id: string;
      title: string;
      subtitle: string;
      countValue: number;
      detailText: string;
      module: MainModule;
      tab?: ActiveTab;
    }> = [];

    if (stats.totalInputans > 0) {
      items.push({
        id: 'summary-retribusi',
        title: 'Retribusi Terinput',
        subtitle: `${stats.totalKota} Kota · ${stats.totalMasters} Utilitas`,
        countValue: stats.totalInputans,
        detailText: `${stats.totalInputans} Nota · Rp ${formatRupiah(stats.totalNominal)}`,
        module: 'retribusi',
        tab: 'pembagian',
      });
    }

    if (stats.suratTugasCount > 0) {
      items.push({
        id: 'summary-surat-tugas',
        title: 'Surat Tugas Terinput',
        subtitle: `Terakhir: ${stats.latestSuratNo}`,
        countValue: stats.suratTugasCount,
        detailText: `${stats.suratTugasCount} Surat Tugas Tercatat`,
        module: 'surat-tugas',
      });
    }

    if (stats.collectionEntryCount > 0) {
      items.push({
        id: 'summary-collection',
        title: 'Generator Collection',
        subtitle: `${stats.collectionCompaniesCount} Perusahaan Terdaftar`,
        countValue: stats.collectionEntryCount,
        detailText: `${stats.collectionEntryCount} Data Target & Realisasi`,
        module: 'generator-collection',
      });
    }

    if (stats.asuransiKendaraanCount > 0) {
      items.push({
        id: 'summary-asuransi-kendaraan',
        title: 'Asuransi Kendaraan',
        subtitle: 'Polis & Premi Kendaraan',
        countValue: stats.asuransiKendaraanCount,
        detailText: `${stats.asuransiKendaraanCount} Data Terinput`,
        module: 'asuransi-kendaraan',
      });
    }

    if (stats.asuransiStokCount > 0) {
      items.push({
        id: 'summary-asuransi-stok',
        title: 'Asuransi Stok',
        subtitle: 'Pertanggungan Stok Gudang',
        countValue: stats.asuransiStokCount,
        detailText: `${stats.asuransiStokCount} Data Terinput`,
        module: 'asuransi-stok',
      });
    }

    if (stats.pengajuanSupplierCount > 0) {
      items.push({
        id: 'summary-pengajuan-supplier',
        title: 'Pengajuan Supplier',
        subtitle: 'Registrasi & Dokumen Supplier',
        countValue: stats.pengajuanSupplierCount,
        detailText: `${stats.pengajuanSupplierCount} Pengajuan Terinput`,
        module: 'pengajuan-supplier',
      });
    }

    return items;
  }, [stats]);

  const welcomeMessage =
    db.settings.dashboardWelcomeMessage?.trim() ||
    'Selamat datang di FIS Enterprise. Gunakan menu di atas untuk bekerja atau pantau rangkuman data yang sudah terinput di bawah.';

  return (
    <div className="space-y-6">
      {/* Hero Gradient Banner — clean, without date/periode aktif or input shortcut boxes */}
      <section
        className="relative overflow-hidden rounded-xl bg-gradient-to-r from-[#07192f] via-[#0d3b66] to-[#0f766e] text-white p-4 sm:px-6 sm:py-6 md:px-8 md:py-7 shadow-sm"
        style={{
          backgroundImage:
            'linear-gradient(to right, #07192f, #0d3b66 55%, #0f766e), linear-gradient(to right, rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.05) 1px, transparent 1px)',
          backgroundBlendMode: 'normal, overlay, overlay',
          backgroundSize: '100% 100%, 28px 28px, 28px 28px',
        }}
      >
        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-4 sm:gap-5">
          <div className="flex items-start sm:items-center gap-3.5 sm:gap-4 max-w-3xl">
            {currentUser && (
              <button
                type="button"
                onClick={onOpenProfileSettings}
                title="Pengaturan Foto Profil"
                className="rounded-full ring-2 ring-white/40 hover:ring-white transition-all shrink-0"
              >
                <UserAvatar
                  nama={currentUser.nama}
                  avatarUrl={currentUser.avatarUrl}
                  size="lg"
                />
              </button>
            )}
            <div className="min-w-0 space-y-1.5">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white tracking-tight">
                Selamat datang, {currentUser?.nama || 'Pengguna FIS'}
              </h2>
              <p className="text-xs sm:text-sm text-cyan-100/95 leading-relaxed">
                {welcomeMessage}
              </p>
              {currentUser && (
                <div className="pt-1 flex flex-wrap items-center gap-2 text-xs text-cyan-50/95">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/10 border border-white/15">
                    <Building2 className="w-3.5 h-3.5 text-cyan-200 shrink-0" />
                    <span>{currentUser.jabatan}</span>
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Section 1: Rangkuman Data Terinput per Modul (otomatis bertambah jika modul lain mulai terinput) */}
      <section className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
            <CheckSquare className="w-4 h-4 text-teal-600" />
            <span>Rangkuman Data Terinput</span>
          </h3>
          {currentUser && (
            <span className="text-xs text-slate-500">
              {inputtedSummaries.length} Modul Terisi · {ROLE_LABELS[currentUser.role]}
            </span>
          )}
        </div>

        {inputtedSummaries.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-6 text-center text-sm text-slate-500">
            Belum ada data yang terinput pada modul mana pun.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {inputtedSummaries.map((card, idx) => (
              <button
                key={card.id}
                type="button"
                onClick={() => onNavigateModule(card.module, card.tab)}
                className="group relative bg-[#e6fafb] hover:bg-[#daf6f8] border border-[#bfecef] hover:border-teal-500 rounded-xl p-4 text-left transition-colors flex flex-col justify-between gap-3 cursor-pointer"
              >
                <span className="absolute top-3 right-3 min-w-[28px] h-[26px] px-2 rounded-full bg-[#00a896] text-white font-mono text-xs font-bold flex items-center justify-center tabular-nums">
                  {card.countValue}
                </span>

                <div className="pr-10 text-center pt-1">
                  <div className="text-sm font-semibold text-slate-900 group-hover:text-teal-900">
                    {card.title}
                  </div>
                </div>

                <div className="relative flex items-center justify-center my-0.5">
                  <div className="w-full border-t border-teal-200/90" />
                  <span className="absolute w-5 h-5 rounded-full bg-amber-500 text-white font-mono text-[10px] font-bold flex items-center justify-center">
                    {idx + 1}
                  </span>
                </div>

                <div className="w-full bg-[#fef9c3] border border-[#fde047]/60 rounded-lg py-2 px-3 text-center">
                  <div className="text-xs font-semibold text-slate-800 truncate">
                    {card.subtitle}
                  </div>
                  <div className="text-xs font-mono font-bold text-slate-900 mt-0.5 tabular-nums">
                    {card.detailText}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Section 2: Menunggu Proses Lanjutan */}
      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
          <Clock className="w-4 h-4 text-teal-600" />
          <span>Menunggu Persetujuan &amp; Proses Lanjutan</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() => onNavigateModule('retribusi', 'input')}
            className="bg-[#fffbeb] hover:bg-[#fef3c7]/70 border border-[#fde68a] rounded-xl p-4 flex items-start gap-3 text-left transition-colors cursor-pointer"
          >
            <div className="w-9 h-9 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-slate-900">
                  ACC Nota Retribusi
                </span>
                <span className="px-2 py-0.5 rounded-full bg-amber-200 text-amber-900 font-mono text-[11px] font-bold tabular-nums">
                  {stats.pendingInputans}
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {stats.pendingInputans > 0
                  ? `${stats.pendingInputans} nota menunggu persetujuan Manager / SPV.`
                  : 'Seluruh nota retribusi terinput sudah disetujui.'}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateModule('retribusi', 'semester')}
            className="bg-[#fffbeb] hover:bg-[#fef3c7]/70 border border-[#fde68a] rounded-xl p-4 flex items-start gap-3 text-left transition-colors cursor-pointer"
          >
            <div className="w-9 h-9 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-slate-900">
                  ACC Pembaharuan Data
                </span>
                <span className="px-2 py-0.5 rounded-full bg-amber-200 text-amber-900 font-mono text-[11px] font-bold tabular-nums">
                  {stats.pendingSemesters}
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {stats.pendingSemesters > 0
                  ? `${stats.pendingSemesters} area pembaharuan data menunggu ACC ${canApproveAcc(currentUser?.role) ? 'Anda' : 'Manager / SPV'}.`
                  : 'Semua area pembaharuan data sudah ter-ACC.'}
              </p>
            </div>
          </button>

          <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-medium text-slate-500">
                Total Akumulasi Retribusi
              </div>
              <div className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                Rp {formatRupiah(stats.totalNominal)}
              </div>
              <div className="text-[11px] text-slate-500">
                {stats.totalInputans} nota · {stats.totalMasters} utilitas
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigateModule('retribusi', 'pembagian')}
              className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded-md hover:bg-teal-100 whitespace-nowrap shrink-0"
            >
              Rincian
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Section 3: Transaksi Retribusi Terbaru */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 sm:gap-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Transaksi Retribusi Terbaru
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              5 nota pembayaran terakhir yang masuk ke modul Retribusi.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateModule('retribusi', 'pembagian')}
            className="text-xs font-medium text-teal-700 hover:underline whitespace-nowrap"
          >
            Lihat Semua Pembagian
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600">
                <th className="py-2.5 px-4 w-14 text-center">No</th>
                <th className="py-2.5 px-4">Kota · Jenis</th>
                <th className="py-2.5 px-4">Tgl Input</th>
                <th className="py-2.5 px-4">Bulan</th>
                <th className="py-2.5 px-4 text-right">Total Tagihan</th>
                <th className="py-2.5 px-4 text-right">Dokumen</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {recentInputans.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    Belum ada transaksi retribusi.
                  </td>
                </tr>
              ) : (
                recentInputans.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4 text-center font-mono font-semibold text-slate-700 tabular-nums">
                      {item.no}
                    </td>
                    <td className="py-2.5 px-4 font-medium text-slate-900">
                      {item.kota} · {item.jenis}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-slate-600 tabular-nums whitespace-nowrap">
                      {formatTanggalIndo(item.tglInput, '-')}
                    </td>
                    <td className="py-2.5 px-4 text-slate-700 whitespace-nowrap">{item.bulan}</td>
                    <td className="py-2.5 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      Rp {formatRupiah(item.total)}
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenMemo(item.no)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded hover:bg-teal-100"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          Memo
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenKwitansi(item.no)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded hover:bg-slate-200"
                        >
                          <Receipt className="w-3.5 h-3.5" />
                          Kwitansi
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
