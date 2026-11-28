import React, { useMemo, useState } from 'react';
import { Edit2, Plus, Search, Trash2, X } from 'lucide-react';
import type { AppSettings, CompanyAllocation, MasterUtility } from '../types';
import { formatPersen, formatRupiah } from '../utils/formatters';

interface MasterPembebananViewProps {
  masters: MasterUtility[];
  settings: AppSettings;
  onSaveMaster: (master: MasterUtility) => void;
  onDeleteMaster: (id: string) => void;
  onUpdateSettings: (next: AppSettings) => void;
}

function emptyMaster(): MasterUtility {
  return {
    id: `m-${Date.now()}`,
    kota: '',
    kode: '',
    jenisTagihan: '',
    gedung: '',
    alamat: '',
    namaId: '',
    noId: '',
    allocations: [
      { id: `a-${Date.now()}-1`, perusahaan: '', persentase: 100, nominalRef: 0 },
    ],
  };
}

export const MasterPembebananView: React.FC<MasterPembebananViewProps> = ({
  masters,
  settings,
  onSaveMaster,
  onDeleteMaster,
  onUpdateSettings,
}) => {
  const [search, setSearch] = useState('');
  const [filterKota, setFilterKota] = useState('ALL');
  const [editing, setEditing] = useState<MasterUtility | null>(null);
  const [showCounterModal, setShowCounterModal] = useState(false);

  const uniqueCities = useMemo(
    () => Array.from(new Set(masters.map((m) => m.kota))).sort((a, b) => a.localeCompare(b)),
    [masters]
  );

  const uniqueKodes = useMemo(
    () => Array.from(new Set(masters.map((m) => m.kode))).sort((a, b) => a.localeCompare(b)),
    [masters]
  );

  const filteredMasters = useMemo(() => {
    const q = search.trim().toLowerCase();
    return masters.filter((m) => {
      if (filterKota !== 'ALL' && m.kota !== filterKota) return false;
      if (!q) return true;
      return (
        m.kota.toLowerCase().includes(q) ||
        m.jenisTagihan.toLowerCase().includes(q) ||
        m.gedung.toLowerCase().includes(q) ||
        m.namaId.toLowerCase().includes(q) ||
        m.noId.toLowerCase().includes(q) ||
        m.alamat.toLowerCase().includes(q) ||
        m.allocations.some((a) => a.perusahaan.toLowerCase().includes(q))
      );
    });
  }, [masters, filterKota, search]);

  const handleOpenEdit = (master: MasterUtility) => {
    setEditing({
      ...master,
      allocations: master.allocations.map((a) => ({ ...a })),
    });
  };

  const handleUpdateAlloc = (idx: number, patch: Partial<CompanyAllocation>) => {
    if (!editing) return;
    const next = editing.allocations.map((a, i) => (i === idx ? { ...a, ...patch } : a));
    setEditing({ ...editing, allocations: next });
  };

  const handleAddAllocRow = () => {
    if (!editing) return;
    setEditing({
      ...editing,
      allocations: [
        ...editing.allocations,
        {
          id: `a-${Date.now()}-${editing.allocations.length}`,
          perusahaan: '',
          persentase: 0,
          nominalRef: 0,
        },
      ],
    });
  };

  const handleRemoveAllocRow = (idx: number) => {
    if (!editing) return;
    setEditing({
      ...editing,
      allocations: editing.allocations.filter((_, i) => i !== idx),
    });
  };

  const handleNormalize100 = () => {
    if (!editing || editing.allocations.length === 0) return;
    const sum = editing.allocations.reduce((acc, a) => acc + (Number(a.persentase) || 0), 0);
    if (sum <= 0) {
      const equal = Number((100 / editing.allocations.length).toFixed(2));
      setEditing({
        ...editing,
        allocations: editing.allocations.map((a) => ({ ...a, persentase: equal })),
      });
      return;
    }
    const normalized = editing.allocations.map((a) => ({
      ...a,
      persentase: Number((((Number(a.persentase) || 0) / sum) * 100).toFixed(2)),
    }));
    setEditing({ ...editing, allocations: normalized });
  };

  const editingTotalPct = useMemo(
    () =>
      editing
        ? editing.allocations.reduce((acc, a) => acc + (Number(a.persentase) || 0), 0)
        : 0,
    [editing]
  );

  const handleSaveModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const cleanedAllocs = editing.allocations.filter((a) => a.perusahaan.trim() !== '');
    if (!editing.kota.trim() || !editing.jenisTagihan.trim() || cleanedAllocs.length === 0) {
      return;
    }
    onSaveMaster({
      ...editing,
      kota: editing.kota.trim(),
      kode: (editing.kode || editing.kota).trim(),
      jenisTagihan: editing.jenisTagihan.trim(),
      gedung: editing.gedung.trim(),
      alamat: editing.alamat.trim(),
      namaId: editing.namaId.trim(),
      noId: editing.noId.trim(),
      allocations: cleanedAllocs,
    });
    setEditing(null);
  };

  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Master Data Pembebanan Perusahaan (Master PT)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Daftar lokasi utilitas, nomor ID pelanggan, dan persentase beban masing-masing perusahaan.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowCounterModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap"
            >
              Atur Urutan No Memo
            </button>
            <button
              type="button"
              onClick={() => setEditing(emptyMaster())}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Tambah Master Utilitas
            </button>
          </div>
        </div>

        <div className="px-4 sm:px-6 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
            <div className="relative w-full sm:w-auto">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari kota, jenis, ID, perusahaan..."
                className="h-9 pl-9 pr-3 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 w-full sm:w-64"
              />
            </div>

            <select
              value={filterKota}
              onChange={(e) => setFilterKota(e.target.value)}
              className="h-9 px-2.5 text-xs bg-white border border-slate-300 rounded-md text-slate-700 w-full sm:w-auto"
            >
              <option value="ALL">Semua Kota ({uniqueCities.length})</option>
              {uniqueCities.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </div>

          <span className="text-xs font-mono text-slate-600 tabular-nums">
            {filteredMasters.length} master utilitas
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600">
                <th className="py-2.5 px-3">Kota</th>
                <th className="py-2.5 px-3">Jenis Tagihan</th>
                <th className="py-2.5 px-3">Gedung</th>
                <th className="py-2.5 px-3 max-w-xs">Alamat</th>
                <th className="py-2.5 px-3">Nama ID / No ID</th>
                <th className="py-2.5 px-3">Perusahaan</th>
                <th className="py-2.5 px-3 text-right">Persentase</th>
                <th className="py-2.5 px-3 text-right">Nominal Ref</th>
                <th className="py-2.5 px-3 text-right w-20">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredMasters.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-500 text-sm">
                    Tidak ada master pembebanan yang cocok.
                  </td>
                </tr>
              ) : (
                filteredMasters.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50 align-top">
                    <td className="py-3 px-3 font-semibold text-slate-900 whitespace-nowrap">
                      {m.kota}
                    </td>
                    <td className="py-3 px-3 text-slate-800 whitespace-nowrap">
                      {m.jenisTagihan}
                    </td>
                    <td className="py-3 px-3 text-slate-700 whitespace-nowrap">{m.gedung}</td>
                    <td className="py-3 px-3 text-slate-600 max-w-xs">{m.alamat}</td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="text-slate-900">{m.namaId || '-'}</div>
                      <div className="font-mono text-slate-500 tabular-nums">{m.noId || '-'}</div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="space-y-1">
                        {m.allocations.map((a) => (
                          <div key={a.id} className="text-slate-800 whitespace-nowrap">
                            {a.perusahaan}
                          </div>
                        ))}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">
                      <div className="space-y-1">
                        {m.allocations.map((a) => (
                          <div key={a.id} className="text-slate-800">
                            {formatPersen(a.persentase)}
                          </div>
                        ))}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">
                      <div className="space-y-1">
                        {m.allocations.map((a) => (
                          <div key={a.id} className="text-slate-600">
                            {formatRupiah(a.nominalRef)}
                          </div>
                        ))}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(m)}
                          className="p-1.5 text-slate-600 hover:text-blue-700 hover:bg-blue-50 rounded"
                          title="Edit Master"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteMaster(m.id)}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded"
                          title="Hapus Master"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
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

      {/* Modal Edit / Tambah Master */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-lg max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                {masters.some((m) => m.id === editing.id)
                  ? 'Edit Master Pembebanan'
                  : 'Tambah Master Utilitas Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveModal} className="overflow-y-auto p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Kota *</label>
                  <input
                    type="text"
                    required
                    value={editing.kota}
                    onChange={(e) => setEditing({ ...editing, kota: e.target.value })}
                    className="w-full h-9 px-3 text-sm border border-slate-300 rounded-md"
                    placeholder="Contoh: Surabaya"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Kode (Untuk No Memo) *
                  </label>
                  <input
                    type="text"
                    required
                    value={editing.kode}
                    onChange={(e) => setEditing({ ...editing, kode: e.target.value })}
                    className="w-full h-9 px-3 text-sm border border-slate-300 rounded-md"
                    placeholder="Contoh: Surabaya"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Jenis Tagihan *
                  </label>
                  <input
                    type="text"
                    required
                    value={editing.jenisTagihan}
                    onChange={(e) => setEditing({ ...editing, jenisTagihan: e.target.value })}
                    className="w-full h-9 px-3 text-sm border border-slate-300 rounded-md"
                    placeholder="Listrik / PDAM / Internet"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Gedung</label>
                  <input
                    type="text"
                    value={editing.gedung}
                    onChange={(e) => setEditing({ ...editing, gedung: e.target.value })}
                    className="w-full h-9 px-3 text-sm border border-slate-300 rounded-md"
                    placeholder="Cab. Surabaya"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Nama ID</label>
                  <input
                    type="text"
                    value={editing.namaId}
                    onChange={(e) => setEditing({ ...editing, namaId: e.target.value })}
                    className="w-full h-9 px-3 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    No ID / ID Pelanggan
                  </label>
                  <input
                    type="text"
                    value={editing.noId}
                    onChange={(e) => setEditing({ ...editing, noId: e.target.value })}
                    className="w-full h-9 px-3 text-sm font-mono border border-slate-300 rounded-md"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Alamat</label>
                <textarea
                  rows={2}
                  value={editing.alamat}
                  onChange={(e) => setEditing({ ...editing, alamat: e.target.value })}
                  className="w-full p-2.5 text-sm border border-slate-300 rounded-md"
                />
              </div>

              <div className="border-t border-slate-200 pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900">
                      Pembebanan Perusahaan
                    </h4>
                    <p className="text-xs text-slate-500">
                      Total saat ini:{' '}
                      <span
                        className={`font-mono font-semibold ${
                          Math.abs(editingTotalPct - 100) < 0.1
                            ? 'text-green-700'
                            : 'text-amber-700'
                        }`}
                      >
                        {formatPersen(editingTotalPct)}
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleNormalize100}
                      className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 rounded hover:bg-slate-200"
                    >
                      Normalisasi ke 100%
                    </button>
                    <button
                      type="button"
                      onClick={handleAddAllocRow}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 rounded hover:bg-blue-100"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Tambah PT
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  {editing.allocations.map((alloc, idx) => (
                    <div key={alloc.id} className="grid grid-cols-12 gap-2 items-center">
                      <div className="col-span-6">
                        <input
                          type="text"
                          required
                          value={alloc.perusahaan}
                          onChange={(e) =>
                            handleUpdateAlloc(idx, { perusahaan: e.target.value })
                          }
                          placeholder="Nama Perusahaan (PT / CV)"
                          className="w-full h-9 px-2.5 text-xs border border-slate-300 rounded-md"
                        />
                      </div>
                      <div className="col-span-2">
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={alloc.persentase}
                          onChange={(e) =>
                            handleUpdateAlloc(idx, {
                              persentase: parseFloat(e.target.value) || 0,
                            })
                          }
                          placeholder="%"
                          className="w-full h-9 px-2.5 text-xs font-mono text-right border border-slate-300 rounded-md"
                        />
                      </div>
                      <div className="col-span-3">
                        <input
                          type="number"
                          min="0"
                          value={alloc.nominalRef}
                          onChange={(e) =>
                            handleUpdateAlloc(idx, {
                              nominalRef: parseInt(e.target.value, 10) || 0,
                            })
                          }
                          placeholder="Nominal Ref"
                          className="w-full h-9 px-2.5 text-xs font-mono text-right border border-slate-300 rounded-md"
                        />
                      </div>
                      <div className="col-span-1 text-right">
                        <button
                          type="button"
                          onClick={() => handleRemoveAllocRow(idx)}
                          disabled={editing.allocations.length <= 1}
                          className="p-1.5 text-slate-400 hover:text-red-600 disabled:opacity-30"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800"
                >
                  Simpan Master
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Pengaturan Urutan No Memo */}
      {showCounterModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-lg max-w-md w-full overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">
                Urutan Terakhir No Memo per Kode
              </h3>
              <button
                type="button"
                onClick={() => setShowCounterModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 max-h-[70vh] overflow-y-auto">
              <p className="text-xs text-slate-500">
                Nomor memo berikutnya akan otomatis melanjutkan dari angka terakhir di bawah ini.
              </p>
              {uniqueKodes.map((kode) => (
                <div key={kode} className="flex items-center justify-between gap-4">
                  <span className="text-sm font-medium text-slate-800">{kode}</span>
                  <input
                    type="number"
                    min="0"
                    value={settings.memoCounters[kode] ?? 0}
                    onChange={(e) =>
                      onUpdateSettings({
                        ...settings,
                        memoCounters: {
                          ...settings.memoCounters,
                          [kode]: Math.max(0, parseInt(e.target.value, 10) || 0),
                        },
                      })
                    }
                    className="w-24 h-8 px-2.5 text-sm font-mono text-right border border-slate-300 rounded-md"
                  />
                </div>
              ))}
            </div>
            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                type="button"
                onClick={() => setShowCounterModal(false)}
                className="px-4 py-1.5 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800"
              >
                Selesai
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
