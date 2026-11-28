import React from 'react';
import { ChevronLeft, ChevronRight, Download, Printer } from 'lucide-react';
import type { AppSettings, InputanRecord } from '../types';
import { formatPersen, formatRupiah, formatTanggalIndo } from '../utils/formatters';
import { downloadMemoPdf } from '../utils/pdfExport';

interface MemoPreviewViewProps {
  inputans: InputanRecord[];
  selectedNo: number;
  onSelectNo: (no: number) => void;
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => void;
}

export const MemoPreviewView: React.FC<MemoPreviewViewProps> = ({
  inputans,
  selectedNo,
  onSelectNo,
  settings,
  onUpdateSettings,
}) => {
  const sorted = [...inputans].sort((a, b) => a.no - b.no);
  const currentIndex = sorted.findIndex((i) => i.no === selectedNo);
  const record = sorted[currentIndex >= 0 ? currentIndex : sorted.length - 1] ?? null;

  if (!record) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-8 sm:p-12 text-center text-slate-500 text-sm">
        Belum ada data inputan. Silakan input nota retribusi terlebih dahulu.
      </div>
    );
  }

  const handlePrev = () => {
    if (currentIndex > 0) onSelectNo(sorted[currentIndex - 1].no);
  };
  const handleNext = () => {
    if (currentIndex < sorted.length - 1) onSelectNo(sorted[currentIndex + 1].no);
  };

  return (
    <div className="space-y-6">
      {/* Toolbar Controls (Hidden on Print) */}
      <div className="no-print bg-white border border-slate-200 rounded-lg p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3 sm:gap-4">
        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
          <div className="flex items-center gap-1 w-full sm:w-auto">
            <button
              type="button"
              onClick={handlePrev}
              disabled={currentIndex <= 0}
              className="h-9 w-9 shrink-0 inline-flex items-center justify-center border border-slate-300 rounded-md text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              title="No Inputan Sebelumnya"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <select
              value={record.no}
              onChange={(e) => onSelectNo(Number(e.target.value))}
              className="h-9 px-3 text-xs sm:text-sm font-medium bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 flex-1 min-w-0 sm:flex-initial max-w-full"
            >
              {sorted.map((item) => (
                <option key={item.id} value={item.no}>
                  No #{item.no} — {item.kota} · {item.jenis} ({item.bulan})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleNext}
              disabled={currentIndex >= sorted.length - 1}
              className="h-9 w-9 shrink-0 inline-flex items-center justify-center border border-slate-300 rounded-md text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              title="No Inputan Berikutnya"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto border-t pt-2.5 sm:border-t-0 sm:pt-0 sm:border-l border-slate-200 sm:pl-3">
            <input
              type="text"
              value={settings.kotaPenandatangan}
              onChange={(e) =>
                onUpdateSettings({ ...settings, kotaPenandatangan: e.target.value })
              }
              placeholder="Kota TTD"
              className="h-9 flex-1 min-w-0 sm:flex-initial sm:w-28 px-2.5 text-xs bg-slate-50 border border-slate-300 rounded-md text-slate-800"
              title="Kota Penandatangan"
            />
            <input
              type="text"
              value={settings.namaPenandatangan}
              onChange={(e) =>
                onUpdateSettings({ ...settings, namaPenandatangan: e.target.value })
              }
              placeholder="Nama Penandatangan"
              className="h-9 flex-1 min-w-0 sm:flex-initial sm:w-40 px-2.5 text-xs bg-slate-50 border border-slate-300 rounded-md text-slate-800"
              title="Nama Penandatangan"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 sm:py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap flex-1 sm:flex-initial"
          >
            <Printer className="w-4 h-4" />
            Cetak / Print
          </button>
          <button
            type="button"
            onClick={() => downloadMemoPdf(record, settings)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 transition-colors whitespace-nowrap flex-1 sm:flex-initial"
          >
            <Download className="w-4 h-4" />
            Download PDF
          </button>
        </div>
      </div>

      {/* A4 Memo Document Preview (Gambar 4) */}
      <div className="print-only-container bg-white border border-slate-300 max-w-3xl mx-auto p-4 sm:p-8 md:p-14 text-slate-900 shadow-sm overflow-x-auto">
        <h2 className="text-center text-base font-bold tracking-wide uppercase mb-10">
          MEMO TAGIHAN {record.jenis.toUpperCase()}
        </h2>

        <div className="text-sm leading-relaxed space-y-1 mb-6">
          <p>Kepada :</p>
          <p>Bagian Keuangan</p>
          {record.pembagian.map((p) => (
            <p key={p.id}>{p.namaPt}</p>
          ))}
        </div>

        <p className="text-sm leading-relaxed mb-6">
          Melalui memo ini, kami informasikan beban {record.jenis.toLowerCase()} {record.alamat}{' '}
          yang harus dibayarkan oleh masing-masing perusahaan.
        </p>

        <div className="text-sm space-y-1.5 mb-7 max-w-lg">
          <div className="grid grid-cols-12">
            <span className="col-span-5">ID Pelanggan :</span>
            <span className="col-span-7 font-mono tabular-nums">{record.idPelanggan || '-'}</span>
          </div>
          <div className="grid grid-cols-12">
            <span className="col-span-5">Atas Nama :</span>
            <span className="col-span-7">{record.namaId || '-'}</span>
          </div>
          <div className="grid grid-cols-12">
            <span className="col-span-5">Tagihan Bulan {record.bulan}</span>
            <span className="col-span-7 font-mono font-semibold tabular-nums">
              {formatRupiah(record.total)}
            </span>
          </div>
        </div>

        <table className="w-full text-sm border-collapse border border-slate-900 mb-8">
          <thead>
            <tr>
              <th className="border border-slate-900 py-1.5 px-3 text-center font-bold">Nama</th>
              <th className="border border-slate-900 py-1.5 px-3 text-center font-bold w-28">%</th>
              <th className="border border-slate-900 py-1.5 px-3 text-center font-bold w-40">
                Tagihan
              </th>
            </tr>
          </thead>
          <tbody>
            {record.pembagian.map((row) => (
              <tr key={row.id}>
                <td className="border border-slate-900 py-1.5 px-3">{row.namaPt}</td>
                <td className="border border-slate-900 py-1.5 px-3 text-center font-mono tabular-nums">
                  {formatPersen(row.persentase)}
                </td>
                <td className="border border-slate-900 py-1.5 px-3 text-right font-mono tabular-nums">
                  {formatRupiah(row.nominal)}
                </td>
              </tr>
            ))}
            <tr className="font-bold">
              <td className="border border-slate-900 py-1.5 px-3">TOTAL</td>
              <td className="border border-slate-900 py-1.5 px-3 text-center font-mono tabular-nums">
                100%
              </td>
              <td className="border border-slate-900 py-1.5 px-3 text-right font-mono tabular-nums">
                {formatRupiah(record.total)}
              </td>
            </tr>
          </tbody>
        </table>

        <p className="text-sm leading-relaxed mb-8">
          Demikian memo ini kami buat. Atas perhatian dan kerjasamanya, kami ucapkan terimakasih.
        </p>

        <div className="text-sm">
          <p className="mb-16">
            {settings.kotaPenandatangan}, {formatTanggalIndo(record.tglInput)}
          </p>
          <p>{settings.namaPenandatangan}</p>
        </div>
      </div>
    </div>
  );
};
