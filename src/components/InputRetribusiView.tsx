import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Clock, FileText, Receipt, RotateCcw, Save, Search, Trash2 } from 'lucide-react';
import type { InputanRecord, MasterUtility, UserAccount } from '../types';
import { canApproveAcc } from '../data/usersSeed';
import {
  calculateAllocationNominals,
  formatPersen,
  formatRupiah,
  formatTanggalIndo,
  generateNoMemo,
  getYearFromDate,
} from '../utils/formatters';

interface EditableAllocationRow {
  perusahaan: string;
  persentase: number;
  nominal: number;
}

interface InputRetribusiViewProps {
  masters: MasterUtility[];
  inputans: InputanRecord[];
  memoCounters: Record<string, number>;
  currentUser?: UserAccount;
  onSaveInputan: (payload: {
    master: MasterUtility;
    tglInput: string;
    bulan: string;
    total: number;
    allocations?: EditableAllocationRow[];
  }) => InputanRecord;
  onDeleteInputan: (id: string) => void;
  onApproveInputan?: (id: string, approve: boolean) => void;
  onOpenMemo: (inputanNo: number) => void;
  onOpenKwitansi: (inputanNo: number) => void;
}

export const InputRetribusiView: React.FC<InputRetribusiViewProps> = ({
  masters,
  inputans,
  memoCounters,
  currentUser,
  onSaveInputan,
  onDeleteInputan,
  onApproveInputan,
  onOpenMemo,
  onOpenKwitansi,
}) => {
  const canApprove = canApproveAcc(currentUser?.role);
  const uniqueCities = useMemo(() => {
    const set = new Set(masters.map((m) => m.kota));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [masters]);

  const [selectedKota, setSelectedKota] = useState<string>(uniqueCities[0] ?? '');
  const mastersInKota = useMemo(
    () => masters.filter((m) => m.kota === selectedKota),
    [masters, selectedKota]
  );

  const [selectedMasterId, setSelectedMasterId] = useState<string>(
    mastersInKota[0]?.id ?? ''
  );

  const activeMaster = useMemo(() => {
    return (
      mastersInKota.find((m) => m.id === selectedMasterId) ??
      mastersInKota[0] ??
      null
    );
  }, [mastersInKota, selectedMasterId]);

  const todayIso = new Date().toISOString().slice(0, 10);
  const [tglInput, setTglInput] = useState<string>(todayIso);
  const [bulan, setBulan] = useState<string>('Juli 2026');
  const [nominalRaw, setNominalRaw] = useState<string>('');
  const [lastSavedNo, setLastSavedNo] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'info' | 'error'; text: string } | null>(
    null
  );

  // Editable preview rows state
  const [editedRows, setEditedRows] = useState<EditableAllocationRow[]>([]);
  const [isManualMode, setIsManualMode] = useState<boolean>(false);
  const [remainderTargetIdx, setRemainderTargetIdx] = useState<number | null>(null);

  // History filters
  const [searchQuery, setSearchQuery] = useState('');
  const [filterKota, setFilterKota] = useState('ALL');
  const [filterBulan, setFilterBulan] = useState('ALL');

  const numericTotal = useMemo(() => {
    const cleaned = nominalRaw.replace(/[^\d]/g, '');
    return cleaned ? Number(cleaned) : 0;
  }, [nominalRaw]);

  // Sync automatic calculation whenever master or total changes (unless user keeps manual edits? Better to recalc cleanly when master/total changes and reset manual mode)
  useEffect(() => {
    if (!activeMaster) {
      setEditedRows([]);
      setIsManualMode(false);
      setRemainderTargetIdx(null);
      return;
    }
    const autoShares = calculateAllocationNominals(numericTotal, activeMaster.allocations);
    setEditedRows(autoShares);
    setIsManualMode(false);
  }, [activeMaster, numericTotal]);

  const handleKotaChange = (kota: string) => {
    setSelectedKota(kota);
    const firstInKota = masters.find((m) => m.kota === kota);
    setSelectedMasterId(firstInKota?.id ?? '');
    setLastSavedNo(null);
    setFeedback(null);
    setRemainderTargetIdx(null);
  };

  const recalcPercentages = (rows: EditableAllocationRow[], total: number) => {
    if (total <= 0) return rows;
    return rows.map((r) => ({
      ...r,
      persentase: Number(((r.nominal / total) * 100).toFixed(2)),
    }));
  };

  const handleRowNominalChange = (idx: number, raw: string) => {
    const val = parseInt(raw.replace(/[^\d]/g, ''), 10) || 0;
    setIsManualMode(true);
    setFeedback(null);

    setEditedRows((prev) => {
      const next = prev.map((r, i) => (i === idx ? { ...r, nominal: val } : { ...r }));
      if (
        remainderTargetIdx !== null &&
        remainderTargetIdx !== idx &&
        next[remainderTargetIdx] &&
        numericTotal > 0
      ) {
        const sumOthers = next.reduce(
          (acc, r, i) => (i === remainderTargetIdx ? acc : acc + r.nominal),
          0
        );
        next[remainderTargetIdx].nominal = Math.max(0, numericTotal - sumOthers);
      }
      return recalcPercentages(next, numericTotal);
    });
  };

  const handleSetRemainderTarget = (idx: number | null) => {
    setRemainderTargetIdx(idx);
    if (idx === null || numericTotal <= 0) return;

    setIsManualMode(true);
    setFeedback(null);
    setEditedRows((prev) => {
      const sumOthers = prev.reduce((acc, r, i) => (i === idx ? acc : acc + r.nominal), 0);
      const next = prev.map((r, i) =>
        i === idx ? { ...r, nominal: Math.max(0, numericTotal - sumOthers) } : { ...r }
      );
      return recalcPercentages(next, numericTotal);
    });
  };

  const handleFillRemainderOnce = (idx: number) => {
    if (numericTotal <= 0) return;
    setIsManualMode(true);
    setFeedback(null);
    setEditedRows((prev) => {
      const sumOthers = prev.reduce((acc, r, i) => (i === idx ? acc : acc + r.nominal), 0);
      const next = prev.map((r, i) =>
        i === idx ? { ...r, nominal: Math.max(0, numericTotal - sumOthers) } : { ...r }
      );
      return recalcPercentages(next, numericTotal);
    });
  };

  const handleRowPercentageChange = (idx: number, raw: string) => {
    const val = Math.max(0, parseFloat(raw) || 0);
    setIsManualMode(true);
    setFeedback(null);
    setEditedRows((prev) =>
      prev.map((r, i) => (i === idx ? { ...r, persentase: val } : r))
    );
  };

  const handleAdjustPercentagesTo100 = () => {
    setIsManualMode(true);
    setFeedback(null);
    setEditedRows((prev) => {
      if (prev.length === 0) return prev;
      const currentSum = prev.reduce((acc, r) => acc + (Number(r.persentase) || 0), 0);
      const diff = Number((100 - currentSum).toFixed(2));
      if (Math.abs(diff) < 0.001) return prev;

      // Pick remainder target if chosen, otherwise the row with the largest nominal/percentage
      let targetIdx =
        remainderTargetIdx !== null && prev[remainderTargetIdx] ? remainderTargetIdx : 0;
      if (remainderTargetIdx === null) {
        let bestScore = -1;
        prev.forEach((r, i) => {
          const score = r.nominal > 0 ? r.nominal : r.persentase;
          if (score > bestScore) {
            bestScore = score;
            targetIdx = i;
          }
        });
      }

      return prev.map((r, i) => {
        if (i !== targetIdx) return r;
        const adjusted = Math.max(0, Number(((Number(r.persentase) || 0) + diff).toFixed(2)));
        return { ...r, persentase: adjusted };
      });
    });
  };

  const handleResetToMaster = () => {
    if (!activeMaster) return;
    setEditedRows(calculateAllocationNominals(numericTotal, activeMaster.allocations));
    setIsManualMode(false);
    setRemainderTargetIdx(null);
    setFeedback(null);
  };

  const previewPembagian = useMemo(() => {
    if (!activeMaster) return [];
    const startSeq = memoCounters[activeMaster.kode] ?? 0;
    const year = getYearFromDate(tglInput);
    return editedRows.map((s, idx) => ({
      ...s,
      noMemo: generateNoMemo(activeMaster.kode, startSeq + idx + 1, year),
    }));
  }, [activeMaster, editedRows, memoCounters, tglInput]);

  const totalPreviewNominal = useMemo(
    () => previewPembagian.reduce((acc, p) => acc + p.nominal, 0),
    [previewPembagian]
  );
  const totalPreviewPct = useMemo(
    () => previewPembagian.reduce((acc, p) => acc + p.persentase, 0),
    [previewPembagian]
  );
  const selisihNominal = numericTotal - totalPreviewNominal;

  const handleReset = () => {
    setNominalRaw('');
    setLastSavedNo(null);
    setFeedback(null);
    setRemainderTargetIdx(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeMaster) return;
    if (numericTotal <= 0) {
      setFeedback({ type: 'error', text: 'Masukkan nominal pembayaran lebih dari 0.' });
      return;
    }
    if (!bulan.trim()) {
      setFeedback({ type: 'error', text: 'Isi bulan tagihan terlebih dahulu.' });
      return;
    }
    if (selisihNominal !== 0) {
      setFeedback({
        type: 'error',
        text: `Total pembagian (Rp ${formatRupiah(totalPreviewNominal)}) belum sama dengan nominal pembayaran (Rp ${formatRupiah(numericTotal)}). Klik "Isi Sisa" pada salah satu perusahaan atau sesuaikan angkanya.`,
      });
      return;
    }

    const created = onSaveInputan({
      master: activeMaster,
      tglInput,
      bulan: bulan.trim(),
      total: numericTotal,
      allocations: editedRows,
    });
    setLastSavedNo(created.no);
    setFeedback({
      type: 'info',
      text: `Nota #${created.no} (${created.kota} · ${created.jenis}) berhasil disimpan. Memo dan Kwitansi siap dicetak.`,
    });
    setNominalRaw('');
    setRemainderTargetIdx(null);
  };

  const lastSavedRecord = useMemo(
    () => (lastSavedNo ? inputans.find((i) => i.no === lastSavedNo) ?? null : null),
    [lastSavedNo, inputans]
  );

  const availableMonths = useMemo(() => {
    const set = new Set(inputans.map((i) => i.bulan));
    return Array.from(set);
  }, [inputans]);

  const filteredInputans = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...inputans]
      .sort((a, b) => b.no - a.no)
      .filter((item) => {
        if (filterKota !== 'ALL' && item.kota !== filterKota) return false;
        if (filterBulan !== 'ALL' && item.bulan !== filterBulan) return false;
        if (!q) return true;
        return (
          item.kota.toLowerCase().includes(q) ||
          item.jenis.toLowerCase().includes(q) ||
          item.idPelanggan.toLowerCase().includes(q) ||
          item.namaId.toLowerCase().includes(q) ||
          item.alamat.toLowerCase().includes(q) ||
          String(item.no).includes(q)
        );
      });
  }, [inputans, filterKota, filterBulan, searchQuery]);

  return (
    <div className="space-y-6">
      {/* Simple Form Input (Gambar 6 + Gambar 2) */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="bg-blue-700 text-white px-6 py-3.5 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold tracking-tight">Form Input Retribusi</h2>
            <p className="text-xs text-blue-100">
              Pilih kota dan jenis tagihan untuk mengisi data ID dan memeriksa pembagian perusahaan otomatis.
            </p>
          </div>
          <div className="text-right font-mono text-xs text-blue-100 tabular-nums whitespace-nowrap">
            No Berikutnya: #{(inputans.reduce((m, r) => Math.max(m, r.no), 0) || 0) + 1}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Kolom Kiri: Input User */}
            <div className="lg:col-span-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">
                    Kota / Area
                  </label>
                  <select
                    value={selectedKota}
                    onChange={(e) => handleKotaChange(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                  >
                    {uniqueCities.map((kota) => (
                      <option key={kota} value={kota}>
                        {kota}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">
                    Jenis Tagihan
                  </label>
                  <select
                    value={activeMaster?.id ?? ''}
                    onChange={(e) => {
                      setSelectedMasterId(e.target.value);
                      setLastSavedNo(null);
                      setFeedback(null);
                      setRemainderTargetIdx(null);
                    }}
                    className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                  >
                    {mastersInKota.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.jenisTagihan} ({m.gedung})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">
                    Tanggal Input
                  </label>
                  <input
                    type="date"
                    value={tglInput}
                    onChange={(e) => setTglInput(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-md text-slate-900 font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">
                    Bulan Tagihan
                  </label>
                  <input
                    type="text"
                    value={bulan}
                    onChange={(e) => setBulan(e.target.value)}
                    placeholder="Contoh: Juli 2026 atau Jan - Des 2026"
                    className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Nominal Pembayaran (Rp)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium text-slate-500">
                    Rp
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={numericTotal > 0 ? formatRupiah(numericTotal) : ''}
                    onChange={(e) => setNominalRaw(e.target.value)}
                    placeholder="0"
                    className="w-full h-11 pl-10 pr-4 text-base font-semibold font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                  />
                </div>
              </div>
            </div>

            {/* Kolom Kanan: Data Otomatis dari Master */}
            <div className="lg:col-span-6 bg-slate-50 border border-slate-200 rounded-md p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <span className="text-xs font-semibold text-slate-700">
                  Data Pelanggan Otomatis (Master)
                </span>
                <span className="text-xs text-slate-500 font-mono">
                  Kode: {activeMaster?.kode ?? '-'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div>
                  <div className="text-xs text-slate-500">No ID / ID Pelanggan</div>
                  <div className="font-mono font-medium text-slate-900 tabular-nums mt-0.5">
                    {activeMaster?.noId || '-'}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Nama ID</div>
                  <div className="font-medium text-slate-900 mt-0.5">
                    {activeMaster?.namaId || '-'}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Gedung / Lokasi</div>
                  <div className="text-slate-800 mt-0.5">{activeMaster?.gedung || '-'}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Jumlah Perusahaan</div>
                  <div className="font-mono text-slate-800 tabular-nums mt-0.5">
                    {activeMaster?.allocations.length ?? 0} perusahaan
                  </div>
                </div>
              </div>

              <div className="text-sm pt-1">
                <div className="text-xs text-slate-500">Alamat</div>
                <div className="text-slate-800 mt-0.5 leading-relaxed">
                  {activeMaster?.alamat || '-'}
                </div>
              </div>
            </div>
          </div>

          {feedback && (
            <div
              className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 border rounded-md text-sm ${
                feedback.type === 'error'
                  ? 'bg-red-50 border-red-200 text-red-900'
                  : 'bg-blue-50 border-blue-200 text-blue-900'
              }`}
            >
              <span>{feedback.text}</span>
              {lastSavedRecord && feedback.type === 'info' && (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenMemo(lastSavedRecord.no)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-blue-300 text-blue-800 rounded hover:bg-blue-100 transition-colors whitespace-nowrap"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    Buka Memo
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenKwitansi(lastSavedRecord.no)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-blue-700 text-white rounded hover:bg-blue-800 transition-colors whitespace-nowrap"
                  >
                    <Receipt className="w-3.5 h-3.5" />
                    Buka Kwitansi
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              Batal
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 transition-colors whitespace-nowrap"
            >
              <Save className="w-4 h-4" />
              Simpan Nota
            </button>
          </div>
        </form>
      </section>

      {/* Tabel Verifikasi & Edit Pembagian Langsung di Bawah Form (Gambar 6) */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Pratinjau Pembebanan Perusahaan (Dapat Diedit / Dibulatkan)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {activeMaster
                ? `${activeMaster.kota} · ${activeMaster.jenisTagihan} · ${activeMaster.gedung}`
                : 'Pilih kota dan jenis tagihan di atas'}
              {isManualMode && ' · Diedit Manual'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {previewPembagian.length > 0 && (
              <div className="flex items-center gap-2">
                <label className="text-xs text-slate-600 whitespace-nowrap">
                  Otomatis Sisa ke:
                </label>
                <select
                  value={remainderTargetIdx === null ? '' : String(remainderTargetIdx)}
                  onChange={(e) =>
                    handleSetRemainderTarget(
                      e.target.value === '' ? null : Number(e.target.value)
                    )
                  }
                  className="h-8 px-2.5 text-xs bg-slate-50 border border-slate-300 rounded text-slate-800 max-w-52"
                >
                  <option value="">Tidak otomatis (Edit bebas)</option>
                  {previewPembagian.map((row, idx) => (
                    <option key={`${row.perusahaan}-${idx}`} value={idx}>
                      {row.perusahaan}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {previewPembagian.length > 0 && Math.abs(totalPreviewPct - 100) >= 0.01 && (
              <button
                type="button"
                onClick={handleAdjustPercentagesTo100}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-amber-800 bg-amber-50 border border-amber-300 rounded hover:bg-amber-100 transition-colors whitespace-nowrap"
              >
                Sesuaikan % ke 100%
              </button>
            )}

            {isManualMode && (
              <button
                type="button"
                onClick={handleResetToMaster}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded hover:bg-slate-200 transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Otomatis
              </button>
            )}

            {lastSavedRecord && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onOpenMemo(lastSavedRecord.no)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 rounded hover:bg-slate-200 transition-colors whitespace-nowrap"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Memo #{lastSavedRecord.no}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenKwitansi(lastSavedRecord.no)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 rounded hover:bg-slate-200 transition-colors whitespace-nowrap"
                >
                  <Receipt className="w-3.5 h-3.5" />
                  Kwitansi #{lastSavedRecord.no}
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-4 w-12 text-center">No</th>
                <th className="py-2.5 px-4">Perkiraan No Memo</th>
                <th className="py-2.5 px-4">Nama Perusahaan</th>
                <th className="py-2.5 px-4 text-right w-32">Persentase (%)</th>
                <th className="py-2.5 px-4 text-right w-48">Nominal Pembebanan (Rp)</th>
                <th className="py-2.5 px-4 text-right w-32">Sisa Tagihan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {previewPembagian.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500 text-sm">
                    Belum ada perusahaan pembebanan untuk pilihan ini.
                  </td>
                </tr>
              ) : (
                previewPembagian.map((row, idx) => {
                  const isTarget = remainderTargetIdx === idx;
                  return (
                    <tr
                      key={`${row.perusahaan}-${idx}`}
                      className={isTarget ? 'bg-blue-50/40' : 'hover:bg-slate-50'}
                    >
                      <td className="py-2 px-4 text-center font-mono text-xs text-slate-500 tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="py-2 px-4 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {row.noMemo}
                      </td>
                      <td className="py-2 px-4 font-medium text-slate-900">
                        {row.perusahaan}
                        {isTarget && (
                          <span className="ml-2 text-xs font-normal text-blue-700">
                            · Penampung Sisa
                          </span>
                        )}
                      </td>
                      <td className="py-2 px-4 text-right">
                        <div className="relative inline-flex items-center w-24">
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={row.persentase}
                            onChange={(e) => handleRowPercentageChange(idx, e.target.value)}
                            className="w-full h-8 pl-2 pr-6 text-right text-xs font-mono tabular-nums bg-white border border-slate-300 rounded text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
                          />
                          <span className="absolute right-2 text-xs text-slate-400 pointer-events-none">
                            %
                          </span>
                        </div>
                      </td>
                      <td className="py-2 px-4 text-right">
                        <div className="relative inline-flex items-center w-40">
                          <span className="absolute left-2.5 text-xs text-slate-400 pointer-events-none">
                            Rp
                          </span>
                          <input
                            type="text"
                            inputMode="numeric"
                            disabled={numericTotal <= 0}
                            value={row.nominal > 0 ? formatRupiah(row.nominal) : '0'}
                            onChange={(e) => handleRowNominalChange(idx, e.target.value)}
                            className="w-full h-8 pl-8 pr-2.5 text-right text-sm font-mono font-semibold tabular-nums bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 disabled:bg-slate-100 disabled:text-slate-400"
                          />
                        </div>
                      </td>
                      <td className="py-2 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          disabled={numericTotal <= 0}
                          onClick={() => handleFillRemainderOnce(idx)}
                          className="px-2.5 py-1 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded hover:bg-blue-100 disabled:opacity-40 transition-colors"
                          title="Masukkan seluruh sisa selisih tagihan ke perusahaan ini"
                        >
                          Isi Sisa
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            {previewPembagian.length > 0 && (
              <tfoot>
                <tr className="bg-slate-50 border-t border-slate-300 font-semibold text-slate-900">
                  <td
                    colSpan={3}
                    className="py-2.5 px-4 text-right text-xs uppercase tracking-wide text-slate-600"
                  >
                    Total Pembebanan
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                    <div className="inline-flex items-center justify-end gap-2">
                      <span
                        className={
                          Math.abs(totalPreviewPct - 100) < 0.01
                            ? 'text-green-700'
                            : 'text-amber-700'
                        }
                      >
                        {formatPersen(totalPreviewPct)}
                      </span>
                      {Math.abs(totalPreviewPct - 100) >= 0.01 && (
                        <button
                          type="button"
                          onClick={handleAdjustPercentagesTo100}
                          className="px-2 py-0.5 text-xs font-medium text-amber-800 bg-amber-100 border border-amber-300 rounded hover:bg-amber-200 transition-colors"
                          title="Sesuaikan otomatis persentase agar total tepat 100%"
                        >
                          Pas 100%
                        </button>
                      )}
                    </div>
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-blue-700">
                    Rp {formatRupiah(totalPreviewNominal)}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                    {numericTotal > 0 ? (
                      selisihNominal === 0 ? (
                        <span className="text-green-700">Selisih: Rp 0 (Pas)</span>
                      ) : (
                        <span className="text-amber-700">
                          Selisih: {selisihNominal > 0 ? '+' : ''}
                          Rp {formatRupiah(selisihNominal)}
                        </span>
                      )
                    ) : (
                      <span className="text-slate-400">-</span>
                    )}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </section>

      {/* Riwayat Inputan Nota (Gambar 2 + Filter Gambar 6) */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Riwayat Inputan Nota Bayar</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Klik Memo atau Kwitansi pada baris transaksi untuk melihat dan mengunduh PDF.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari kota, ID, alamat..."
                className="h-9 pl-9 pr-3 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 w-48"
              />
            </div>

            <select
              value={filterKota}
              onChange={(e) => setFilterKota(e.target.value)}
              className="h-9 px-2.5 text-xs bg-white border border-slate-300 rounded-md text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="ALL">Semua Kota</option>
              {uniqueCities.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>

            <select
              value={filterBulan}
              onChange={(e) => setFilterBulan(e.target.value)}
              className="h-9 px-2.5 text-xs bg-white border border-slate-300 rounded-md text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="ALL">Semua Bulan</option>
              {availableMonths.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600">
                <th className="py-2.5 px-3 text-center w-12">No</th>
                <th className="py-2.5 px-3">Kota</th>
                <th className="py-2.5 px-3">Jenis</th>
                <th className="py-2.5 px-3">ID Pelanggan</th>
                <th className="py-2.5 px-3">Nama ID</th>
                <th className="py-2.5 px-3 max-w-xs">Alamat</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Tgl Input</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Bulan</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Total (Rp)</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Status ACC</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Dokumen & Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredInputans.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-8 text-center text-slate-500 text-sm">
                    Tidak ada data inputan yang cocok dengan filter.
                  </td>
                </tr>
              ) : (
                filteredInputans.map((item) => {
                  const isApproved = item.accStatus !== 'pending';
                  return (
                  <tr key={item.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3 text-center font-mono font-semibold text-slate-700 tabular-nums">
                      {item.no}
                    </td>
                    <td className="py-2.5 px-3 font-medium text-slate-900 whitespace-nowrap">
                      {item.kota}
                      {item.createdBy && (
                        <div className="text-[10px] font-normal text-slate-400">
                          Input: {item.createdBy}
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-slate-800 whitespace-nowrap">{item.jenis}</td>
                    <td className="py-2.5 px-3 font-mono text-slate-600 tabular-nums whitespace-nowrap">
                      {item.idPelanggan || '-'}
                    </td>
                    <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                      {item.namaId || '-'}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 max-w-xs truncate" title={item.alamat}>
                      {item.alamat}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-slate-600 tabular-nums whitespace-nowrap">
                      {formatTanggalIndo(item.tglInput, '-')}
                    </td>
                    <td className="py-2.5 px-3 text-slate-800 whitespace-nowrap">{item.bulan}</td>
                    <td className="py-2.5 px-3 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {formatRupiah(item.total)}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      {isApproved ? (
                        <div className="text-[11px] text-green-700 font-medium flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            {item.accBy ? `ACC: ${item.accBy}` : 'Disetujui'}
                          </span>
                        </div>
                      ) : (
                        <div className="text-[11px] text-amber-700 font-medium flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 shrink-0" />
                          <span>Menunggu ACC</span>
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {canApprove && onApproveInputan && (
                          <button
                            type="button"
                            onClick={() => onApproveInputan(item.id, !isApproved)}
                            className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded border transition-colors ${
                              isApproved
                                ? 'text-slate-600 bg-white border-slate-300 hover:bg-slate-100'
                                : 'text-white bg-green-700 border-green-700 hover:bg-green-800'
                            }`}
                            title={
                              isApproved
                                ? 'Batalkan persetujuan ACC'
                                : 'Setujui (ACC) nota ini'
                            }
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {isApproved ? 'Batal ACC' : 'ACC'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onOpenMemo(item.no)}
                          className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded hover:bg-blue-100 transition-colors"
                          title="Buka Memo"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          Memo
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenKwitansi(item.no)}
                          className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded hover:bg-slate-200 transition-colors"
                          title="Buka Kwitansi"
                        >
                          <Receipt className="w-3.5 h-3.5" />
                          Kwitansi
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteInputan(item.id)}
                          className="inline-flex items-center p-1 text-slate-400 hover:text-red-600 rounded transition-colors"
                          title="Hapus Inputan"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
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
    </div>
  );
};
