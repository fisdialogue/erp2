import React, { useMemo, useState } from 'react';
import {
  Building2,
  Check,
  Download,
  FileSignature,
  Pencil,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type {
  SuratTugasCompany,
  SuratTugasDatabase,
  SuratTugasMember,
  SuratTugasPerson,
  SuratTugasRecord,
  UserAccount,
} from '../types';
import {
  formatNoSuratTugas,
  formatTanggalSuratTugas,
  SEED_SURAT_TUGAS_DATABASE,
} from '../data/suratTugasSeed';
import { downloadSuratTugasPdf } from '../utils/pdfExport';

interface SuratTugasViewProps {
  suratTugas?: SuratTugasDatabase;
  currentUser?: UserAccount;
  usersList?: UserAccount[];
  onSaveSuratTugas: (next: SuratTugasDatabase) => void;
}

type SuratTugasTab = 'input' | 'cetak' | 'master';

const KEPERLUAN_SUGGESTIONS = [
  'Cash Opname & Materai',
  'Cash Opname, Materai, Pemeriksaan Voucher',
  'Cash Opname, Materai, Pemeriksaan Voucher, Opname Hutang',
  'Pengecekan Voucher',
  'Pemeriksaan Daftar Tagihan',
  'Penyelesaian Audit',
  'Opname Nota Piutang dan Daftar Tagihan',
  'Cash Opname dan Pengecekan Alokasi',
];

export const SuratTugasView: React.FC<SuratTugasViewProps> = ({
  suratTugas,
  currentUser,
  usersList = [],
  onSaveSuratTugas,
}) => {
  const stDb: SuratTugasDatabase =
    suratTugas && suratTugas.companies && suratTugas.personnel
      ? suratTugas
      : SEED_SURAT_TUGAS_DATABASE;

  const [subTab, setSubTab] = useState<SuratTugasTab>('input');
  const [selectedPrintNo, setSelectedPrintNo] = useState<number>(
    stDb.records[0]?.no ?? 2
  );

  // Merge Master User Surat Tugas with Admin User accounts if any new employee was added in Admin
  const combinedPersonnel = useMemo<SuratTugasPerson[]>(() => {
    const map = new Map<string, SuratTugasPerson>();
    stDb.personnel.forEach((p) => {
      map.set(p.nama.toLowerCase(), p);
    });
    usersList.forEach((u) => {
      if (!u.active || u.role === 'admin') return;
      const key = u.nama.toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          id: u.id,
          nama: u.nama,
          nik: u.nik,
          jabatan: u.jabatan,
          isSigner: u.role === 'manager' || u.role === 'spv',
        });
      }
    });
    return Array.from(map.values());
  }, [stDb.personnel, usersList]);

  const signerOptions = useMemo(() => {
    const signers = combinedPersonnel.filter(
      (p) =>
        p.isSigner ||
        p.jabatan.toLowerCase().includes('manager') ||
        p.jabatan.toLowerCase().includes('spv') ||
        p.jabatan.toLowerCase().includes('supervisor')
    );
    return signers.length > 0 ? signers : combinedPersonnel;
  }, [combinedPersonnel]);

  // Form Input State (Gambar 1)
  const nextAutoNo = useMemo(
    () => stDb.records.reduce((m, r) => Math.max(m, r.no), 0) + 1,
    [stDb.records]
  );
  const nextAutoCounter = Math.max(
    stDb.lastCounter || 110,
    ...stDb.records.map((r) => {
      const lastPart = r.noSurat.split('/').pop() || '0';
      const parsed = parseInt(lastPart, 10);
      return isNaN(parsed) ? 0 : parsed;
    })
  ) + 1;

  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const [editingRecordId, setEditingRecordId] = useState<string | null>(null);
  const [formPerusahaanKode, setFormPerusahaanKode] = useState<string>(
    stDb.companies[0]?.kode || 'TPN'
  );
  const [formKeperluan, setFormKeperluan] = useState('');
  const [formDepartement, setFormDepartement] = useState('Finance Support');
  const [formTanggal, setFormTanggal] = useState(todayIso);
  const [formNoSuratCustom, setFormNoSuratCustom] = useState('');
  const [formNama1Id, setFormNama1Id] = useState<string>(
    combinedPersonnel[1]?.id || combinedPersonnel[0]?.id || ''
  );
  const [formNama2Id, setFormNama2Id] = useState<string>('');
  const [formNama3Id, setFormNama3Id] = useState<string>('');
  const [formAtasanId, setFormAtasanId] = useState<string>(
    signerOptions[0]?.id || ''
  );
  const [formFeedback, setFormFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
    savedNo?: number;
  } | null>(null);

  // History Table Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPerusahaan, setFilterPerusahaan] = useState('ALL');

  // Master Perusahaan Modal / State (Gambar 7)
  const [compModalOpen, setCompModalOpen] = useState(false);
  const [editingComp, setEditingComp] = useState<SuratTugasCompany | null>(null);
  const [compNama, setCompNama] = useState('');
  const [compKode, setCompKode] = useState('');
  const [compSearch, setCompSearch] = useState('');

  // Master User Modal / State (Gambar 6)
  const [personModalOpen, setPersonModalOpen] = useState(false);
  const [editingPerson, setEditingPerson] = useState<SuratTugasPerson | null>(null);
  const [personNama, setPersonNama] = useState('');
  const [personNik, setPersonNik] = useState('');
  const [personJabatan, setPersonJabatan] = useState('Staff Finance Support');
  const [personIsSigner, setPersonIsSigner] = useState(false);

  const selectedPerson1 = useMemo(
    () => combinedPersonnel.find((p) => p.id === formNama1Id) || null,
    [combinedPersonnel, formNama1Id]
  );
  const selectedPerson2 = useMemo(
    () => combinedPersonnel.find((p) => p.id === formNama2Id) || null,
    [combinedPersonnel, formNama2Id]
  );
  const selectedPerson3 = useMemo(
    () => combinedPersonnel.find((p) => p.id === formNama3Id) || null,
    [combinedPersonnel, formNama3Id]
  );
  const selectedAtasan = useMemo(
    () =>
      signerOptions.find((p) => p.id === formAtasanId) ||
      signerOptions[0] ||
      combinedPersonnel[0] ||
      null,
    [signerOptions, formAtasanId, combinedPersonnel]
  );

  const autoNoSuratPreview = useMemo(() => {
    const deptPrefix = formDepartement.toLowerCase().includes('marketing')
      ? 'MKT'
      : 'FIS';
    return formatNoSuratTugas(nextAutoCounter, formTanggal, deptPrefix);
  }, [nextAutoCounter, formTanggal, formDepartement]);

  const resetForm = () => {
    setEditingRecordId(null);
    setFormPerusahaanKode(stDb.companies[0]?.kode || 'TPN');
    setFormKeperluan('');
    setFormDepartement('Finance Support');
    setFormTanggal(todayIso);
    setFormNoSuratCustom('');
    setFormNama1Id(combinedPersonnel[1]?.id || combinedPersonnel[0]?.id || '');
    setFormNama2Id('');
    setFormNama3Id('');
    setFormAtasanId(signerOptions[0]?.id || '');
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    setFormFeedback(null);

    const comp = stDb.companies.find((c) => c.kode === formPerusahaanKode);
    if (!comp) {
      setFormFeedback({ type: 'err', text: 'Pilih perusahaan tujuan terlebih dahulu.' });
      return;
    }
    if (!formKeperluan.trim()) {
      setFormFeedback({ type: 'err', text: 'Isi keperluan kunjungan terlebih dahulu.' });
      return;
    }
    if (!selectedPerson1) {
      setFormFeedback({ type: 'err', text: 'Pilih minimal Nama 1 yang bertugas.' });
      return;
    }

    const members: SuratTugasMember[] = [selectedPerson1, selectedPerson2, selectedPerson3]
      .filter((p): p is SuratTugasPerson => Boolean(p))
      .map((p) => ({
        personId: p.id,
        nama: p.nama,
        nik: p.nik,
        jabatan: p.jabatan,
      }));

    if (editingRecordId) {
      const existing = stDb.records.find((r) => r.id === editingRecordId);
      if (!existing) return;
      const updated: SuratTugasRecord = {
        ...existing,
        perusahaanKode: comp.kode,
        perusahaanNama: comp.nama,
        noSurat: formNoSuratCustom.trim() || existing.noSurat,
        keperluan: formKeperluan.trim(),
        departement: formDepartement.trim() || 'Finance Support',
        members,
        tanggal: formTanggal,
        atasanNama: selectedAtasan?.nama || 'Susy Ferawaty',
        atasanJabatan: selectedAtasan?.jabatan || 'Manager Finance Support',
      };
      onSaveSuratTugas({
        ...stDb,
        records: stDb.records.map((r) => (r.id === editingRecordId ? updated : r)),
      });
      setSelectedPrintNo(updated.no);
      setFormFeedback({
        type: 'ok',
        text: `Surat Tugas #${updated.no} (${updated.noSurat}) berhasil diperbarui.`,
        savedNo: updated.no,
      });
      resetForm();
      return;
    }

    const noSuratFinal = formNoSuratCustom.trim() || autoNoSuratPreview;
    const newRecord: SuratTugasRecord = {
      id: `st-${Date.now()}`,
      no: nextAutoNo,
      perusahaanKode: comp.kode,
      perusahaanNama: comp.nama,
      noSurat: noSuratFinal,
      keperluan: formKeperluan.trim(),
      departement: formDepartement.trim() || 'Finance Support',
      members,
      tanggal: formTanggal,
      atasanNama: selectedAtasan?.nama || 'Susy Ferawaty',
      atasanJabatan: selectedAtasan?.jabatan || 'Manager Finance Support',
      createdBy: currentUser?.nama,
    };

    onSaveSuratTugas({
      ...stDb,
      records: [...stDb.records, newRecord],
      lastCounter: nextAutoCounter,
    });
    setSelectedPrintNo(newRecord.no);
    setFormFeedback({
      type: 'ok',
      text: `Surat Tugas #${newRecord.no} (${newRecord.noSurat}) untuk ${comp.nama} berhasil disimpan.`,
      savedNo: newRecord.no,
    });
    resetForm();
  };

  const handleEditRecord = (rec: SuratTugasRecord) => {
    setEditingRecordId(rec.id);
    setFormPerusahaanKode(rec.perusahaanKode);
    setFormKeperluan(rec.keperluan);
    setFormDepartement(rec.departement);
    setFormTanggal(rec.tanggal);
    setFormNoSuratCustom(rec.noSurat);
    const findId = (mem?: SuratTugasMember) => {
      if (!mem) return '';
      const match =
        combinedPersonnel.find((p) => p.id === mem.personId) ||
        combinedPersonnel.find((p) => p.nama === mem.nama);
      return match?.id || '';
    };
    setFormNama1Id(findId(rec.members[0]));
    setFormNama2Id(findId(rec.members[1]));
    setFormNama3Id(findId(rec.members[2]));
    const atasanMatch = signerOptions.find((s) => s.nama === rec.atasanNama);
    setFormAtasanId(atasanMatch?.id || signerOptions[0]?.id || '');
    setFormFeedback(null);
    setSubTab('input');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteRecord = (id: string) => {
    const nextRecords = stDb.records.filter((r) => r.id !== id);
    onSaveSuratTugas({ ...stDb, records: nextRecords });
  };

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...stDb.records]
      .sort((a, b) => b.no - a.no)
      .filter((r) => {
        if (filterPerusahaan !== 'ALL' && r.perusahaanKode !== filterPerusahaan) {
          return false;
        }
        if (!q) return true;
        return (
          String(r.no).includes(q) ||
          r.perusahaanKode.toLowerCase().includes(q) ||
          r.perusahaanNama.toLowerCase().includes(q) ||
          r.noSurat.toLowerCase().includes(q) ||
          r.keperluan.toLowerCase().includes(q) ||
          r.members.some((m) => m.nama.toLowerCase().includes(q) || m.nik.includes(q))
        );
      });
  }, [stDb.records, searchQuery, filterPerusahaan]);

  const sortedRecordsAsc = useMemo(
    () => [...stDb.records].sort((a, b) => a.no - b.no),
    [stDb.records]
  );

  const activePrintRecord = useMemo(
    () =>
      stDb.records.find((r) => r.no === selectedPrintNo) ||
      sortedRecordsAsc[sortedRecordsAsc.length - 1] ||
      null,
    [stDb.records, selectedPrintNo, sortedRecordsAsc]
  );

  // Quick change TTD right inside Cetak Surat
  const handleQuickChangeSigner = (rec: SuratTugasRecord, signerId: string) => {
    const signer = signerOptions.find((s) => s.id === signerId);
    if (!signer) return;
    const nextRecords = stDb.records.map((r) =>
      r.id === rec.id
        ? { ...r, atasanNama: signer.nama, atasanJabatan: signer.jabatan }
        : r
    );
    onSaveSuratTugas({ ...stDb, records: nextRecords });
  };

  // Master Perusahaan handlers (Gambar 7)
  const openAddCompModal = () => {
    setEditingComp(null);
    setCompNama('');
    setCompKode('');
    setCompModalOpen(true);
  };

  const openEditCompModal = (c: SuratTugasCompany) => {
    setEditingComp(c);
    setCompNama(c.nama);
    setCompKode(c.kode);
    setCompModalOpen(true);
  };

  const handleSaveCompany = (e: React.FormEvent) => {
    e.preventDefault();
    const nama = compNama.trim();
    const kode = compKode.trim();
    if (!nama || !kode) return;

    const nextCompanies = editingComp
      ? stDb.companies.map((c) =>
          c.id === editingComp.id ? { ...c, nama, kode } : c
        )
      : [
          ...stDb.companies,
          { id: `stc-${Date.now()}`, nama, kode },
        ];
    onSaveSuratTugas({ ...stDb, companies: nextCompanies });
    setCompModalOpen(false);
  };

  const handleDeleteCompany = (id: string) => {
    if (stDb.companies.length <= 1) return;
    onSaveSuratTugas({
      ...stDb,
      companies: stDb.companies.filter((c) => c.id !== id),
    });
  };

  // Master User handlers (Gambar 6)
  const openAddPersonModal = () => {
    setEditingPerson(null);
    setPersonNama('');
    setPersonNik('');
    setPersonJabatan('Staff Finance Support');
    setPersonIsSigner(false);
    setPersonModalOpen(true);
  };

  const openEditPersonModal = (p: SuratTugasPerson) => {
    setEditingPerson(p);
    setPersonNama(p.nama);
    setPersonNik(p.nik);
    setPersonJabatan(p.jabatan);
    setPersonIsSigner(Boolean(p.isSigner));
    setPersonModalOpen(true);
  };

  const handleSavePerson = (e: React.FormEvent) => {
    e.preventDefault();
    const nama = personNama.trim();
    const nik = personNik.trim();
    const jabatan = personJabatan.trim();
    if (!nama || !jabatan) return;

    const nextPersonnel = editingPerson
      ? stDb.personnel.map((p) =>
          p.id === editingPerson.id
            ? { ...p, nama, nik, jabatan, isSigner: personIsSigner }
            : p
        )
      : [
          ...stDb.personnel,
          {
            id: `stp-${Date.now()}`,
            nama,
            nik,
            jabatan,
            isSigner: personIsSigner,
          },
        ];
    onSaveSuratTugas({ ...stDb, personnel: nextPersonnel });
    setPersonModalOpen(false);
  };

  const handleDeletePerson = (id: string) => {
    if (stDb.personnel.length <= 1) return;
    onSaveSuratTugas({
      ...stDb,
      personnel: stDb.personnel.filter((p) => p.id !== id),
    });
  };

  const filteredMasterCompanies = useMemo(() => {
    const q = compSearch.trim().toLowerCase();
    if (!q) return stDb.companies;
    return stDb.companies.filter(
      (c) => c.nama.toLowerCase().includes(q) || c.kode.toLowerCase().includes(q)
    );
  }, [stDb.companies, compSearch]);

  return (
    <div className="space-y-6">
      {/* Sub-navigation matching Gambar 3/4/5 tabs: Input Data | Cetak Surat | Master */}
      <section className="no-print bg-white border border-slate-200 rounded-lg p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto scrollbar-none pb-0.5 flex-nowrap sm:flex-wrap">
          {(
            [
              { id: 'input', label: 'Input Data & Daftar Surat', icon: FileSignature },
              { id: 'cetak', label: 'Cetak Surat Tugas', icon: Printer },
              { id: 'master', label: 'Master User & Perusahaan', icon: Building2 },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 min-h-[38px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-blue-700 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        <div className="text-xs text-slate-500 font-mono tabular-nums">
          {stDb.records.length} Surat · {stDb.companies.length} Perusahaan ·{' '}
          {combinedPersonnel.length} Karyawan
        </div>
      </section>

      {/* TAB 1: INPUT DATA (Gambar 1) + TABEL RIWAYAT DI BAWAHNYA (Gambar 2) */}
      {subTab === 'input' && (
        <div className="space-y-6">
          <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="bg-blue-700 text-white px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-2 sm:gap-4">
              <div>
                <h2 className="text-base font-semibold tracking-tight">
                  {editingRecordId
                    ? 'Edit Data Surat Tugas'
                    : 'Form Input Surat Tugas'}
                </h2>
                <p className="text-xs text-blue-100">
                  Pilih perusahaan tujuan, keperluan, 1–3 nama petugas (NIK & Jabatan terisi otomatis), serta penandatangan TTD.
                </p>
              </div>
              <div className="text-left sm:text-right font-mono text-xs text-blue-100 tabular-nums">
                No: #{editingRecordId
                  ? stDb.records.find((r) => r.id === editingRecordId)?.no
                  : nextAutoNo}{' '}
                · Biarkan No otomatis
              </div>
            </div>

            <form onSubmit={handleSaveForm} className="p-4 sm:p-6 space-y-5">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* Kiri: Data Surat & Tujuan (Gambar 1) */}
                <div className="lg:col-span-6 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        No (Otomatis)
                      </label>
                      <input
                        type="text"
                        readOnly
                        value={
                          editingRecordId
                            ? stDb.records.find((r) => r.id === editingRecordId)?.no || ''
                            : nextAutoNo
                        }
                        className="w-full h-9 px-3 text-sm font-mono font-semibold bg-slate-100 border border-slate-300 rounded-md text-slate-700 cursor-not-allowed"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        No Surat (Otomatis / Bisa Disesuaikan)
                      </label>
                      <input
                        type="text"
                        value={formNoSuratCustom}
                        onChange={(e) => setFormNoSuratCustom(e.target.value)}
                        placeholder={autoNoSuratPreview}
                        className="w-full h-9 px-3 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Perusahaan Tujuan
                      </label>
                      <select
                        value={formPerusahaanKode}
                        onChange={(e) => setFormPerusahaanKode(e.target.value)}
                        className="w-full h-9 px-2.5 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                        required
                      >
                        {stDb.companies.map((c) => (
                          <option key={c.id} value={c.kode}>
                            {c.kode} — {c.nama}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Tanggal Surat
                      </label>
                      <input
                        type="date"
                        value={formTanggal}
                        onChange={(e) => setFormTanggal(e.target.value)}
                        className="w-full h-9 px-3 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Keperluan Kunjungan
                    </label>
                    <input
                      type="text"
                      value={formKeperluan}
                      onChange={(e) => setFormKeperluan(e.target.value)}
                      list="st-keperluan-list"
                      placeholder="Contoh: Cash Opname, Materai, Pemeriksaan Voucher"
                      className="w-full h-9 px-3 text-sm bg-amber-50/40 border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      required
                    />
                    <datalist id="st-keperluan-list">
                      {KEPERLUAN_SUGGESTIONS.map((k) => (
                        <option key={k} value={k} />
                      ))}
                    </datalist>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Departement
                      </label>
                      <input
                        type="text"
                        value={formDepartement}
                        onChange={(e) => setFormDepartement(e.target.value)}
                        placeholder="Finance Support"
                        className="w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Penandatangan (TTD Manager / SPV)
                      </label>
                      <select
                        value={selectedAtasan?.id || ''}
                        onChange={(e) => setFormAtasanId(e.target.value)}
                        className="w-full h-9 px-2.5 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      >
                        {signerOptions.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.nama} ({s.jabatan})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Kanan: 3 Pilihan Nama Petugas (NIK & Jabatan Otomatis) */}
                <div className="lg:col-span-6 bg-slate-50 border border-slate-200 rounded-md p-4 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <span className="text-xs font-semibold text-slate-800">
                      Anggota Tim Kunjungan (Maks. 3 Orang)
                    </span>
                    <span className="text-[11px] text-slate-500">
                      NIK & Jabatan terisi otomatis
                    </span>
                  </div>

                  {/* Nama 1 */}
                  <div className="bg-white border border-slate-200 rounded p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-semibold text-slate-700 w-16 shrink-0">
                        Nama 1 *
                      </label>
                      <select
                        value={formNama1Id}
                        onChange={(e) => setFormNama1Id(e.target.value)}
                        className="flex-1 h-9 px-2.5 text-xs font-medium bg-white border border-slate-300 rounded text-slate-900"
                        required
                      >
                        <option value="">-- Pilih Karyawan 1 --</option>
                        {combinedPersonnel.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.nama}
                          </option>
                        ))}
                      </select>
                    </div>
                    {selectedPerson1 && (
                      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] text-slate-600 pl-0 sm:pl-18">
                        <span className="font-mono">
                          NIK: <strong className="text-slate-900">{selectedPerson1.nik || '-'}</strong>
                        </span>
                        <span>
                          Jabatan: <strong className="text-slate-900">{selectedPerson1.jabatan}</strong>
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Nama 2 */}
                  <div className="bg-white border border-slate-200 rounded p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-medium text-slate-600 w-16 shrink-0">
                        Nama 2
                      </label>
                      <select
                        value={formNama2Id}
                        onChange={(e) => setFormNama2Id(e.target.value)}
                        className="flex-1 min-w-0 h-9 px-2.5 text-xs bg-white border border-slate-300 rounded text-slate-900"
                      >
                        <option value="">(Kosong — Opsional)</option>
                        {combinedPersonnel.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.nama}
                          </option>
                        ))}
                      </select>
                    </div>
                    {selectedPerson2 && (
                      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] text-slate-600 pl-0 sm:pl-18">
                        <span className="font-mono">
                          NIK: <strong className="text-slate-900">{selectedPerson2.nik || '-'}</strong>
                        </span>
                        <span>
                          Jabatan: <strong className="text-slate-900">{selectedPerson2.jabatan}</strong>
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Nama 3 */}
                  <div className="bg-white border border-slate-200 rounded p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-medium text-slate-600 w-16 shrink-0">
                        Nama 3
                      </label>
                      <select
                        value={formNama3Id}
                        onChange={(e) => setFormNama3Id(e.target.value)}
                        className="flex-1 min-w-0 h-9 px-2.5 text-xs bg-white border border-slate-300 rounded text-slate-900"
                      >
                        <option value="">(Kosong — Opsional)</option>
                        {combinedPersonnel.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.nama}
                          </option>
                        ))}
                      </select>
                    </div>
                    {selectedPerson3 && (
                      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] text-slate-600 pl-0 sm:pl-18">
                        <span className="font-mono">
                          NIK: <strong className="text-slate-900">{selectedPerson3.nik || '-'}</strong>
                        </span>
                        <span>
                          Jabatan: <strong className="text-slate-900">{selectedPerson3.jabatan}</strong>
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {formFeedback && (
                <div
                  className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 border rounded-md text-xs ${
                    formFeedback.type === 'err'
                      ? 'bg-red-50 border-red-200 text-red-900'
                      : 'bg-blue-50 border-blue-200 text-blue-900'
                  }`}
                >
                  <span>{formFeedback.text}</span>
                  {formFeedback.savedNo && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedPrintNo(formFeedback.savedNo!);
                        setSubTab('cetak');
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-700 rounded hover:bg-blue-800 whitespace-nowrap"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      Lihat & Cetak Surat #{formFeedback.savedNo}
                    </button>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={resetForm}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 flex-1 sm:flex-initial"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {editingRecordId ? 'Batal Edit' : 'Reset'}
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 sm:py-2 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 flex-1 sm:flex-initial"
                >
                  <Save className="w-3.5 h-3.5" />
                  {editingRecordId ? 'Simpan Perubahan' : 'SAVE Surat Tugas'}
                </button>
              </div>
            </form>
          </section>

          {/* Tabel Daftar Surat Tugas di Bawah Form Input (Gambar 2) */}
          <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 sm:gap-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Data Rekap Surat Tugas
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Semua inputan baru otomatis masuk ke daftar ini beserta NIK, jabatan, dan penandatangan.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
                <div className="relative w-full sm:w-auto">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari nomor, perusahaan, nama..."
                    className="h-9 pl-9 pr-3 text-xs bg-white border border-slate-300 rounded-md text-slate-900 w-full sm:w-56 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <select
                  value={filterPerusahaan}
                  onChange={(e) => setFilterPerusahaan(e.target.value)}
                  className="h-9 px-2.5 text-xs bg-white border border-slate-300 rounded-md text-slate-800 w-full sm:w-auto max-w-full"
                >
                  <option value="ALL">Semua Perusahaan</option>
                  {stDb.companies.map((c) => (
                    <option key={c.id} value={c.kode}>
                      {c.kode} — {c.nama}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-[11px] text-left border-collapse">
                <thead>
                  <tr className="bg-amber-100/80 border-b border-slate-300 font-semibold text-slate-800">
                    <th className="py-2 px-2.5 text-center w-10">No</th>
                    <th className="py-2 px-2.5">Perusahaan</th>
                    <th className="py-2 px-2.5">No Surat</th>
                    <th className="py-2 px-2.5">Keperluan</th>
                    <th className="py-2 px-2.5">Department</th>
                    <th className="py-2 px-2.5">Nama 1 (NIK · Jabatan)</th>
                    <th className="py-2 px-2.5">Nama 2 (NIK · Jabatan)</th>
                    <th className="py-2 px-2.5">Nama 3 (NIK · Jabatan)</th>
                    <th className="py-2 px-2.5 whitespace-nowrap">Tanggal</th>
                    <th className="py-2 px-2.5 whitespace-nowrap">Atasan (TTD)</th>
                    <th className="py-2 px-2.5 text-right whitespace-nowrap">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredRecords.length === 0 ? (
                    <tr>
                      <td colSpan={11} className="py-8 text-center text-slate-500 text-xs">
                        Belum ada data Surat Tugas yang cocok.
                      </td>
                    </tr>
                  ) : (
                    filteredRecords.map((rec) => {
                      const m1 = rec.members[0];
                      const m2 = rec.members[1];
                      const m3 = rec.members[2];
                      return (
                        <tr key={rec.id} className="hover:bg-amber-50/40">
                          <td className="py-2 px-2.5 text-center font-mono font-semibold text-slate-700 tabular-nums">
                            {rec.no}
                          </td>
                          <td
                            className="py-2 px-2.5 font-semibold text-slate-900 whitespace-nowrap"
                            title={rec.perusahaanNama}
                          >
                            {rec.perusahaanKode}
                          </td>
                          <td className="py-2 px-2.5 font-mono text-slate-800 whitespace-nowrap">
                            {rec.noSurat}
                          </td>
                          <td className="py-2 px-2.5 text-slate-800 min-w-44">
                            {rec.keperluan}
                          </td>
                          <td className="py-2 px-2.5 text-slate-700 whitespace-nowrap">
                            {rec.departement}
                          </td>
                          <td className="py-2 px-2.5 whitespace-nowrap">
                            {m1 ? (
                              <div>
                                <div className="font-medium text-slate-900">{m1.nama}</div>
                                <div className="text-[10px] text-slate-500 font-mono">
                                  {m1.nik || '-'} · {m1.jabatan}
                                </div>
                              </div>
                            ) : (
                              '-'
                            )}
                          </td>
                          <td className="py-2 px-2.5 whitespace-nowrap">
                            {m2 ? (
                              <div>
                                <div className="font-medium text-slate-900">{m2.nama}</div>
                                <div className="text-[10px] text-slate-500 font-mono">
                                  {m2.nik || '-'} · {m2.jabatan}
                                </div>
                              </div>
                            ) : (
                              <span className="text-slate-300">-</span>
                            )}
                          </td>
                          <td className="py-2 px-2.5 whitespace-nowrap">
                            {m3 ? (
                              <div>
                                <div className="font-medium text-slate-900">{m3.nama}</div>
                                <div className="text-[10px] text-slate-500 font-mono">
                                  {m3.nik || '-'} · {m3.jabatan}
                                </div>
                              </div>
                            ) : (
                              <span className="text-slate-300">-</span>
                            )}
                          </td>
                          <td className="py-2 px-2.5 font-mono text-slate-700 whitespace-nowrap tabular-nums">
                            {formatTanggalSuratTugas(rec.tanggal)}
                          </td>
                          <td className="py-2 px-2.5 whitespace-nowrap">
                            <div className="font-medium text-slate-900">{rec.atasanNama}</div>
                            <div className="text-[10px] text-slate-500">{rec.atasanJabatan}</div>
                          </td>
                          <td className="py-2 px-2.5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedPrintNo(rec.no);
                                  setSubTab('cetak');
                                }}
                                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded hover:bg-blue-100"
                                title="Buka & Cetak Surat Tugas"
                              >
                                <Printer className="w-3 h-3" />
                                Surat
                              </button>
                              <button
                                type="button"
                                onClick={() => handleEditRecord(rec)}
                                className="p-1 text-slate-500 hover:text-blue-700 rounded"
                                title="Edit Surat Tugas"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteRecord(rec.id)}
                                className="p-1 text-slate-400 hover:text-red-600 rounded"
                                title="Hapus"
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
      )}

      {/* TAB 2: CETAK SURAT TUGAS (Gambar 3, 4 & 5) */}
      {subTab === 'cetak' && (
        <div className="space-y-5">
          <section className="no-print bg-white border border-slate-200 rounded-lg p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3 sm:gap-4">
            <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
              <div className="w-full sm:w-auto">
                <label className="block text-[11px] font-medium text-slate-500 mb-1">
                  Pilih No Surat Tugas (seperti sel hijau)
                </label>
                <select
                  value={activePrintRecord?.no ?? ''}
                  onChange={(e) => setSelectedPrintNo(Number(e.target.value))}
                  className="h-9 px-3 text-xs font-semibold bg-green-50 border border-green-400 rounded text-slate-900 w-full sm:w-auto sm:min-w-72 max-w-full"
                >
                  {[...sortedRecordsAsc].reverse().map((r) => (
                    <option key={r.id} value={r.no}>
                      No #{r.no} · {r.perusahaanKode} · {r.noSurat} ({formatTanggalSuratTugas(r.tanggal)})
                    </option>
                  ))}
                </select>
              </div>

              {activePrintRecord && (
                <div className="w-full sm:w-auto">
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">
                    Penandatangan TTD (Manager / Alihkan ke SPV)
                  </label>
                  <select
                    value={
                      signerOptions.find((s) => s.nama === activePrintRecord.atasanNama)?.id ||
                      ''
                    }
                    onChange={(e) =>
                      handleQuickChangeSigner(activePrintRecord, e.target.value)
                    }
                    className="h-9 px-3 text-xs bg-white border border-slate-300 rounded text-slate-800 w-full sm:w-auto max-w-full"
                  >
                    {signerOptions.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.nama} — {s.jabatan}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {activePrintRecord && (
              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 sm:py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap flex-1 sm:flex-initial"
                >
                  <Printer className="w-4 h-4" />
                  Print
                </button>
                <button
                  type="button"
                  onClick={() => downloadSuratTugasPdf(activePrintRecord)}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-2 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 whitespace-nowrap flex-1 sm:flex-initial"
                >
                  <Download className="w-4 h-4" />
                  Download PDF
                </button>
              </div>
            )}
          </section>

          {activePrintRecord ? (
            <section className="bg-white border border-slate-200 rounded-lg p-3 sm:p-6 md:p-10 flex justify-center overflow-x-auto">
              {/* Official Surat Tugas Sheet matching Gambar 3, 4 & 5 */}
              <div className="w-full max-w-[740px] border-2 border-slate-900 bg-white text-slate-900 text-sm">
                {/* Header Box */}
                <div className="grid grid-cols-1 sm:grid-cols-12 border-b-2 border-slate-900">
                  <div className="sm:col-span-4 border-b-2 sm:border-b-0 sm:border-r-2 border-slate-900 flex items-center justify-center p-3 sm:p-4 text-center">
                    <span className="text-sm sm:text-base tracking-wide uppercase">
                      {activePrintRecord.departement || 'FINANCE SUPPORT'}
                    </span>
                  </div>
                  <div className="sm:col-span-8">
                    <div className="border-b border-slate-900 py-2 px-4 text-center font-bold text-lg sm:text-xl tracking-wide">
                      SURAT TUGAS
                    </div>
                    <div className="grid grid-cols-12 border-b border-slate-900 text-xs">
                      <div className="col-span-4 sm:col-span-3 border-r border-slate-900 px-3 py-1 font-bold">
                        Nomor
                      </div>
                      <div className="col-span-8 sm:col-span-9 px-3 py-1 font-bold font-mono break-all">
                        {activePrintRecord.noSurat}
                      </div>
                    </div>
                    <div className="grid grid-cols-12 text-xs">
                      <div className="col-span-4 sm:col-span-3 border-r border-slate-900 px-3 py-1 font-bold">
                        Tanggal
                      </div>
                      <div className="col-span-8 sm:col-span-9 px-3 py-1 font-bold">
                        {formatTanggalSuratTugas(activePrintRecord.tanggal)}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Letter Body */}
                <div className="p-4 sm:p-6 md:p-8 space-y-5 text-[13px] leading-relaxed">
                  <div>
                    <div>Kepada Yth.</div>
                    <div>Bapak/Ibu Pimpinan</div>
                    <div className="font-medium">{activePrintRecord.perusahaanNama}</div>
                    <div>Di tempat</div>
                  </div>

                  <div>Dengan hormat,</div>

                  <p>
                    Kami dari team {activePrintRecord.departement || 'Finance Support'}, akan
                    membantu mengevaluasi Kegiatan Operasional yang berkaitan dengan{' '}
                    {activePrintRecord.keperluan} pada Perusahaan yang Bapak/Ibu pimpin.
                    Adapun nama anggota yang akan melakukan kunjungan sebagai berikut :
                  </p>

                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[460px] border-collapse border border-slate-900 text-xs">
                      <thead>
                        <tr>
                          <th className="border border-slate-900 py-1.5 px-2 text-center w-12 font-normal">
                            No
                          </th>
                          <th className="border border-slate-900 py-1.5 px-3 text-center font-normal">
                            Nama Karyawan
                          </th>
                          <th className="border border-slate-900 py-1.5 px-3 text-center w-32 font-normal">
                            NIK
                          </th>
                          <th className="border border-slate-900 py-1.5 px-3 text-center font-normal">
                            Jabatan
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {activePrintRecord.members.map((mem, idx) => (
                          <tr key={`${mem.personId}-${idx}`}>
                            <td className="border border-slate-900 py-1.5 px-2 text-center font-mono">
                              {idx + 1}
                            </td>
                            <td className="border border-slate-900 py-1.5 px-3 text-center">
                              {mem.nama}
                            </td>
                            <td className="border border-slate-900 py-1.5 px-3 text-center font-mono">
                              {mem.nik || '-'}
                            </td>
                            <td className="border border-slate-900 py-1.5 px-3 text-center">
                              {mem.jabatan}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <p>
                    Kami mohon kerjasama Bapak/Ibu pada saat kunjungan team{' '}
                    {activePrintRecord.departement || 'Finance Support'} selama proses
                    Evaluasi tersebut berlangsung.
                  </p>

                  <p>
                    Demikian hal ini kami sampaikan, atas perhatian dan kerjasamanya kami
                    ucapkan terima kasih.
                  </p>

                  {/* Signature Block */}
                  <div className="pt-8 pb-4 w-56 text-center space-y-16">
                    <div>Menugaskan,</div>
                    <div>
                      <div>{activePrintRecord.atasanNama}</div>
                      <div>{activePrintRecord.atasanJabatan}</div>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          ) : (
            <div className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8 text-center text-sm text-slate-500">
              Belum ada Surat Tugas yang tersimpan.
            </div>
          )}
        </div>
      )}

      {/* TAB 3: MASTER USER & MASTER PERUSAHAAN (Gambar 6 & Gambar 7) */}
      {subTab === 'master' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Master Perusahaan (Gambar 7) */}
          <section className="xl:col-span-6 bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-blue-700" />
                  Master Perusahaan Tujuan ({stDb.companies.length})
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Daftar nama perusahaan dan kode untuk pilihan tujuan pada form Surat Tugas.
                </p>
              </div>
              <button
                type="button"
                onClick={openAddCompModal}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-700 rounded hover:bg-blue-800 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah Perusahaan
              </button>
            </div>

            <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-200">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={compSearch}
                  onChange={(e) => setCompSearch(e.target.value)}
                  placeholder="Cari nama atau kode perusahaan..."
                  className="w-full h-8 pl-8 pr-3 text-xs bg-white border border-slate-300 rounded text-slate-900"
                />
              </div>
            </div>

            <div className="overflow-x-auto max-h-[540px] overflow-y-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 font-semibold text-slate-600">
                  <tr>
                    <th className="py-2 px-3 w-10 text-center">No</th>
                    <th className="py-2 px-3">Nama Perusahaan</th>
                    <th className="py-2 px-3 w-20">Kode</th>
                    <th className="py-2 px-3 w-20 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredMasterCompanies.map((c, idx) => (
                    <tr key={c.id} className="hover:bg-slate-50">
                      <td className="py-2 px-3 text-center font-mono text-slate-400">
                        {idx + 1}
                      </td>
                      <td className="py-2 px-3 font-medium text-slate-900">{c.nama}</td>
                      <td className="py-2 px-3 font-mono font-semibold text-blue-700">
                        {c.kode}
                      </td>
                      <td className="py-2 px-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEditCompModal(c)}
                          className="p-1 text-slate-500 hover:text-blue-700 rounded"
                          title="Edit perusahaan"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCompany(c.id)}
                          disabled={stDb.companies.length <= 1}
                          className="p-1 text-slate-400 hover:text-red-600 rounded disabled:opacity-30"
                          title="Hapus perusahaan"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Master User / Karyawan Surat Tugas (Gambar 6) */}
          <section className="xl:col-span-6 bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                  <Users className="w-4 h-4 text-blue-700" />
                  Master User / Personel ({stDb.personnel.length})
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Nama karyawan, NIK, dan jabatan untuk pengisian otomatis di dropdown Nama 1/2/3 & TTD.
                </p>
              </div>
              <button
                type="button"
                onClick={openAddPersonModal}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-700 rounded hover:bg-blue-800 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah Karyawan
              </button>
            </div>

            <div className="overflow-x-auto max-h-[580px] overflow-y-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 font-semibold text-slate-600">
                  <tr>
                    <th className="py-2 px-3">Nama</th>
                    <th className="py-2 px-3">NIK</th>
                    <th className="py-2 px-3">Jabatan</th>
                    <th className="py-2 px-3 text-center">TTD</th>
                    <th className="py-2 px-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {stDb.personnel.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="py-2 px-3 font-medium text-slate-900 whitespace-nowrap">
                        {p.nama}
                      </td>
                      <td className="py-2 px-3 font-mono text-slate-700 whitespace-nowrap">
                        {p.nik || '-'}
                      </td>
                      <td className="py-2 px-3 text-slate-700 whitespace-nowrap">
                        {p.jabatan}
                      </td>
                      <td className="py-2 px-3 text-center whitespace-nowrap">
                        {p.isSigner ? (
                          <span className="text-[11px] font-medium text-blue-700">
                            Atasan
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-400">-</span>
                        )}
                      </td>
                      <td className="py-2 px-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEditPersonModal(p)}
                          className="p-1 text-slate-500 hover:text-blue-700 rounded"
                          title="Edit personel"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeletePerson(p.id)}
                          disabled={stDb.personnel.length <= 1}
                          className="p-1 text-slate-400 hover:text-red-600 rounded disabled:opacity-30"
                          title="Hapus personel"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* Modal Tambah / Edit Perusahaan */}
      {compModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveCompany}
            className="bg-white border border-slate-200 rounded-lg max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-base font-semibold text-slate-900">
                {editingComp ? 'Edit Perusahaan' : 'Tambah Perusahaan Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setCompModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nama Perusahaan Lengkap
              </label>
              <input
                type="text"
                value={compNama}
                onChange={(e) => setCompNama(e.target.value)}
                placeholder="Contoh: PT. TEGAR PRIMA NUSANTARA"
                className="w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-md text-slate-900"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Kode Singkatan
              </label>
              <input
                type="text"
                value={compKode}
                onChange={(e) => setCompKode(e.target.value)}
                placeholder="Contoh: TPN"
                className="w-full h-9 px-3 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900"
                required
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setCompModalOpen(false)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800"
              >
                <Check className="w-3.5 h-3.5" />
                Simpan
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Tambah / Edit Personel Master User */}
      {personModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSavePerson}
            className="bg-white border border-slate-200 rounded-lg max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-base font-semibold text-slate-900">
                {editingPerson ? 'Edit Personel Surat Tugas' : 'Tambah Personel Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setPersonModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nama Karyawan
              </label>
              <input
                type="text"
                value={personNama}
                onChange={(e) => setPersonNama(e.target.value)}
                placeholder="Contoh: Rian K Mohamad Sofyan"
                className="w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-md text-slate-900"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                NIK
              </label>
              <input
                type="text"
                value={personNik}
                onChange={(e) => setPersonNik(e.target.value)}
                placeholder="Contoh: 260511036"
                className="w-full h-9 px-3 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Jabatan
              </label>
              <input
                type="text"
                value={personJabatan}
                onChange={(e) => setPersonJabatan(e.target.value)}
                placeholder="Contoh: Staff Finance Support"
                className="w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-md text-slate-900"
                required
              />
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={personIsSigner}
                onChange={(e) => setPersonIsSigner(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-blue-700"
              />
              <span>Dapat menandatangani Surat Tugas (Manager / SPV)</span>
            </label>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setPersonModalOpen(false)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800"
              >
                <Check className="w-3.5 h-3.5" />
                Simpan
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
