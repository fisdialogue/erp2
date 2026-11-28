import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Printer } from 'lucide-react';
import type { AppSettings, InputanRecord } from '../types';
import { formatRupiah, formatTanggalIndo, terbilang } from '../utils/formatters';
import { downloadKwitansiPdf } from '../utils/pdfExport';

interface KwitansiPreviewViewProps {
  inputans: InputanRecord[];
  selectedNo: number;
  onSelectNo: (no: number) => void;
  settings: AppSettings;
}

export const KwitansiPreviewView: React.FC<KwitansiPreviewViewProps> = ({
  inputans,
  selectedNo,
  onSelectNo,
  settings,
}) => {
  const sorted = [...inputans].sort((a, b) => a.no - b.no);
  const currentIndex = sorted.findIndex((i) => i.no === selectedNo);
  const record = sorted[currentIndex >= 0 ? currentIndex : sorted.length - 1] ?? null;
  const [selectedPtIndex, setSelectedPtIndex] = useState<'ALL' | number>('ALL');

  if (!record) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-8 sm:p-12 text-center text-slate-500 text-sm">
        Belum ada data inputan. Silakan input nota retribusi terlebih dahulu.
      </div>
    );
  }

  const handleSelectInputan = (no: number) => {
    setSelectedPtIndex('ALL');
    onSelectNo(no);
  };

  const visibleItems =
    selectedPtIndex === 'ALL'
      ? record.pembagian.map((p, idx) => ({ item: p, idx }))
      : record.pembagian[selectedPtIndex]
      ? [{ item: record.pembagian[selectedPtIndex], idx: selectedPtIndex }]
      : [];

  return (
    <div className="space-y-6">
      {/* Toolbar Controls */}
      <div className="no-print bg-white border border-slate-200 rounded-lg p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3 sm:gap-4">
        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
          <div className="flex items-center gap-1 w-full sm:w-auto">
            <button
              type="button"
              onClick={() =>
                currentIndex > 0 && handleSelectInputan(sorted[currentIndex - 1].no)
              }
              disabled={currentIndex <= 0}
              className="h-9 w-9 shrink-0 inline-flex items-center justify-center border border-slate-300 rounded-md text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              title="No Inputan Sebelumnya"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <select
              value={record.no}
              onChange={(e) => handleSelectInputan(Number(e.target.value))}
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
              onClick={() =>
                currentIndex < sorted.length - 1 &&
                handleSelectInputan(sorted[currentIndex + 1].no)
              }
              disabled={currentIndex >= sorted.length - 1}
              className="h-9 w-9 shrink-0 inline-flex items-center justify-center border border-slate-300 rounded-md text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              title="No Inputan Berikutnya"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <select
            value={selectedPtIndex}
            onChange={(e) =>
              setSelectedPtIndex(e.target.value === 'ALL' ? 'ALL' : Number(e.target.value))
            }
            className="h-9 px-3 text-xs font-medium bg-slate-50 border border-slate-300 rounded-md text-slate-800 w-full sm:w-auto max-w-full"
          >
            <option value="ALL">Semua Perusahaan ({record.pembagian.length} Kwitansi)</option>
            {record.pembagian.map((p, idx) => (
              <option key={p.id} value={idx}>
                Urutan {idx + 1} — {p.namaPt}
              </option>
            ))}
          </select>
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
            onClick={() =>
              downloadKwitansiPdf(
                record,
                settings,
                selectedPtIndex === 'ALL' ? undefined : selectedPtIndex
              )
            }
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 transition-colors whitespace-nowrap flex-1 sm:flex-initial"
          >
            <Download className="w-4 h-4" />
            Download PDF
          </button>
        </div>
      </div>

      {/* Kwitansi Cards (Gambar 5: 1 Kwitansi per PT) */}
      <div className="print-only-container max-w-3xl mx-auto space-y-6">
        {visibleItems.map(({ item, idx }) => (
          <div
            key={item.id}
            className="bg-white border border-slate-900 p-4 sm:p-7 text-slate-900 shadow-sm break-inside-avoid"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs text-slate-500 font-mono no-print">
                Urutan Perusahaan #{idx + 1}
              </span>
              <span className="text-sm font-bold tracking-wider uppercase mx-auto">
                KUITANSI
              </span>
              <span className="text-xs text-slate-500 font-mono no-print opacity-0">
                #{idx + 1}
              </span>
            </div>

            <div className="text-xs sm:text-sm font-mono mb-4 sm:mb-5 break-all">{item.noMemo}</div>

            <div className="space-y-2.5 text-xs sm:text-sm">
              <div className="grid grid-cols-12 items-start gap-x-1">
                <span className="col-span-4 sm:col-span-3 text-slate-700">Sudah terima dari</span>
                <span className="col-span-1 text-center">:</span>
                <span className="col-span-7 sm:col-span-8 font-semibold">{item.namaPt}</span>
              </div>

              <div className="grid grid-cols-12 items-start gap-x-1">
                <span className="col-span-4 sm:col-span-3 text-slate-700">Banyaknya uang</span>
                <span className="col-span-1 text-center">:</span>
                <span className="col-span-7 sm:col-span-8 leading-snug">{terbilang(item.nominal)}</span>
              </div>

              <div className="grid grid-cols-12 items-start gap-x-1">
                <span className="col-span-4 sm:col-span-3 text-slate-700">Untuk Pembayaran</span>
                <span className="col-span-1 text-center">:</span>
                <span className="col-span-7 sm:col-span-8">
                  Pembayaran {record.jenis} Bulan {record.bulan}
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mt-8 sm:mt-10 pt-2">
              <div className="flex items-baseline gap-4 sm:gap-6 text-sm font-semibold">
                <span>Jumlah Rp.</span>
                <span className="font-mono text-base tabular-nums">
                  {formatRupiah(item.nominal)}
                </span>
              </div>

              <div className="text-xs sm:text-sm sm:text-right sm:pr-6">
                {settings.kotaPenandatangan}, {formatTanggalIndo(record.tglInput)}
              </div>
            </div>

            <div className="no-print mt-4 pt-3 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => downloadKwitansiPdf(record, settings, idx)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:underline"
              >
                <Download className="w-3.5 h-3.5" />
                Unduh PDF Khusus {item.namaPt}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
