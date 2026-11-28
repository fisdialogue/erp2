import React, { useMemo, useState } from 'react';
import { Download, FileText, Receipt, Search } from 'lucide-react';
import type { InputanRecord } from '../types';
import { exportToCsv, formatPersen, formatRupiah } from '../utils/formatters';

interface DataPembagianViewProps {
  inputans: InputanRecord[];
  onOpenMemo: (noInputan: number) => void;
  onOpenKwitansi: (noInputan: number) => void;
}

export const DataPembagianView: React.FC<DataPembagianViewProps> = ({
  inputans,
  onOpenMemo,
  onOpenKwitansi,
}) => {
  const [search, setSearch] = useState('');
  const [filterKota, setFilterKota] = useState('ALL');
  const [filterPt, setFilterPt] = useState('ALL');

  const flatRows = useMemo(() => {
    return inputans
      .slice()
      .sort((a, b) => a.no - b.no)
      .flatMap((inp) =>
        inp.pembagian.map((p) => ({
          id: p.id,
          no: inp.no,
          noMemo: p.noMemo,
          kota: inp.kota,
          jenis: inp.jenis,
          bulan: inp.bulan,
          namaPt: p.namaPt,
          persentase: p.persentase,
          nominal: p.nominal,
          accStatus: inp.accStatus ?? 'approved',
          accBy: inp.accBy,
        }))
      );
  }, [inputans]);

  const uniqueKota = useMemo(
    () => Array.from(new Set(flatRows.map((r) => r.kota))).sort(),
    [flatRows]
  );

  const uniquePt = useMemo(
    () => Array.from(new Set(flatRows.map((r) => r.namaPt))).sort(),
    [flatRows]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return flatRows.filter((r) => {
      if (filterKota !== 'ALL' && r.kota !== filterKota) return false;
      if (filterPt !== 'ALL' && r.namaPt !== filterPt) return false;
      if (!q) return true;
      return (
        r.noMemo.toLowerCase().includes(q) ||
        r.namaPt.toLowerCase().includes(q) ||
        r.kota.toLowerCase().includes(q) ||
        r.jenis.toLowerCase().includes(q) ||
        String(r.no) === q
      );
    });
  }, [flatRows, filterKota, filterPt, search]);

  const totalNominal = useMemo(
    () => filtered.reduce((acc, r) => acc + r.nominal, 0),
    [filtered]
  );

  const handleExportCsv = () => {
    exportToCsv(
      'data_pembagian_retribusi.csv',
      ['No', 'No Memo', 'Kota', 'Jenis', 'Bulan', 'Nama PT', 'Persentase (%)', 'Nominal'],
      filtered.map((r) => [
        r.no,
        r.noMemo,
        r.kota,
        r.jenis,
        r.bulan,
        r.namaPt,
        r.persentase,
        r.nominal,
      ])
    );
  };

  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 sm:gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Data Pembagian Beban Perusahaan
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Rincian persentase, nomor memo otomatis, dan nominal tagihan per perusahaan dari setiap inputan.
            </p>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 sm:py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap w-full sm:w-auto"
          >
            <Download className="w-4 h-4" />
            Export CSV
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
                placeholder="Cari No Memo, PT, atau No..."
                className="h-9 pl-9 pr-3 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 w-full sm:w-56"
              />
            </div>

            <select
              value={filterKota}
              onChange={(e) => setFilterKota(e.target.value)}
              className="h-9 px-2.5 text-xs bg-white border border-slate-300 rounded-md text-slate-700 w-full sm:w-auto"
            >
              <option value="ALL">Semua Kota</option>
              {uniqueKota.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>

            <select
              value={filterPt}
              onChange={(e) => setFilterPt(e.target.value)}
              className="h-9 px-2.5 text-xs bg-white border border-slate-300 rounded-md text-slate-700 w-full sm:w-auto max-w-full sm:max-w-xs"
            >
              <option value="ALL">Semua Perusahaan</option>
              {uniquePt.map((pt) => (
                <option key={pt} value={pt}>
                  {pt}
                </option>
              ))}
            </select>
          </div>

          <div className="text-xs text-slate-600 font-mono tabular-nums">
            {filtered.length} baris · Total Rp {formatRupiah(totalNominal)}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600">
                <th className="py-2.5 px-4 text-center w-14">No</th>
                <th className="py-2.5 px-4">No Memo</th>
                <th className="py-2.5 px-4">Kota / Jenis</th>
                <th className="py-2.5 px-4">Bulan</th>
                <th className="py-2.5 px-4">Nama PT</th>
                <th className="py-2.5 px-4 text-right w-24">%</th>
                <th className="py-2.5 px-4 text-right w-36">Nominal</th>
                <th className="py-2.5 px-4 w-32">Status ACC</th>
                <th className="py-2.5 px-4 text-right w-36">Cetak</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-500 text-sm">
                    Tidak ada baris pembagian yang sesuai.
                  </td>
                </tr>
              ) : (
                filtered.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4 text-center font-mono font-medium text-slate-700 tabular-nums">
                      {row.no}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-slate-800 tabular-nums whitespace-nowrap">
                      {row.noMemo}
                    </td>
                    <td className="py-2.5 px-4 text-slate-700 whitespace-nowrap">
                      {row.kota} · {row.jenis}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 whitespace-nowrap">{row.bulan}</td>
                    <td className="py-2.5 px-4 font-medium text-slate-900">{row.namaPt}</td>
                    <td className="py-2.5 px-4 text-right font-mono text-slate-700 tabular-nums">
                      {formatPersen(row.persentase)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                      {formatRupiah(row.nominal)}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      {row.accStatus === 'pending' ? (
                        <span className="text-[11px] font-medium text-amber-700">
                          Menunggu ACC
                        </span>
                      ) : (
                        <span className="text-[11px] font-medium text-green-700">
                          {row.accBy ? `ACC: ${row.accBy}` : 'Disetujui'}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenMemo(row.no)}
                          className="p-1 text-blue-700 hover:bg-blue-50 rounded"
                          title="Buka Memo"
                        >
                          <FileText className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenKwitansi(row.no)}
                          className="p-1 text-slate-700 hover:bg-slate-100 rounded"
                          title="Buka Kwitansi"
                        >
                          <Receipt className="w-3.5 h-3.5" />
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
