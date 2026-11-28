import React from 'react';
import { ArrowLeft, Car, PackageCheck, Truck } from 'lucide-react';
import type { MainModule } from '../types';

interface UpcomingModuleViewProps {
  moduleId: Exclude<
    MainModule,
    'dashboard' | 'retribusi' | 'generator-collection' | 'surat-tugas' | 'admin-users'
  >;
  onGoToDashboard: () => void;
  onGoToRetribusi: () => void;
}

const MODULE_META: Record<
  Exclude<
    MainModule,
    'dashboard' | 'retribusi' | 'generator-collection' | 'surat-tugas' | 'admin-users'
  >,
  {
    title: string;
    subtitle: string;
    icon: typeof Car;
    plannedFeatures: string[];
  }
> = {
  'asuransi-kendaraan': {
    title: 'Asuransi Kendaraan',
    subtitle: 'Modul ini disiapkan untuk tahap pengembangan berikutnya.',
    icon: Car,
    plannedFeatures: [
      'Master data kendaraan operasional, nomor polisi, dan perusahaan pemakai.',
      'Pencatatan polis asuransi, nilai premi tahunan, dan tanggal jatuh tempo.',
      'Pembagian beban premi otomatis antar perusahaan serta cetak memo/kwitansi.',
    ],
  },
  'asuransi-stok': {
    title: 'Asuransi Stok',
    subtitle: 'Modul ini disiapkan untuk tahap pengembangan berikutnya.',
    icon: PackageCheck,
    plannedFeatures: [
      'Master nilai pertanggungan stok per gudang atau cabang.',
      'Input nilai stok berkala dan kalkulasi premi asuransi berdasarkan porsi stok PT.',
      'Rekap pembebanan biaya asuransi dan dokumen tagihan internal.',
    ],
  },
  'pengajuan-supplier': {
    title: 'Pengajuan Supplier',
    subtitle: 'Modul ini disiapkan untuk tahap pengembangan berikutnya.',
    icon: Truck,
    plannedFeatures: [
      'Form pengajuan supplier baru beserta informasi rekening dan NPWP.',
      'Alur pemeriksaan dokumen dan persetujuan lintas bagian.',
      'Daftar supplier aktif dan riwayat pengajuan.',
    ],
  },
};

export const UpcomingModuleView: React.FC<UpcomingModuleViewProps> = ({
  moduleId,
  onGoToDashboard,
  onGoToRetribusi,
}) => {
  const meta = MODULE_META[moduleId];
  const Icon = meta.icon;

  return (
    <div className="max-w-3xl mx-auto">
      <section className="bg-white border border-slate-200 rounded-lg p-5 sm:p-8 space-y-6">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-md bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
            <Icon className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <div className="text-xs font-medium text-slate-500">
              FIS Enterprise · Tahap Pengembangan Berikutnya
            </div>
            <h2 className="font-display text-xl font-bold text-slate-900">{meta.title}</h2>
            <p className="text-sm text-slate-600">{meta.subtitle}</p>
          </div>
        </div>

        <div className="border-t border-slate-200 pt-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">
            Cakupan Fitur yang Direncanakan
          </h3>
          <ul className="space-y-2 text-sm text-slate-600 list-disc pl-5">
            {meta.plannedFeatures.map((feat) => (
              <li key={feat}>{feat}</li>
            ))}
          </ul>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-slate-200">
          <button
            type="button"
            onClick={onGoToDashboard}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali ke Dashboard
          </button>
          <button
            type="button"
            onClick={onGoToRetribusi}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 whitespace-nowrap"
          >
            Fokus ke Modul Retribusi
          </button>
        </div>
      </section>
    </div>
  );
};
