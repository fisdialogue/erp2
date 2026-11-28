import React, { useMemo, useState } from 'react';
import {
  ArrowRightCircle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  Lock,
  Plus,
  Trash2,
} from 'lucide-react';
import type {
  MasterUtility,
  SemesterCompanyRow,
  SemesterConfig,
  SemesterCostItem,
  UserAccount,
} from '../types';
import { canApproveAcc } from '../data/usersSeed';
import { formatPersen, formatRupiah, formatTanggalIndo } from '../utils/formatters';
import { downloadMemoUtilitasPdf } from '../utils/pdfExport';

interface MasterSemesterViewProps {
  semesters: SemesterConfig[];
  masters: MasterUtility[];
  currentUser?: UserAccount;
  onSaveSemester: (config: SemesterConfig) => void;
  onApplyToMasters: (
    targetMasterIds: string[],
    allocations: { perusahaan: string; persentase: number; nominalRef: number }[]
  ) => void;
}

const ALL_MONTH_LABELS = [
  'JAN',
  'FEB',
  'MAR',
  'APRIL',
  'MEI',
  'JUNI',
  'JULI',
  'AGTS',
  'SEPT',
  'OKT',
  'NOV',
  'DES',
];

function makeAbbreviation(name: string, index: number): string {
  const cleaned = name
    .replace(/^(PT\.?|CV\.?)\s+/i, '')
    .trim()
    .split(/\s+/);
  if (cleaned.length >= 2) {
    return cleaned
      .slice(0, 3)
      .map((w) => w[0]?.toUpperCase() || '')
      .join('');
  }
  return (cleaned[0]?.slice(0, 4) || `PT${index + 1}`).toUpperCase();
}

function makeGedungSlug(gedung: string): string {
  return gedung.trim() || 'Gedung Utama';
}

function getCompaniesForGedung(
  config: SemesterConfig,
  gedung: string,
  gCosts: SemesterCostItem[]
): SemesterCompanyRow[] {
  const explicitIds = config.gedungCompanies?.[gedung];
  if (explicitIds && explicitIds.length > 0) {
    const filtered = explicitIds
      .map((id) => config.companies.find((c) => c.id === id))
      .filter((c): c is SemesterCompanyRow => Boolean(c));
    if (filtered.length > 0) return filtered;
  }
  const activeIds = new Set<string>();
  gCosts.forEach((c) => {
    Object.entries(c.allocations || {}).forEach(([cid, pct]) => {
      if ((Number(pct) || 0) > 0) activeIds.add(cid);
    });
  });
  const matched = config.companies.filter((c) => activeIds.has(c.id));
  return matched.length > 0 ? matched : config.companies;
}

function buildDefaultConfigFromMasters(
  area: string,
  tahun: number,
  masters: MasterUtility[],
  templateFromPrev?: SemesterConfig
): SemesterConfig {
  if (templateFromPrev) {
    const clonedGedungCompanies: Record<string, string[]> = {};
    if (templateFromPrev.gedungCompanies) {
      Object.entries(templateFromPrev.gedungCompanies).forEach(([k, v]) => {
        clonedGedungCompanies[k] = [...v];
      });
    }
    return {
      ...templateFromPrev,
      id: `sem-${tahun}-${area.toLowerCase().replace(/\s+/g, '')}-${Date.now()}`,
      tahun,
      periodeLabel: `Jan - Des ${tahun}`,
      accApproved: false,
      accDate: undefined,
      memoNomor: templateFromPrev.memoNomor.replace(
        String(templateFromPrev.tahun),
        String(tahun)
      ),
      gedungCompanies: clonedGedungCompanies,
      gedungAddresses: templateFromPrev.gedungAddresses
        ? { ...templateFromPrev.gedungAddresses }
        : {},
      companies: templateFromPrev.companies.map((c) => ({
        ...c,
        omsetBulanan: [...c.omsetBulanan],
      })),
      costs: templateFromPrev.costs.map((cost) => ({
        ...cost,
        allocations: cost.allocations ? { ...cost.allocations } : undefined,
      })),
      notes: [...templateFromPrev.notes],
      updatedAt: new Date().toISOString().slice(0, 10),
    };
  }

  const areaMasters = masters.filter((m) => m.kota === area);
  const companyMap = new Map<string, SemesterCompanyRow>();
  areaMasters.forEach((m) => {
    m.allocations.forEach((a) => {
      if (a.perusahaan.trim() && !companyMap.has(a.perusahaan.trim())) {
        const idx = companyMap.size;
        companyMap.set(a.perusahaan.trim(), {
          id: `sc-${area.toLowerCase().replace(/\s+/g, '')}-${idx + 1}-${Date.now()}`,
          kodePt: makeAbbreviation(a.perusahaan, idx),
          namaPt: a.perusahaan.trim(),
          omsetBulanan: new Array(12).fill(0),
          karyawan: 10,
          sewa: true,
        });
      }
    });
  });

  const companies = Array.from(companyMap.values());
  if (companies.length === 0) {
    companies.push({
      id: `sc-${Date.now()}`,
      kodePt: 'PT1',
      namaPt: 'Perusahaan Pertama',
      omsetBulanan: new Array(12).fill(0),
      karyawan: 10,
      sewa: true,
    });
  }

  const gedungAddresses: Record<string, string> = {};
  const gedungCompanySet = new Map<string, Set<string>>();

  const costs: SemesterCostItem[] = areaMasters.map((m, idx) => {
    const gedungName = m.gedung || `Cab. ${area}`;
    if (m.alamat && !gedungAddresses[gedungName]) {
      gedungAddresses[gedungName] = m.alamat;
    }
    if (!gedungCompanySet.has(gedungName)) {
      gedungCompanySet.set(gedungName, new Set());
    }
    const totalRef = m.allocations.reduce((acc, a) => acc + (a.nominalRef || 0), 0);
    const allocMap: Record<string, number> = {};
    m.allocations.forEach((a) => {
      const comp = companies.find((c) => c.namaPt === a.perusahaan.trim());
      if (comp) {
        allocMap[comp.id] = a.persentase;
        if (a.persentase > 0) {
          gedungCompanySet.get(gedungName)!.add(comp.id);
        }
      }
    });
    return {
      id: `cost-${area.toLowerCase().replace(/\s+/g, '')}-${idx + 1}-${Date.now()}`,
      gedung: gedungName,
      idPelanggan: m.noId || '',
      namaId: m.namaId || '',
      keterangan: m.jenisTagihan,
      tipeBayar: 'Sesuai Pemakaian',
      jumlahBayar: totalRef,
      allocations: allocMap,
    };
  });

  const gedungCompanies: Record<string, string[]> = {};
  gedungCompanySet.forEach((setIds, gName) => {
    if (setIds.size > 0) {
      gedungCompanies[gName] = companies
        .filter((c) => setIds.has(c.id))
        .map((c) => c.id);
    }
  });

  return {
    id: `sem-${tahun}-${area.toLowerCase().replace(/\s+/g, '')}-${Date.now()}`,
    tahun,
    periodeLabel: `Jan - Des ${tahun}`,
    evaluasiRentang: '12bulan',
    area,
    alamat: areaMasters[0]?.alamat || `Cabang ${area}`,
    metode: 'omset',
    hanyaYangSewa: true,
    accApproved: false,
    memoNomor: `001/MU/KP-${area.replace(/\s+/g, '')}/001/01/${tahun}`,
    memoTanggal: `${tahun}-01-15`,
    memoDari: 'Direksi',
    memoPenandatangan: 'Naomi Christiana Kusmanto',
    memoKota: 'Cimahi',
    notes: [
      'Pembagian Biaya Listrik / Utilitas sesuai dengan persentase (%) yang telah ditetapkan.',
    ],
    gedungCompanies,
    gedungAddresses,
    companies,
    costs,
    updatedAt: new Date().toISOString().slice(0, 10),
  };
}

export const MasterSemesterView: React.FC<MasterSemesterViewProps> = ({
  semesters,
  masters,
  currentUser,
  onSaveSemester,
  onApplyToMasters,
}) => {
  const canApprove = canApproveAcc(currentUser?.role);
  const allCities = useMemo(() => {
    const set = new Set<string>();
    masters.forEach((m) => set.add(m.kota));
    semesters.forEach((s) => set.add(s.area));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [masters, semesters]);

  const allYears = useMemo(() => {
    const set = new Set<number>([2025, 2026, 2027]);
    semesters.forEach((s) => set.add(s.tahun));
    return Array.from(set).sort((a, b) => b - a);
  }, [semesters]);

  const [selectedCity, setSelectedCity] = useState<string>(
    semesters[0]?.area ?? allCities[0] ?? 'Pluit MK'
  );
  const [selectedYear, setSelectedYear] = useState<number>(
    semesters[0]?.tahun ?? 2026
  );
  const [selectedGedung, setSelectedGedung] = useState<string>('ALL');
  const [showMemoPreview, setShowMemoPreview] = useState<boolean>(false);
  const [selectedMasterIds, setSelectedMasterIds] = useState<string[]>([]);
  const [applySuccessMsg, setApplySuccessMsg] = useState<string | null>(null);
  const [showAddYearModal, setShowAddYearModal] = useState(false);
  const [customYearInput, setCustomYearInput] = useState(2027);
  const [editingGedung, setEditingGedung] = useState<string | null>(null);
  const [gedungNameDraft, setGedungNameDraft] = useState('');
  const [showAddGedungModal, setShowAddGedungModal] = useState(false);
  const [newGedungName, setNewGedungName] = useState('');
  const [newGedungAddress, setNewGedungAddress] = useState('');
  const [allocInputMode, setAllocInputMode] = useState<'persen' | 'nominal'>('persen');

  // Locate active config or synthesize one safely
  const activeSem: SemesterConfig = useMemo(() => {
    const found = semesters.find(
      (s) => s.area === selectedCity && s.tahun === selectedYear
    );
    if (found) {
      return {
        ...found,
        evaluasiRentang: found.evaluasiRentang || '12bulan',
        periodeLabel: found.periodeLabel || `Jan - Des ${found.tahun}`,
        alamat: found.alamat || '',
        accApproved: Boolean(found.accApproved),
        memoNomor: found.memoNomor || `001/MU/KP-${found.area}/001/01/${found.tahun}`,
        memoTanggal: found.memoTanggal || `${found.tahun}-01-15`,
        memoDari: found.memoDari || 'Direksi',
        memoPenandatangan: found.memoPenandatangan || 'Naomi Christiana Kusmanto',
        memoKota: found.memoKota || 'Cimahi',
        notes: Array.isArray(found.notes) ? found.notes : [],
        gedungCompanies: found.gedungCompanies || {},
        gedungAddresses: found.gedungAddresses || {},
        companies: found.companies.map((c) => ({
          ...c,
          omsetBulanan: [
            ...c.omsetBulanan,
            ...new Array(Math.max(0, 12 - c.omsetBulanan.length)).fill(0),
          ].slice(0, 12),
        })),
        costs: found.costs.map((cost) => ({
          ...cost,
          gedung: cost.gedung || `Cab. ${found.area}`,
          idPelanggan: cost.idPelanggan || '',
          namaId: cost.namaId || '',
          tipeBayar: cost.tipeBayar || 'Sesuai Pemakaian',
        })),
      };
    }
    return buildDefaultConfigFromMasters(selectedCity, selectedYear, masters);
  }, [semesters, selectedCity, selectedYear, masters]);

  const isPersistedInDb = useMemo(
    () => semesters.some((s) => s.area === selectedCity && s.tahun === selectedYear),
    [semesters, selectedCity, selectedYear]
  );

  const uniqueGedungs = useMemo(() => {
    const set = new Set<string>();
    activeSem.costs.forEach((c) => {
      if (c.gedung?.trim()) set.add(c.gedung.trim());
    });
    return Array.from(set);
  }, [activeSem.costs]);

  const visibleCosts = useMemo(() => {
    if (selectedGedung === 'ALL') return activeSem.costs;
    return activeSem.costs.filter((c) => makeGedungSlug(c.gedung) === selectedGedung);
  }, [activeSem.costs, selectedGedung]);

  // Group visible costs by Gedung (preserving insertion order)
  const gedungGroups = useMemo(() => {
    const order: string[] = [];
    const map = new Map<string, SemesterCostItem[]>();
    visibleCosts.forEach((c) => {
      const g = makeGedungSlug(c.gedung);
      if (!map.has(g)) {
        order.push(g);
        map.set(g, []);
      }
      map.get(g)!.push(c);
    });
    return order.map((gedung) => {
      const gCosts = map.get(gedung) || [];
      const ptCols = getCompaniesForGedung(activeSem, gedung, gCosts);
      const perCompany: Record<string, number> = {};
      ptCols.forEach((pt) => {
        perCompany[pt.id] = 0;
      });
      let grand = 0;
      gCosts.forEach((cost) => {
        const amt = Number(cost.jumlahBayar) || 0;
        grand += amt;
        ptCols.forEach((pt) => {
          const pct = Number(cost.allocations?.[pt.id]) || 0;
          const exactNom = cost.nominalAllocations?.[pt.id];
          const share =
            exactNom !== undefined ? Number(exactNom) || 0 : Math.round((amt * pct) / 100);
          perCompany[pt.id] += share;
        });
      });
      return {
        gedung,
        address: activeSem.gedungAddresses?.[gedung] || '',
        costs: gCosts,
        ptCols,
        perCompany,
        grand,
      };
    });
  }, [visibleCosts, activeSem]);

  const activeMonthIndices = useMemo(() => {
    if (activeSem.evaluasiRentang === 'sem1') return [0, 1, 2, 3, 4, 5];
    if (activeSem.evaluasiRentang === 'sem2') return [6, 7, 8, 9, 10, 11];
    return [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  }, [activeSem.evaluasiRentang]);

  const computed = useMemo(() => {
    const totalCost = visibleCosts.reduce(
      (acc, c) => acc + (Number(c.jumlahBayar) || 0),
      0
    );

    const monthTotals = ALL_MONTH_LABELS.map((_, mIdx) =>
      activeSem.companies.reduce(
        (acc, c) => acc + (Number(c.omsetBulanan[mIdx]) || 0),
        0
      )
    );

    const weights = activeSem.companies.map((c) => {
      const totalOmset = activeMonthIndices.reduce(
        (acc, mIdx) => acc + (Number(c.omsetBulanan[mIdx]) || 0),
        0
      );
      if (activeSem.hanyaYangSewa && !c.sewa) {
        return { row: c, totalOmset, weight: 0 };
      }
      if (activeSem.metode === 'omset') {
        return { row: c, totalOmset, weight: totalOmset };
      }
      if (activeSem.metode === 'karyawan') {
        return { row: c, totalOmset, weight: Number(c.karyawan) || 0 };
      }
      return { row: c, totalOmset, weight: Number(c.manualPersen) || 0 };
    });

    const grandWeight = weights.reduce((acc, w) => acc + w.weight, 0);

    const rows = weights.map((w) => {
      const pct = grandWeight > 0 ? (w.weight / grandWeight) * 100 : 0;
      const jumlahBiaya = Math.round((pct / 100) * totalCost);
      return {
        row: w.row,
        totalOmset: w.totalOmset,
        weight: w.weight,
        persenBiaya: Number(pct.toFixed(2)),
        jumlahBiaya,
      };
    });

    return { totalCost, monthTotals, grandWeight, rows };
  }, [activeSem, visibleCosts, activeMonthIndices]);


  const mastersInArea = useMemo(() => {
    const areaLower = activeSem.area.toLowerCase();
    const matched = masters.filter(
      (m) =>
        m.kota.toLowerCase() === areaLower ||
        m.kode.toLowerCase() === areaLower ||
        m.gedung.toLowerCase().includes(areaLower)
    );
    return matched.length > 0 ? matched : masters;
  }, [masters, activeSem.area]);

  const updateSemester = (patch: Partial<SemesterConfig>) => {
    onSaveSemester({
      ...activeSem,
      ...patch,
      updatedAt: new Date().toISOString().slice(0, 10),
    });
    setApplySuccessMsg(null);
  };

  const handleSelectCity = (city: string) => {
    setSelectedCity(city);
    setSelectedGedung('ALL');
    setSelectedMasterIds([]);
    setApplySuccessMsg(null);
  };

  const handleSelectYear = (yr: number) => {
    setSelectedYear(yr);
    setSelectedGedung('ALL');
    setSelectedMasterIds([]);
    setApplySuccessMsg(null);
  };

  const handleCopyFromPreviousYear = () => {
    const prev = semesters
      .filter((s) => s.area === selectedCity && s.tahun < selectedYear)
      .sort((a, b) => b.tahun - a.tahun)[0];
    if (!prev) return;
    const copied = buildDefaultConfigFromMasters(selectedCity, selectedYear, masters, prev);
    onSaveSemester(copied);
  };

  const prevYearAvailable = useMemo(
    () =>
      semesters.some((s) => s.area === selectedCity && s.tahun < selectedYear) &&
      !isPersistedInDb,
    [semesters, selectedCity, selectedYear, isPersistedInDb]
  );

  const handleOmsetChange = (companyId: string, monthIdx: number, raw: string) => {
    const val = parseInt(raw.replace(/[^\d]/g, ''), 10) || 0;
    const nextCompanies = activeSem.companies.map((c) => {
      if (c.id !== companyId) return c;
      const nextMonths = [...c.omsetBulanan];
      nextMonths[monthIdx] = val;
      return { ...c, omsetBulanan: nextMonths };
    });
    updateSemester({ companies: nextCompanies });
  };

  const handleCompanyField = (
    companyId: string,
    patch: Partial<SemesterCompanyRow>
  ) => {
    const nextCompanies = activeSem.companies.map((c) =>
      c.id === companyId ? { ...c, ...patch } : c
    );
    updateSemester({ companies: nextCompanies });
  };

  const handleAddCompany = (targetGedung?: string) => {
    const newId = `sc-${Date.now()}`;
    const newRow: SemesterCompanyRow = {
      id: newId,
      kodePt: `PT${activeSem.companies.length + 1}`,
      namaPt: 'Perusahaan Baru',
      omsetBulanan: new Array(12).fill(0),
      karyawan: 10,
      sewa: true,
      manualPersen: 0,
    };
    const nextCompanies = [...activeSem.companies, newRow];
    if (targetGedung) {
      const group = gedungGroups.find((g) => g.gedung === targetGedung);
      const currentIds = group
        ? group.ptCols.map((p) => p.id)
        : activeSem.companies.map((c) => c.id);
      updateSemester({
        companies: nextCompanies,
        gedungCompanies: {
          ...(activeSem.gedungCompanies || {}),
          [targetGedung]: [...currentIds, newId],
        },
      });
    } else {
      updateSemester({ companies: nextCompanies });
    }
  };

  const handleRemoveCompany = (id: string) => {
    const nextGedungCompanies: Record<string, string[]> = {};
    Object.entries(activeSem.gedungCompanies || {}).forEach(([g, ids]) => {
      nextGedungCompanies[g] = ids.filter((cid) => cid !== id);
    });
    const nextCosts = activeSem.costs.map((cost) => {
      if (!cost.allocations) return cost;
      const copy = { ...cost.allocations };
      delete copy[id];
      return { ...cost, allocations: copy };
    });
    updateSemester({
      companies: activeSem.companies.filter((c) => c.id !== id),
      gedungCompanies: nextGedungCompanies,
      costs: nextCosts,
    });
  };

  const handleAddCompanyToGedung = (gedung: string, companyId: string) => {
    if (!companyId) return;
    if (companyId === '__NEW__') {
      handleAddCompany(gedung);
      return;
    }
    const group = gedungGroups.find((g) => g.gedung === gedung);
    const currentIds = group
      ? group.ptCols.map((p) => p.id)
      : activeSem.gedungCompanies?.[gedung] || [];
    if (currentIds.includes(companyId)) return;
    updateSemester({
      gedungCompanies: {
        ...(activeSem.gedungCompanies || {}),
        [gedung]: [...currentIds, companyId],
      },
    });
  };

  const handleRemoveCompanyFromGedung = (gedung: string, companyId: string) => {
    const group = gedungGroups.find((g) => g.gedung === gedung);
    const currentIds = group
      ? group.ptCols.map((p) => p.id)
      : activeSem.gedungCompanies?.[gedung] || [];
    if (currentIds.length <= 1) return;
    const nextIds = currentIds.filter((id) => id !== companyId);
    const nextCosts = activeSem.costs.map((cost) => {
      if (makeGedungSlug(cost.gedung) !== gedung || !cost.allocations) return cost;
      const copy = { ...cost.allocations };
      delete copy[companyId];
      return { ...cost, allocations: copy };
    });
    updateSemester({
      gedungCompanies: {
        ...(activeSem.gedungCompanies || {}),
        [gedung]: nextIds,
      },
      costs: nextCosts,
    });
  };

  const handleGedungAddressChange = (gedung: string, address: string) => {
    updateSemester({
      gedungAddresses: {
        ...(activeSem.gedungAddresses || {}),
        [gedung]: address,
      },
    });
  };

  const handleRenameGedung = (oldName: string, newNameRaw: string) => {
    const newName = newNameRaw.trim();
    setEditingGedung(null);
    if (!newName || newName === oldName) return;

    const nextCosts = activeSem.costs.map((c) =>
      makeGedungSlug(c.gedung) === oldName ? { ...c, gedung: newName } : c
    );
    const nextGedungCompanies = { ...(activeSem.gedungCompanies || {}) };
    if (nextGedungCompanies[oldName]) {
      nextGedungCompanies[newName] = nextGedungCompanies[oldName];
      delete nextGedungCompanies[oldName];
    }
    const nextGedungAddresses = { ...(activeSem.gedungAddresses || {}) };
    if (nextGedungAddresses[oldName] !== undefined) {
      nextGedungAddresses[newName] = nextGedungAddresses[oldName];
      delete nextGedungAddresses[oldName];
    }
    if (selectedGedung === oldName) {
      setSelectedGedung(newName);
    }
    updateSemester({
      costs: nextCosts,
      gedungCompanies: nextGedungCompanies,
      gedungAddresses: nextGedungAddresses,
    });
  };

  const handleAddGedungSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const gName = newGedungName.trim();
    if (!gName) return;
    const defaultCompanyId = activeSem.companies[0]?.id;
    const nextGedungCompanies = {
      ...(activeSem.gedungCompanies || {}),
      [gName]:
        activeSem.gedungCompanies?.[gName] ||
        (defaultCompanyId ? [defaultCompanyId] : []),
    };
    const nextGedungAddresses = {
      ...(activeSem.gedungAddresses || {}),
      ...(newGedungAddress.trim() ? { [gName]: newGedungAddress.trim() } : {}),
    };
    updateSemester({
      gedungCompanies: nextGedungCompanies,
      gedungAddresses: nextGedungAddresses,
      costs: [
        ...activeSem.costs,
        {
          id: `cost-${Date.now()}`,
          gedung: gName,
          idPelanggan: '',
          namaId: '',
          keterangan: 'Listrik (Token)',
          tipeBayar: 'Sesuai Pemakaian',
          jumlahBayar: 0,
          allocations: defaultCompanyId ? { [defaultCompanyId]: 100 } : {},
        },
      ],
    });
    setNewGedungName('');
    setNewGedungAddress('');
    setShowAddGedungModal(false);
  };

  const handleCostChange = (costId: string, patch: Partial<SemesterCostItem>) => {
    const nextCosts = activeSem.costs.map((c) => {
      if (c.id !== costId) return c;
      const merged = { ...c, ...patch };
      // If jumlahBayar changed, sync % or nominal cleanly depending on active mode
      if (patch.jumlahBayar !== undefined) {
        const total = Number(patch.jumlahBayar) || 0;
        if (allocInputMode === 'nominal' && merged.nominalAllocations) {
          const nextAllocs = { ...(merged.allocations || {}) };
          Object.entries(merged.nominalAllocations).forEach(([cid, nom]) => {
            nextAllocs[cid] =
              total > 0 ? Number((((Number(nom) || 0) / total) * 100).toFixed(2)) : 0;
          });
          merged.allocations = nextAllocs;
        } else if (allocInputMode === 'persen') {
          merged.nominalAllocations = undefined;
        }
      }
      return merged;
    });
    updateSemester({ costs: nextCosts });
  };

  const handleCostAllocChange = (costId: string, companyId: string, raw: string) => {
    const pct = Math.max(0, parseFloat(raw) || 0);
    const nextCosts = activeSem.costs.map((c) => {
      if (c.id !== costId) return c;
      const nextNoms = c.nominalAllocations ? { ...c.nominalAllocations } : undefined;
      if (nextNoms) {
        delete nextNoms[companyId];
      }
      return {
        ...c,
        allocations: {
          ...(c.allocations || {}),
          [companyId]: pct,
        },
        nominalAllocations:
          nextNoms && Object.keys(nextNoms).length > 0 ? nextNoms : undefined,
      };
    });
    updateSemester({ costs: nextCosts });
  };

  const handleCostNominalChange = (costId: string, companyId: string, raw: string) => {
    const nom = Math.max(0, parseInt(raw.replace(/[^\d]/g, ''), 10) || 0);
    const nextCosts = activeSem.costs.map((c) => {
      if (c.id !== costId) return c;
      const total = Number(c.jumlahBayar) || 0;
      const pct = total > 0 ? Number(((nom / total) * 100).toFixed(2)) : 0;
      const nextNoms = { ...(c.nominalAllocations || {}) };
      if (nom > 0) {
        nextNoms[companyId] = nom;
      } else {
        delete nextNoms[companyId];
      }
      return {
        ...c,
        allocations: {
          ...(c.allocations || {}),
          [companyId]: pct,
        },
        nominalAllocations: Object.keys(nextNoms).length > 0 ? nextNoms : undefined,
      };
    });
    updateSemester({ costs: nextCosts });
  };

  const handleSyncTotalFromNominals = (costId: string, ptCols: SemesterCompanyRow[]) => {
    const targetCost = activeSem.costs.find((c) => c.id === costId);
    if (!targetCost) return;
    let sumNom = 0;
    const nomPerPt: Record<string, number> = {};
    ptCols.forEach((pt) => {
      const exactNom = targetCost.nominalAllocations?.[pt.id];
      const pct = Number(targetCost.allocations?.[pt.id]) || 0;
      const val =
        exactNom !== undefined
          ? Number(exactNom) || 0
          : Math.round(((Number(targetCost.jumlahBayar) || 0) * pct) / 100);
      if (val > 0) {
        nomPerPt[pt.id] = val;
        sumNom += val;
      }
    });
    if (sumNom <= 0) return;

    const nextAllocs: Record<string, number> = {};
    Object.entries(nomPerPt).forEach(([cid, val]) => {
      nextAllocs[cid] = Number(((val / sumNom) * 100).toFixed(2));
    });
    handleCostChange(costId, {
      jumlahBayar: sumNom,
      allocations: nextAllocs,
      nominalAllocations: nomPerPt,
    });
  };

  // Compute conversion % normalized strictly among the companies participating in THAT Gedung
  const handleApplyConversionPctToCost = (costId: string, gedung: string) => {
    const group = gedungGroups.find((g) => g.gedung === gedung);
    const allowedIds = new Set((group?.ptCols || activeSem.companies).map((p) => p.id));

    const scopedWeights = computed.rows
      .filter((r) => allowedIds.has(r.row.id))
      .map((r) => ({ id: r.row.id, weight: r.weight }));

    const totalScopedWeight = scopedWeights.reduce((acc, w) => acc + w.weight, 0);
    if (totalScopedWeight <= 0) return;

    const allocMap: Record<string, number> = {};
    let runningPct = 0;
    const positiveItems = scopedWeights.filter((w) => w.weight > 0);
    positiveItems.forEach((w, idx) => {
      if (idx === positiveItems.length - 1) {
        allocMap[w.id] = Number(Math.max(0, 100 - runningPct).toFixed(2));
      } else {
        const pct = Number(((w.weight / totalScopedWeight) * 100).toFixed(2));
        allocMap[w.id] = pct;
        runningPct += pct;
      }
    });
    handleCostChange(costId, { allocations: allocMap, nominalAllocations: undefined });
  };

  const handleAddCost = (targetGedung?: string) => {
    const defaultGedung =
      targetGedung ||
      (selectedGedung !== 'ALL'
        ? selectedGedung
        : uniqueGedungs[0] || `Cab. ${activeSem.area}`);
    updateSemester({
      costs: [
        ...activeSem.costs,
        {
          id: `cost-${Date.now()}`,
          gedung: defaultGedung,
          idPelanggan: '',
          namaId: '',
          keterangan: 'Utilitas Baru',
          tipeBayar: 'Sesuai Pemakaian',
          jumlahBayar: 0,
          allocations: {},
        },
      ],
    });
  };

  const handleRemoveCost = (id: string) => {
    updateSemester({
      costs: activeSem.costs.filter((c) => c.id !== id),
    });
  };

  const handleAddNote = () => {
    updateSemester({
      notes: [...activeSem.notes, 'Catatan pembebanan baru...'],
    });
  };

  const handleUpdateNote = (idx: number, val: string) => {
    const next = activeSem.notes.map((n, i) => (i === idx ? val : n));
    updateSemester({ notes: next });
  };

  const handleRemoveNote = (idx: number) => {
    updateSemester({
      notes: activeSem.notes.filter((_, i) => i !== idx),
    });
  };

  const handleToggleAcc = () => {
    if (!canApprove) return;
    const nextApproved = !activeSem.accApproved;
    updateSemester({
      accApproved: nextApproved,
      accDate: nextApproved ? new Date().toISOString().slice(0, 10) : undefined,
      accBy: nextApproved ? currentUser?.nama : undefined,
      accByJabatan: nextApproved ? currentUser?.jabatan : undefined,
    });
    if (nextApproved) {
      setShowMemoPreview(true);
    }
  };

  const handleAddYearSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const prev = semesters
      .filter((s) => s.area === selectedCity)
      .sort((a, b) => b.tahun - a.tahun)[0];
    const created = buildDefaultConfigFromMasters(
      selectedCity,
      customYearInput,
      masters,
      prev
    );
    onSaveSemester(created);
    setSelectedYear(customYearInput);
    setShowAddYearModal(false);
  };

  const toggleTargetMaster = (id: string) => {
    setSelectedMasterIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleApplyToMaster = () => {
    if (selectedMasterIds.length === 0) return;
    const activeAllocations = computed.rows
      .filter((r) => r.persenBiaya > 0 && r.row.namaPt.trim() !== '')
      .map((r) => ({
        perusahaan: r.row.namaPt.trim(),
        persentase: r.persenBiaya,
        nominalRef: r.jumlahBiaya,
      }));

    if (activeAllocations.length === 0) return;
    onApplyToMasters(selectedMasterIds, activeAllocations);
    setApplySuccessMsg(
      `Persentase pembebanan berhasil diterapkan ke ${selectedMasterIds.length} Master Utilitas.`
    );
  };

  return (
    <div className="space-y-6">
      {/* Header & Cabang/Tahun Controls */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-base font-semibold text-slate-900">
                Pembaharuan Data — {activeSem.area} ({activeSem.tahun})
              </h2>
              <span
                className={`text-xs font-medium ${
                  activeSem.accApproved ? 'text-green-700' : 'text-amber-700'
                }`}
              >
                · {activeSem.accApproved ? 'Sudah ACC' : 'Menunggu ACC'}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Data omset 12 bulan (Jan–Des), jumlah karyawan, status sewa, rincian utilitas per gedung, dan ekspor Memo Utilitas tersimpan per kota dan tahun.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={selectedCity}
              onChange={(e) => handleSelectCity(e.target.value)}
              className="h-9 px-3 text-xs font-medium bg-white border border-slate-300 rounded-md text-slate-800"
              aria-label="Pilih Kota / Cabang"
            >
              {allCities.map((city) => (
                <option key={city} value={city}>
                  Cabang: {city}
                </option>
              ))}
            </select>

            <select
              value={selectedYear}
              onChange={(e) => handleSelectYear(Number(e.target.value))}
              className="h-9 px-3 text-xs font-mono font-medium bg-white border border-slate-300 rounded-md text-slate-800"
              aria-label="Pilih Tahun"
            >
              {allYears.map((yr) => (
                <option key={yr} value={yr}>
                  Tahun {yr}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => {
                setCustomYearInput(selectedYear + 1);
                setShowAddYearModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Tahun Baru
            </button>

            {prevYearAvailable && (
              <button
                type="button"
                onClick={handleCopyFromPreviousYear}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 whitespace-nowrap"
              >
                <Copy className="w-3.5 h-3.5" />
                Salin dari Tahun Sebelumnya
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-200">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-medium text-slate-600">Basis Konversi:</span>
            <div className="inline-flex items-center p-1 bg-slate-100 rounded-md">
              {(
                [
                  { id: 'omset', label: 'Omset' },
                  { id: 'karyawan', label: 'Jumlah Karyawan' },
                  { id: 'manual', label: 'Persentase Manual' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateSemester({ metode: opt.id })}
                  className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                    activeSem.metode === opt.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {activeSem.metode === 'omset' && (
              <select
                value={activeSem.evaluasiRentang}
                onChange={(e) =>
                  updateSemester({
                    evaluasiRentang: e.target.value as '12bulan' | 'sem1' | 'sem2',
                  })
                }
                className="h-8 px-2.5 text-xs bg-slate-50 border border-slate-300 rounded-md text-slate-800"
              >
                <option value="12bulan">Hitung Omset: 12 Bulan (Jan–Des)</option>
                <option value="sem1">Hitung Omset: Semester 1 (Jan–Jun)</option>
                <option value="sem2">Hitung Omset: Semester 2 (Jul–Des)</option>
              </select>
            )}
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={activeSem.hanyaYangSewa}
              onChange={(e) => updateSemester({ hanyaYangSewa: e.target.checked })}
              className="w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
            />
            Hanya hitung perusahaan yang Ada Sewa (X)
          </label>
        </div>
      </section>

      {/* Tabel Data Omset 12 Bulan (Jan - Des) / Karyawan / Sewa */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-6 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Data Omset 12 Bulan & Konversi Persentase — {activeSem.area} ({activeSem.tahun})
            </h3>
            <p className="text-xs text-slate-500">
              Data tersimpan otomatis ke database sesuai kota dan tahun yang dipilih.
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleAddCompany()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded hover:bg-blue-100 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah Perusahaan
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-slate-800 text-white font-semibold">
                <th className="py-2.5 px-2.5 text-center w-10 sticky left-0 bg-slate-800 z-10">
                  No
                </th>
                <th className="py-2.5 px-2.5 w-20">Kode</th>
                <th className="py-2.5 px-2.5 min-w-44">Nama Perusahaan</th>
                {activeSem.metode === 'omset' &&
                  ALL_MONTH_LABELS.map((m, mIdx) => {
                    const isIncluded = activeMonthIndices.includes(mIdx);
                    return (
                      <th
                        key={m}
                        className={`py-2.5 px-2 text-right min-w-28 ${
                          isIncluded ? '' : 'opacity-45'
                        }`}
                      >
                        {m}
                      </th>
                    );
                  })}
                {activeSem.metode === 'omset' && (
                  <th className="py-2.5 px-2.5 text-right min-w-32">TOTAL OMSET</th>
                )}
                {activeSem.metode === 'karyawan' && (
                  <th className="py-2.5 px-3 text-right w-36">Jumlah Karyawan</th>
                )}
                {activeSem.metode === 'manual' && (
                  <th className="py-2.5 px-3 text-right w-36">Bobot Manual (%)</th>
                )}
                <th className="py-2.5 px-2.5 text-center w-16">SEWA</th>
                <th className="py-2.5 px-2.5 text-right w-24">% BIAYA</th>
                <th className="py-2.5 px-2.5 text-right min-w-28">EST. BIAYA</th>
                <th className="py-2.5 px-2 w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {computed.rows.map(({ row, totalOmset, persenBiaya, jumlahBiaya }, idx) => (
                <tr key={row.id} className="hover:bg-slate-50">
                  <td className="py-2 px-2.5 text-center font-mono text-slate-500 tabular-nums sticky left-0 bg-white">
                    {idx + 1}
                  </td>
                  <td className="py-2 px-2">
                    <input
                      type="text"
                      value={row.kodePt}
                      onChange={(e) =>
                        handleCompanyField(row.id, { kodePt: e.target.value })
                      }
                      className="w-full h-8 px-2 text-xs font-semibold border border-slate-200 rounded bg-white"
                    />
                  </td>
                  <td className="py-2 px-2">
                    <input
                      type="text"
                      value={row.namaPt}
                      onChange={(e) =>
                        handleCompanyField(row.id, { namaPt: e.target.value })
                      }
                      className="w-full h-8 px-2 text-xs border border-slate-200 rounded bg-white"
                    />
                  </td>

                  {activeSem.metode === 'omset' &&
                    ALL_MONTH_LABELS.map((_, mIdx) => {
                      const isIncluded = activeMonthIndices.includes(mIdx);
                      return (
                        <td
                          key={mIdx}
                          className={`py-2 px-1.5 ${isIncluded ? '' : 'bg-slate-50/70'}`}
                        >
                          <input
                            type="text"
                            inputMode="numeric"
                            value={
                              row.omsetBulanan[mIdx] > 0
                                ? formatRupiah(row.omsetBulanan[mIdx])
                                : ''
                            }
                            placeholder="0"
                            onChange={(e) =>
                              handleOmsetChange(row.id, mIdx, e.target.value)
                            }
                            className="w-full h-8 px-2 text-xs font-mono text-right tabular-nums border border-slate-200 rounded bg-white focus:border-blue-600 focus:outline-none"
                          />
                        </td>
                      );
                    })}

                  {activeSem.metode === 'omset' && (
                    <td className="py-2 px-2.5 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {formatRupiah(totalOmset)}
                    </td>
                  )}

                  {activeSem.metode === 'karyawan' && (
                    <td className="py-2 px-2.5">
                      <input
                        type="number"
                        min="0"
                        value={row.karyawan}
                        onChange={(e) =>
                          handleCompanyField(row.id, {
                            karyawan: parseInt(e.target.value, 10) || 0,
                          })
                        }
                        className="w-full h-8 px-2 text-xs font-mono text-right tabular-nums border border-slate-200 rounded bg-white"
                      />
                    </td>
                  )}

                  {activeSem.metode === 'manual' && (
                    <td className="py-2 px-2.5">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={row.manualPersen ?? 0}
                        onChange={(e) =>
                          handleCompanyField(row.id, {
                            manualPersen: parseFloat(e.target.value) || 0,
                          })
                        }
                        className="w-full h-8 px-2 text-xs font-mono text-right tabular-nums border border-slate-200 rounded bg-white"
                      />
                    </td>
                  )}

                  <td className="py-2 px-2.5 text-center">
                    <button
                      type="button"
                      onClick={() => handleCompanyField(row.id, { sewa: !row.sewa })}
                      className={`w-8 h-7 rounded text-xs font-bold transition-colors ${
                        row.sewa
                          ? 'bg-slate-800 text-white'
                          : 'bg-slate-100 text-slate-400'
                      }`}
                      title="Klik untuk ubah status sewa"
                    >
                      {row.sewa ? 'X' : '-'}
                    </button>
                  </td>
                  <td className="py-2 px-2.5 text-right font-mono font-semibold text-blue-700 tabular-nums whitespace-nowrap">
                    {formatPersen(persenBiaya)}
                  </td>
                  <td className="py-2 px-2.5 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                    {formatRupiah(jumlahBiaya)}
                  </td>
                  <td className="py-2 px-2 text-center">
                    <button
                      type="button"
                      onClick={() => handleRemoveCompany(row.id)}
                      disabled={activeSem.companies.length <= 1}
                      className="p-1 text-slate-400 hover:text-red-600 disabled:opacity-30"
                      title="Hapus Perusahaan"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-slate-800 text-white font-semibold">
                <td colSpan={3} className="py-2.5 px-3 text-center">
                  TOTAL
                </td>
                {activeSem.metode === 'omset' &&
                  computed.monthTotals.map((t, i) => (
                    <td key={i} className="py-2.5 px-2 text-right font-mono tabular-nums">
                      {formatRupiah(t)}
                    </td>
                  ))}
                {activeSem.metode === 'omset' && (
                  <td className="py-2.5 px-2.5 text-right font-mono tabular-nums">
                    {formatRupiah(
                      computed.rows.reduce((acc, r) => acc + r.totalOmset, 0)
                    )}
                  </td>
                )}
                {activeSem.metode === 'karyawan' && (
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                    {activeSem.companies.reduce(
                      (acc, c) =>
                        acc + (activeSem.hanyaYangSewa && !c.sewa ? 0 : c.karyawan || 0),
                      0
                    )}{' '}
                    org
                  </td>
                )}
                {activeSem.metode === 'manual' && (
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                    {formatPersen(computed.grandWeight)}
                  </td>
                )}
                <td className="py-2.5 px-2.5 text-center">-</td>
                <td className="py-2.5 px-2.5 text-right font-mono tabular-nums">
                  {computed.grandWeight > 0 ? '100.00%' : '0%'}
                </td>
                <td className="py-2.5 px-2.5 text-right font-mono tabular-nums">
                  {formatRupiah(computed.totalCost)}
                </td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      {/* Rincian Utilitas per Gedung (Terpisah Per Gedung & Perusahaan Masing-masing) */}
      <section className="space-y-4">
        <div className="bg-white border border-slate-200 rounded-lg px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Rincian Total & Pembebanan Utilitas per Gedung ({activeSem.area})
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Setiap gedung memiliki tabel kolom perusahaan dan alamat terpisah. Tambah atau kurangi perusahaan langsung di masing-masing gedung.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center p-1 bg-slate-100 rounded-md">
              <button
                type="button"
                onClick={() => setAllocInputMode('persen')}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  allocInputMode === 'persen'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Isi Persentase (%)
              </button>
              <button
                type="button"
                onClick={() => setAllocInputMode('nominal')}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  allocInputMode === 'nominal'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Isi Nominal (Rp)
              </button>
            </div>

            <select
              value={selectedGedung}
              onChange={(e) => setSelectedGedung(e.target.value)}
              className="h-9 px-3 text-xs font-medium bg-white border border-slate-300 rounded-md text-slate-800 max-w-xs"
            >
              <option value="ALL">
                Semua Gedung ({uniqueGedungs.length} gedung · {activeSem.costs.length} utilitas)
              </option>
              {uniqueGedungs.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setShowAddGedungModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Gedung Baru
            </button>
          </div>
        </div>

        {gedungGroups.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-lg py-10 text-center text-slate-500 text-sm">
            Belum ada rincian utilitas untuk cabang/gedung ini. Klik Tambah Gedung Baru.
          </div>
        ) : (
          gedungGroups.map((group) => {
            const assignedSet = new Set(group.ptCols.map((p) => p.id));
            const availableToAdd = activeSem.companies.filter((c) => !assignedSet.has(c.id));

            return (
              <div
                key={group.gedung}
                className="bg-white border border-slate-200 rounded-lg overflow-hidden"
              >
                {/* Gedung Header + Alamat + Perusahaan Control */}
                <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[260px]">
                      {editingGedung === group.gedung ? (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={gedungNameDraft}
                            onChange={(e) => setGedungNameDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleRenameGedung(group.gedung, gedungNameDraft);
                              } else if (e.key === 'Escape') {
                                setEditingGedung(null);
                              }
                            }}
                            autoFocus
                            className="h-8 px-2.5 text-xs font-semibold border border-blue-500 rounded bg-white text-slate-900"
                          />
                          <button
                            type="button"
                            onClick={() => handleRenameGedung(group.gedung, gedungNameDraft)}
                            className="px-2.5 py-1 text-xs font-medium text-white bg-blue-700 rounded hover:bg-blue-800"
                          >
                            Simpan
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingGedung(null)}
                            className="px-2 py-1 text-xs text-slate-600 hover:text-slate-900"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-semibold text-slate-900">
                            {group.gedung}
                          </h4>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingGedung(group.gedung);
                              setGedungNameDraft(group.gedung);
                            }}
                            className="text-[11px] text-blue-700 hover:underline whitespace-nowrap"
                          >
                            Ubah Nama
                          </button>
                        </div>
                      )}

                      <span className="text-xs text-slate-500 tabular-nums">
                        · {group.costs.length} utilitas · Total Rp {formatRupiah(group.grand)}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleAddCost(group.gedung)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-white border border-blue-200 rounded hover:bg-blue-50 whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Tambah Utilitas di Gedung Ini
                    </button>
                  </div>

                  {/* Alamat Gedung + Tambah / Kurang Perusahaan di Gedung Ini */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
                    <div className="lg:col-span-5 flex items-center gap-2">
                      <span className="text-[11px] font-medium text-slate-600 whitespace-nowrap">
                        Alamat Gedung:
                      </span>
                      <input
                        type="text"
                        value={group.address}
                        onChange={(e) =>
                          handleGedungAddressChange(group.gedung, e.target.value)
                        }
                        placeholder="Masukkan alamat lengkap gedung untuk Memo..."
                        className="flex-1 h-8 px-2.5 text-xs border border-slate-300 rounded bg-white text-slate-800"
                      />
                    </div>

                    <div className="lg:col-span-7 flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-medium text-slate-600 mr-1 whitespace-nowrap">
                        Perusahaan ({group.ptCols.length}):
                      </span>
                      {group.ptCols.map((pt) => (
                        <span
                          key={pt.id}
                          title={pt.namaPt}
                          className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-mono font-semibold bg-white border border-slate-300 rounded text-slate-800"
                        >
                          {pt.kodePt}
                          <button
                            type="button"
                            disabled={group.ptCols.length <= 1}
                            onClick={() => handleRemoveCompanyFromGedung(group.gedung, pt.id)}
                            title={
                              group.ptCols.length <= 1
                                ? 'Minimal 1 perusahaan per gedung'
                                : `Keluarkan ${pt.kodePt} dari ${group.gedung}`
                            }
                            className="text-slate-400 hover:text-red-600 disabled:opacity-30 ml-0.5 leading-none"
                          >
                            ×
                          </button>
                        </span>
                      ))}

                      <select
                        value=""
                        onChange={(e) =>
                          handleAddCompanyToGedung(group.gedung, e.target.value)
                        }
                        className="h-7 px-2 text-[11px] font-medium bg-blue-50 border border-blue-200 rounded text-blue-800"
                        aria-label={`Tambah perusahaan ke ${group.gedung}`}
                      >
                        <option value="">+ Tambah Perusahaan...</option>
                        {availableToAdd.map((c) => (
                          <option key={c.id} value={c.id}>
                            + {c.kodePt} — {c.namaPt}
                          </option>
                        ))}
                        <option value="__NEW__">+ Buat Perusahaan Baru...</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Tabel Khusus Gedung Ini */}
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-700 text-white font-semibold">
                        <th className="py-2 px-2.5 min-w-32">Nama ID</th>
                        <th className="py-2 px-2.5 min-w-28">ID Pelanggan</th>
                        <th className="py-2 px-2.5 min-w-32">Utilitas</th>
                        <th className="py-2 px-2.5 min-w-28">Keterangan</th>
                        <th className="py-2 px-2.5 text-right min-w-32">Jumlah/Bulan</th>
                        {group.ptCols.map((c) => (
                          <th key={c.id} className="py-2 px-2 text-right min-w-28">
                            {c.kodePt} ({allocInputMode === 'persen' ? '%' : 'Rp'})
                          </th>
                        ))}
                        <th className="py-2 px-2.5 text-center w-28">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {group.costs.map((cost) => {
                        const sumRowNom = group.ptCols.reduce((acc, pt) => {
                          const exactNom = cost.nominalAllocations?.[pt.id];
                          const pct = Number(cost.allocations?.[pt.id]) || 0;
                          const val =
                            exactNom !== undefined
                              ? Number(exactNom) || 0
                              : Math.round(((Number(cost.jumlahBayar) || 0) * pct) / 100);
                          return acc + val;
                        }, 0);
                        return (
                        <tr key={cost.id} className="hover:bg-slate-50 align-top">
                          <td className="py-2 px-2">
                            <input
                              type="text"
                              value={cost.namaId}
                              onChange={(e) =>
                                handleCostChange(cost.id, { namaId: e.target.value })
                              }
                              placeholder="-"
                              className="w-full h-8 px-2 text-xs border border-slate-200 rounded bg-white"
                            />
                          </td>
                          <td className="py-2 px-2">
                            <input
                              type="text"
                              value={cost.idPelanggan}
                              onChange={(e) =>
                                handleCostChange(cost.id, { idPelanggan: e.target.value })
                              }
                              placeholder="-"
                              className="w-full h-8 px-2 text-xs font-mono border border-slate-200 rounded bg-white"
                            />
                          </td>
                          <td className="py-2 px-2">
                            <input
                              type="text"
                              value={cost.keterangan}
                              onChange={(e) =>
                                handleCostChange(cost.id, { keterangan: e.target.value })
                              }
                              className="w-full h-8 px-2 text-xs font-medium border border-slate-200 rounded bg-white"
                            />
                          </td>
                          <td className="py-2 px-2">
                            <input
                              type="text"
                              value={cost.tipeBayar}
                              onChange={(e) =>
                                handleCostChange(cost.id, { tipeBayar: e.target.value })
                              }
                              className="w-full h-8 px-2 text-xs border border-slate-200 rounded bg-white"
                            />
                          </td>
                          <td className="py-2 px-2">
                            <input
                              type="text"
                              inputMode="numeric"
                              value={
                                cost.jumlahBayar > 0 ? formatRupiah(cost.jumlahBayar) : ''
                              }
                              placeholder="0"
                              onChange={(e) =>
                                handleCostChange(cost.id, {
                                  jumlahBayar:
                                    parseInt(e.target.value.replace(/[^\d]/g, ''), 10) ||
                                    0,
                                })
                              }
                              className="w-full h-8 px-2 text-xs font-mono font-semibold text-right tabular-nums border border-slate-200 rounded bg-white"
                            />
                            {allocInputMode === 'nominal' &&
                              sumRowNom > 0 &&
                              sumRowNom !== cost.jumlahBayar && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleSyncTotalFromNominals(cost.id, group.ptCols)
                                  }
                                  className="mt-1 w-full text-right text-[10px] font-medium text-blue-700 hover:underline whitespace-nowrap"
                                  title="Samakan Jumlah/Bulan dengan jumlah nominal PT di samping"
                                >
                                  Set Total: {formatRupiah(sumRowNom)}
                                </button>
                              )}
                          </td>
                          {group.ptCols.map((c) => {
                            const pct = Number(cost.allocations?.[c.id]) || 0;
                            const exactNom = cost.nominalAllocations?.[c.id];
                            const share =
                              exactNom !== undefined
                                ? Number(exactNom) || 0
                                : Math.round(((Number(cost.jumlahBayar) || 0) * pct) / 100);
                            return (
                              <td key={c.id} className="py-2 px-1.5 text-right">
                                {allocInputMode === 'persen' ? (
                                  <>
                                    <input
                                      type="number"
                                      step="0.01"
                                      min="0"
                                      value={pct || ''}
                                      placeholder="0"
                                      onChange={(e) =>
                                        handleCostAllocChange(cost.id, c.id, e.target.value)
                                      }
                                      className="w-full h-7 px-1.5 text-xs font-mono text-right tabular-nums border border-slate-200 rounded bg-white"
                                    />
                                    {share > 0 && (
                                      <div className="mt-0.5 text-[11px] font-mono text-slate-500 tabular-nums">
                                        {formatRupiah(share)}
                                      </div>
                                    )}
                                  </>
                                ) : (
                                  <>
                                    <input
                                      type="text"
                                      inputMode="numeric"
                                      value={share > 0 ? formatRupiah(share) : ''}
                                      placeholder="0"
                                      onChange={(e) =>
                                        handleCostNominalChange(
                                          cost.id,
                                          c.id,
                                          e.target.value
                                        )
                                      }
                                      className="w-full h-7 px-1.5 text-xs font-mono text-right tabular-nums border border-slate-200 rounded bg-white"
                                    />
                                    {pct > 0 && (
                                      <div className="mt-0.5 text-[11px] font-mono text-blue-700 tabular-nums">
                                        {formatPersen(pct)}
                                      </div>
                                    )}
                                  </>
                                )}
                              </td>
                            );
                          })}
                          <td className="py-2 px-2 text-center whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                disabled={computed.grandWeight <= 0}
                                onClick={() =>
                                  handleApplyConversionPctToCost(cost.id, group.gedung)
                                }
                                className="px-2 py-1 text-[11px] font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded hover:bg-blue-100 disabled:opacity-40"
                                title="Isi persentase baris ini proporsional dari hasil konversi Omset/Karyawan perusahaan di gedung ini"
                              >
                                % Konversi
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveCost(cost.id)}
                                className="p-1 text-slate-400 hover:text-red-600"
                                title="Hapus baris"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                        );
                      })}
                    </tbody>
                    <tfoot>
                      <tr className="bg-slate-100 border-t border-slate-300 font-semibold text-slate-900">
                        <td colSpan={4} className="py-2 px-3 text-center">
                          TOTAL — {group.gedung}
                        </td>
                        <td className="py-2 px-2.5 text-right font-mono tabular-nums text-blue-700">
                          Rp {formatRupiah(group.grand)}
                        </td>
                        {group.ptCols.map((c) => (
                          <td
                            key={c.id}
                            className="py-2 px-2 text-right font-mono tabular-nums"
                          >
                            {formatRupiah(group.perCompany[c.id] || 0)}
                          </td>
                        ))}
                        <td></td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            );
          })
        )}
      </section>

      {/* Grid Bawah: Notes + Pengaturan Memo Utilitas + ACC & Terapkan ke Master */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Catatan / Note Memo (Gambar 2 & 3) */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Note / Catatan Pembayaran (Untuk Memo Utilitas)
              </h3>
              <p className="text-xs text-slate-500">
                Ketentuan penagihan, rekening transfer, atau simulasi token listrik yang tercantum di bawah tabel memo.
              </p>
            </div>
            <button
              type="button"
              onClick={handleAddNote}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded hover:bg-blue-100 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Note
            </button>
          </div>

          <div className="space-y-3">
            {activeSem.notes.length === 0 ? (
              <div className="text-xs text-slate-500 py-4 text-center border border-dashed border-slate-200 rounded">
                Belum ada catatan. Klik Tambah Note untuk menambahkan.
              </div>
            ) : (
              activeSem.notes.map((note, idx) => (
                <div key={idx} className="flex items-start gap-2.5">
                  <span className="mt-2 font-mono text-xs font-semibold text-slate-500 w-5 shrink-0">
                    {idx + 1}.
                  </span>
                  <textarea
                    rows={2}
                    value={note}
                    onChange={(e) => handleUpdateNote(idx, e.target.value)}
                    className="flex-1 p-2.5 text-xs border border-slate-300 rounded-md bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveNote(idx)}
                    className="mt-2 p-1 text-slate-400 hover:text-red-600"
                    title="Hapus Note"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Metadata Memo Utilitas */}
          <div className="pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Nomor Memo Utilitas
              </label>
              <input
                type="text"
                value={activeSem.memoNomor}
                onChange={(e) => updateSemester({ memoNomor: e.target.value })}
                className="w-full h-9 px-2.5 text-xs font-mono border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Periode Memo
              </label>
              <input
                type="text"
                value={activeSem.periodeLabel}
                onChange={(e) => updateSemester({ periodeLabel: e.target.value })}
                className="w-full h-9 px-2.5 text-xs border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Tanggal Memo
              </label>
              <input
                type="date"
                value={activeSem.memoTanggal}
                onChange={(e) => updateSemester({ memoTanggal: e.target.value })}
                className="w-full h-9 px-2.5 text-xs font-mono border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Nama Penandatangan
              </label>
              <input
                type="text"
                value={activeSem.memoPenandatangan}
                onChange={(e) => updateSemester({ memoPenandatangan: e.target.value })}
                className="w-full h-9 px-2.5 text-xs border border-slate-300 rounded-md"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Alamat Cabang / Gedung (Untuk Redaksi Memo)
              </label>
              <input
                type="text"
                value={activeSem.alamat}
                onChange={(e) => updateSemester({ alamat: e.target.value })}
                className="w-full h-9 px-2.5 text-xs border border-slate-300 rounded-md"
              />
            </div>
          </div>
        </section>

        {/* Panel ACC Konversi, Export PDF Memo Utilitas, & Terapkan ke Master */}
        <section className="lg:col-span-5 space-y-4">
          {/* ACC & Export PDF Memo Utilitas (Gambar 3) */}
          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  ACC Konversi & Export Memo Utilitas
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Setelah konversi disetujui (ACC), Anda dapat mengekspor PDF Memo Utilitas lengkap beserta tabel pembagian dan catatan.
                </p>
              </div>
            </div>

            {activeSem.accApproved && activeSem.accBy && (
              <div className="px-3 py-2 bg-green-50 border border-green-200 rounded text-xs text-green-900">
                Disetujui (ACC) oleh <span className="font-semibold">{activeSem.accBy}</span>
                {activeSem.accByJabatan ? ` (${activeSem.accByJabatan})` : ''}
                {activeSem.accDate ? ` · ${formatTanggalIndo(activeSem.accDate)}` : ''}
              </div>
            )}

            {!canApprove && (
              <div className="px-3 py-2 bg-amber-50 border border-amber-200 rounded flex items-start gap-2 text-xs text-amber-900">
                <Lock className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                <span>
                  Akun Staff hanya untuk menginput dan memperbarui draf. Tombol ACC Konversi hanya dapat diakses oleh <span className="font-semibold">Manager</span> atau <span className="font-semibold">SPV</span>.
                </span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={!canApprove}
                onClick={handleToggleAcc}
                className={`flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap disabled:opacity-50 ${
                  activeSem.accApproved
                    ? 'bg-green-700 text-white hover:bg-green-800'
                    : 'bg-slate-900 text-white hover:bg-slate-800'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                {!canApprove
                  ? activeSem.accApproved
                    ? 'Sudah ACC (Manager/SPV)'
                    : 'Menunggu ACC Manager / SPV'
                  : activeSem.accApproved
                    ? 'Sudah ACC (Klik untuk Batalkan)'
                    : 'ACC Konversi Sekarang'}
              </button>

              <button
                type="button"
                onClick={() => setShowMemoPreview((p) => !p)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap"
              >
                <Eye className="w-4 h-4" />
                {showMemoPreview ? 'Tutup Pratinjau' : 'Pratinjau Memo'}
              </button>
            </div>

            <button
              type="button"
              disabled={!activeSem.accApproved}
              onClick={() =>
                downloadMemoUtilitasPdf(activeSem, visibleCosts, selectedGedung)
              }
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 disabled:opacity-40 transition-colors"
            >
              <Download className="w-4 h-4" />
              {activeSem.accApproved
                ? 'Export PDF Memo Utilitas'
                : 'ACC Terlebih Dahulu untuk Export PDF'}
            </button>
          </div>

          {/* Terapkan ke Master Pembebanan */}
          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Terapkan Persentase Konversi ke Master Pembebanan
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Perbarui Master Pembebanan agar saat input nota baru otomatis memakai persentase terbaru.
              </p>
            </div>

            <div className="space-y-2 max-h-40 overflow-y-auto border border-slate-200 rounded-md p-3 bg-slate-50">
              {mastersInArea.map((m) => (
                <label
                  key={m.id}
                  className="flex items-start gap-2.5 text-xs text-slate-800 cursor-pointer py-1"
                >
                  <input
                    type="checkbox"
                    checked={selectedMasterIds.includes(m.id)}
                    onChange={() => toggleTargetMaster(m.id)}
                    className="mt-0.5 w-4 h-4 rounded border-slate-300 text-blue-700"
                  />
                  <span>
                    <span className="font-semibold">{m.kota}</span> · {m.jenisTagihan} (
                    {m.gedung})
                  </span>
                </label>
              ))}
            </div>

            {applySuccessMsg && (
              <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-md text-xs text-green-800">
                <Check className="w-4 h-4 shrink-0" />
                <span>{applySuccessMsg}</span>
              </div>
            )}

            <button
              type="button"
              disabled={selectedMasterIds.length === 0 || computed.grandWeight <= 0}
              onClick={handleApplyToMaster}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 disabled:opacity-40 transition-colors"
            >
              <ArrowRightCircle className="w-4 h-4" />
              Terapkan ke Master ({selectedMasterIds.length} dipilih)
            </button>
          </div>
        </section>
      </div>

      {/* Pratinjau Dokumen MEMO UTILITAS (Gambar 3) */}
      {showMemoPreview && (
        <section className="bg-white border border-slate-300 rounded-lg p-4 sm:p-8 md:p-10 text-slate-900 space-y-5 overflow-x-auto">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <span className="text-xs font-medium text-slate-500">
              Pratinjau Dokumen Memo Utilitas
            </span>
            <button
              type="button"
              disabled={!activeSem.accApproved}
              onClick={() =>
                downloadMemoUtilitasPdf(activeSem, visibleCosts, selectedGedung)
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-700 rounded hover:bg-blue-800 disabled:opacity-40"
            >
              <Download className="w-3.5 h-3.5" />
              Export PDF
            </button>
          </div>

          <h3 className="text-center text-sm font-bold uppercase tracking-wide">
            MEMO UTILITAS
          </h3>

          <div className="text-xs space-y-0.5 max-w-md">
            <div className="grid grid-cols-12">
              <span className="col-span-3">Nomor</span>
              <span className="col-span-9 font-mono">: {activeSem.memoNomor}</span>
            </div>
            <div className="grid grid-cols-12">
              <span className="col-span-3">Tanggal</span>
              <span className="col-span-9">
                : {formatTanggalIndo(activeSem.memoTanggal)}
              </span>
            </div>
            <div className="grid grid-cols-12">
              <span className="col-span-3">Dari</span>
              <span className="col-span-9">: {activeSem.memoDari}</span>
            </div>
            <div className="grid grid-cols-12">
              <span className="col-span-3">Kepada</span>
              <span className="col-span-9">:</span>
            </div>
          </div>

          <div className="text-xs space-y-0.5">
            <p>Bagian Keuangan</p>
            {activeSem.companies.map((c) => (
              <p key={c.id}>{c.namaPt}</p>
            ))}
            <p>Di Tempat</p>
          </div>

          <div className="text-xs space-y-1">
            <p>Dengan Hormat,</p>
            <p className="leading-relaxed">
              Bersama ini kami ajukan biaya utilitas Cabang {activeSem.area}
              {selectedGedung !== 'ALL' ? ` (${selectedGedung})` : ''} periode{' '}
              {activeSem.periodeLabel} (periode tagihan bukan pembayaran) yang beralamat :
            </p>
            {gedungGroups.some((g) => g.address.trim() !== '') ? (
              <div className="space-y-0.5 pt-0.5">
                {gedungGroups
                  .map((g) => g.address.trim())
                  .filter(Boolean)
                  .map((addr, idx) => (
                    <p key={idx} className="leading-snug">
                      {idx + 1}. {addr}
                    </p>
                  ))}
              </div>
            ) : activeSem.alamat ? (
              <p className="leading-snug">{activeSem.alamat}</p>
            ) : null}
          </div>

          <div className="space-y-5">
            {gedungGroups.map((group) => (
              <div key={group.gedung} className="space-y-1.5">
                <p className="text-xs font-bold text-slate-900">{group.gedung}</p>
                <table className="w-full text-[11px] border-collapse border border-slate-900">
                  <thead>
                    <tr className="bg-slate-50 font-bold">
                      <th
                        rowSpan={2}
                        className="border border-slate-900 py-1 px-2 text-left align-middle"
                      >
                        Nama ID
                      </th>
                      <th
                        rowSpan={2}
                        className="border border-slate-900 py-1 px-2 text-left align-middle"
                      >
                        ID
                      </th>
                      <th
                        rowSpan={2}
                        className="border border-slate-900 py-1 px-2 text-left align-middle"
                      >
                        Utilitas
                      </th>
                      <th
                        rowSpan={2}
                        className="border border-slate-900 py-1 px-2 text-left align-middle w-36"
                      >
                        Jumlah Pembayaran/Bulan
                      </th>
                      <th
                        colSpan={group.ptCols.length}
                        className="border border-slate-900 py-0.5 px-2 text-center"
                      >
                        Dibebankan
                      </th>
                    </tr>
                    <tr className="bg-slate-50 font-bold">
                      {group.ptCols.map((c) => (
                        <th
                          key={c.id}
                          className="border border-slate-900 py-0.5 px-2 text-center font-mono"
                        >
                          {c.kodePt}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {group.costs.map((cost) => {
                      const activeAllocs = cost.allocations || {};
                      const activeNoms = cost.nominalAllocations || {};
                      const activeCount = group.ptCols.filter(
                        (pt) =>
                          (Number(activeAllocs[pt.id]) || 0) > 0 ||
                          (Number(activeNoms[pt.id]) || 0) > 0
                      ).length;
                      const hasSplit = activeCount > 1;
                      return (
                        <tr key={cost.id}>
                          <td className="border border-slate-900 py-1 px-2 align-middle">
                            {cost.namaId}
                          </td>
                          <td className="border border-slate-900 py-1 px-2 font-mono align-middle">
                            {cost.idPelanggan}
                          </td>
                          <td className="border border-slate-900 py-1 px-2 align-middle">
                            {cost.keterangan}
                          </td>
                          <td className="border border-slate-900 py-1 px-2 text-right font-mono tabular-nums align-middle">
                            {formatRupiah(cost.jumlahBayar)}
                          </td>
                          {group.ptCols.map((c) => {
                            const pct = Number(activeAllocs[c.id]) || 0;
                            const exactNom = activeNoms[c.id];
                            const share =
                              exactNom !== undefined
                                ? Number(exactNom) || 0
                                : Math.round(((Number(cost.jumlahBayar) || 0) * pct) / 100);
                            return (
                              <td
                                key={c.id}
                                className="border border-slate-900 p-0 text-right font-mono tabular-nums align-middle"
                              >
                                {pct > 0 || share > 0 ? (
                                  hasSplit ? (
                                    <div className="divide-y divide-slate-900">
                                      <div className="px-1.5 py-0.5 font-medium">
                                        {formatRupiah(share)}
                                      </div>
                                      <div className="px-1.5 py-0.5 text-[10px] bg-slate-300/75 text-slate-900 font-medium">
                                        {formatPersen(pct)}
                                      </div>
                                    </div>
                                  ) : (
                                    <div className="px-1.5 py-1 font-medium">
                                      {formatRupiah(share)}
                                    </div>
                                  )
                                ) : null}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                    <tr className="font-bold bg-slate-50">
                      <td
                        colSpan={3}
                        className="border border-slate-900 py-1 px-2 text-center uppercase"
                      >
                        TOTAL
                      </td>
                      <td className="border border-slate-900 py-1 px-2 text-right font-mono tabular-nums">
                        {formatRupiah(group.grand)}
                      </td>
                      {group.ptCols.map((c) => (
                        <td
                          key={c.id}
                          className="border border-slate-900 py-1 px-2 text-right font-mono tabular-nums"
                        >
                          {formatRupiah(group.perCompany[c.id] || 0)}
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            ))}
          </div>

          {activeSem.notes.length > 0 && (
            <div className="text-xs space-y-1">
              <p className="font-medium">Note :</p>
              {activeSem.notes.map((n, idx) => (
                <p key={idx} className="leading-relaxed">
                  {idx + 1}. {n}
                </p>
              ))}
            </div>
          )}

          <p className="text-xs">
            Demikian yang dapat kami sampaikan, atas perhatian dan kerjasamanya kami ucapkan terima kasih.
          </p>

          <div className="text-xs pt-2">
            <p className="mb-14">
              {activeSem.memoKota}, {formatTanggalIndo(activeSem.memoTanggal)}
            </p>
            <p className="font-medium">{activeSem.memoPenandatangan}</p>
          </div>
        </section>
      )}

      {/* Modal Tambah Tahun */}
      {showAddYearModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleAddYearSubmit}
            className="bg-white border border-slate-200 rounded-lg max-w-sm w-full p-6 space-y-4"
          >
            <h3 className="text-base font-semibold text-slate-900">
              Tambah Tahun Pembaharuan Data
            </h3>
            <p className="text-xs text-slate-500">
              Data tahun sebelumnya tetap tersimpan aman di database. Tahun baru untuk cabang{' '}
              <span className="font-semibold text-slate-800">{selectedCity}</span> akan menyalin daftar perusahaan & utilitas yang ada.
            </p>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Tahun Baru
              </label>
              <input
                type="number"
                required
                min="2020"
                max="2050"
                value={customYearInput}
                onChange={(e) =>
                  setCustomYearInput(parseInt(e.target.value, 10) || 2027)
                }
                className="w-full h-9 px-3 text-sm font-mono border border-slate-300 rounded-md"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddYearModal(false)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800"
              >
                Simpan Tahun
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Tambah Gedung Baru */}
      {showAddGedungModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleAddGedungSubmit}
            className="bg-white border border-slate-200 rounded-lg max-w-md w-full p-6 space-y-4"
          >
            <h3 className="text-base font-semibold text-slate-900">
              Tambah Gedung Baru — {activeSem.area}
            </h3>
            <p className="text-xs text-slate-500">
              Gedung baru akan dibuat sebagai tabel pembebanan terpisah lengkap dengan daftar perusahaan masing-masing.
            </p>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Nama Gedung *
              </label>
              <input
                type="text"
                required
                value={newGedungName}
                onChange={(e) => setNewGedungName(e.target.value)}
                placeholder="Contoh: Gedung Biru, Mess Kalimas..."
                className="w-full h-9 px-3 text-xs border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Alamat Gedung
              </label>
              <textarea
                rows={2}
                value={newGedungAddress}
                onChange={(e) => setNewGedungAddress(e.target.value)}
                placeholder="Alamat lengkap gedung untuk dicantumkan pada Memo Utilitas..."
                className="w-full p-2.5 text-xs border border-slate-300 rounded-md"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddGedungModal(false)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800"
              >
                Buat Gedung
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
