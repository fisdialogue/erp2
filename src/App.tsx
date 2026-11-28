import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  Building2,
  CalendarRange,
  Camera,
  Car,
  ChevronDown,
  ClipboardList,
  FileSignature,
  FileText,
  KeyRound,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  PackageCheck,
  Receipt,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { AdminUsersView } from './components/AdminUsersView';
import { AuthGateView } from './components/AuthGateView';
import { DashboardView } from './components/DashboardView';
import { DataPembagianView } from './components/DataPembagianView';
import { GeneratorCollectionView } from './components/GeneratorCollectionView';
import { InputRetribusiView } from './components/InputRetribusiView';
import { KwitansiPreviewView } from './components/KwitansiPreviewView';
import { MasterPembebananView } from './components/MasterPembebananView';
import { MasterSemesterView } from './components/MasterSemesterView';
import { MemoPreviewView } from './components/MemoPreviewView';
import { ProfileSettingsModal } from './components/ProfileSettingsModal';
import { SuratTugasView } from './components/SuratTugasView';
import { UpcomingModuleView } from './components/UpcomingModuleView';
import { UserAvatar } from './components/UserAvatar';
import { SEED_COLLECTION_DATABASE } from './data/collectionSeed';
import { SEED_DATABASE } from './data/seedData';
import { SEED_SURAT_TUGAS_DATABASE } from './data/suratTugasSeed';
import { ROLE_LABELS } from './data/usersSeed';
import type {
  ActiveTab,
  AppDatabase,
  AppSettings,
  CollectionDatabase,
  InputanRecord,
  MainModule,
  MasterUtility,
  SemesterConfig,
  SuratTugasDatabase,
  UserAccount,
} from './types';
import {
  calculateAllocationNominals,
  generateNoMemo,
  getYearFromDate,
} from './utils/formatters';

const RETRIBUSI_TABS: Array<{ id: ActiveTab; label: string; icon: typeof ClipboardList }> = [
  { id: 'input', label: 'Input Retribusi', icon: ClipboardList },
  { id: 'pembagian', label: 'Data Pembagian', icon: Layers },
  { id: 'memo', label: 'Cetak Memo', icon: FileText },
  { id: 'kwitansi', label: 'Cetak Kwitansi', icon: Receipt },
  { id: 'master', label: 'Master Pembebanan', icon: Building2 },
  { id: 'semester', label: 'Pembaharuan Data', icon: CalendarRange },
];

const UPCOMING_MODULES: Array<{
  id: Exclude<
    MainModule,
    'dashboard' | 'retribusi' | 'generator-collection' | 'surat-tugas' | 'admin-users'
  >;
  label: string;
  icon: typeof Car;
}> = [
  { id: 'asuransi-kendaraan', label: 'Asuransi Kendaraan', icon: Car },
  { id: 'asuransi-stok', label: 'Asuransi Stok', icon: PackageCheck },
  { id: 'pengajuan-supplier', label: 'Pengajuan Supplier', icon: Truck },
];

const TAB_TITLES: Record<ActiveTab, string> = {
  input: 'Input Nota Retribusi',
  pembagian: 'Data Pembagian Perusahaan',
  memo: 'Form Memo Tagihan',
  kwitansi: 'Cetak Kwitansi Perusahaan',
  master: 'Master Data Pembebanan',
  semester: 'Pembaharuan Data',
};

const MODULE_TITLES: Record<MainModule, string> = {
  dashboard: 'Dashboard FIS Enterprise',
  retribusi: 'Retribusi',
  'generator-collection': 'Generator Collection',
  'surat-tugas': 'Surat Tugas',
  'admin-users': 'Admin · Manajemen Akun & Jabatan',
  'asuransi-kendaraan': 'Asuransi Kendaraan',
  'asuransi-stok': 'Asuransi Stok',
  'pengajuan-supplier': 'Pengajuan Supplier',
};

const MODULE_ICONS: Record<MainModule, typeof LayoutDashboard> = {
  dashboard: Building2,
  retribusi: ClipboardList,
  'generator-collection': BarChart3,
  'surat-tugas': FileSignature,
  'admin-users': Users,
  'asuransi-kendaraan': Car,
  'asuransi-stok': PackageCheck,
  'pengajuan-supplier': Truck,
};

function mergeDbWithSeeds(rawDb: AppDatabase): AppDatabase {
  const seedByKey = new Map(
    SEED_DATABASE.semesters.map((s) => [`${s.area}::${s.tahun}`, s])
  );
  const existingKeys = new Set(
    (rawDb.semesters || []).map((s) => `${s.area}::${s.tahun}`)
  );
  const mergedSemesters = (rawDb.semesters || []).map((s) => {
    const seed = seedByKey.get(`${s.area}::${s.tahun}`);
    if (!seed) return s;
    return {
      ...s,
      gedungAddresses:
        s.gedungAddresses && Object.keys(s.gedungAddresses).length > 0
          ? s.gedungAddresses
          : seed.gedungAddresses,
      gedungCompanies:
        s.gedungCompanies && Object.keys(s.gedungCompanies).length > 0
          ? s.gedungCompanies
          : seed.gedungCompanies,
    };
  });
  SEED_DATABASE.semesters.forEach((seedSem) => {
    if (!existingKeys.has(`${seedSem.area}::${seedSem.tahun}`)) {
      mergedSemesters.push(seedSem);
    }
  });
  return {
    ...rawDb,
    settings: {
      ...rawDb.settings,
      dashboardWelcomeMessage:
        rawDb.settings?.dashboardWelcomeMessage ??
        SEED_DATABASE.settings.dashboardWelcomeMessage,
    },
    semesters: mergedSemesters,
    collection:
      rawDb.collection && Array.isArray(rawDb.collection.companies)
        ? rawDb.collection
        : SEED_COLLECTION_DATABASE,
    suratTugas:
      rawDb.suratTugas &&
      Array.isArray(rawDb.suratTugas.records) &&
      Array.isArray(rawDb.suratTugas.companies) &&
      Array.isArray(rawDb.suratTugas.personnel)
        ? rawDb.suratTugas
        : SEED_SURAT_TUGAS_DATABASE,
  };
}

export default function App() {
  // In-memory session token & current user (never persisted in localStorage/sessionStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [adminClaimed, setAdminClaimed] = useState(true);
  const [envPasscodeConfigured, setEnvPasscodeConfigured] = useState(false);
  const [usersList, setUsersList] = useState<UserAccount[]>([]);
  const [authBanner, setAuthBanner] = useState<string | null>(null);

  // Profile & password settings modal
  const [profileModalTab, setProfileModalTab] = useState<'profile' | 'password' | null>(
    null
  );
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [otherMenuOpen, setOtherMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement | null>(null);
  const otherMenuRef = useRef<HTMLDivElement | null>(null);

  const [db, setDb] = useState<AppDatabase>(SEED_DATABASE);
  const [isLoaded, setIsLoaded] = useState(false);
  const [activeModule, setActiveModule] = useState<MainModule>('dashboard');
  const [activeTab, setActiveTab] = useState<ActiveTab>('input');
  const [selectedDocNo, setSelectedDocNo] = useState<number>(10);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Close top bar dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
      if (otherMenuRef.current && !otherMenuRef.current.contains(e.target as Node)) {
        setOtherMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Check server auth setup status on mount
  useEffect(() => {
    let cancelled = false;
    fetch('/api/auth/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((status: { adminClaimed?: boolean; envPasscodeConfigured?: boolean } | null) => {
        if (!cancelled && status) {
          setAdminClaimed(Boolean(status.adminClaimed));
          setEnvPasscodeConfigured(Boolean(status.envPasscodeConfigured));
        }
      })
      .catch(() => {
        // ignore
      })
      .finally(() => {
        if (!cancelled) setAuthChecked(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Load DB and Users once authenticated
  useEffect(() => {
    if (!authToken) return;
    let cancelled = false;
    setIsLoaded(false);

    Promise.all([
      fetch('/api/db', {
        headers: { Authorization: `Bearer ${authToken}` },
      }),
      fetch('/api/users', {
        headers: { Authorization: `Bearer ${authToken}` },
      }),
    ])
      .then(async ([dbRes, usersRes]) => {
        if (dbRes.status === 401 || usersRes.status === 401) {
          if (!cancelled) {
            setAuthToken(null);
            setCurrentUser(null);
          }
          return;
        }
        const serverDb = dbRes.ok ? ((await dbRes.json()) as AppDatabase) : null;
        const usersPayload = usersRes.ok
          ? ((await usersRes.json()) as { users?: UserAccount[] })
          : null;

        if (!cancelled && serverDb && Array.isArray(serverDb.masters)) {
          const normalizedDb = mergeDbWithSeeds(serverDb);
          setDb(normalizedDb);
          const latestNo = normalizedDb.inputans.reduce((m, r) => Math.max(m, r.no), 0);
          if (latestNo > 0) setSelectedDocNo(latestNo);
        }
        if (!cancelled && usersPayload && Array.isArray(usersPayload.users)) {
          setUsersList(usersPayload.users);
        }
      })
      .catch(() => {
        // ignore
      })
      .finally(() => {
        if (!cancelled) setIsLoaded(true);
      });

    return () => {
      cancelled = true;
    };
  }, [authToken]);

  const handleAuthenticated = (token: string, user: UserAccount) => {
    setAuthToken(token);
    setCurrentUser(user);
    setAdminClaimed(true);
    setAuthBanner(null);
    setActiveModule('dashboard');
  };

  const handleLogout = () => {
    setAuthToken(null);
    setCurrentUser(null);
    setUsersList([]);
    setDb(SEED_DATABASE);
    setActiveModule('dashboard');
    setAuthBanner(null);
    setUserMenuOpen(false);
    setMobileMenuOpen(false);
  };

  const handleCurrentUserUpdated = (updated: UserAccount) => {
    setCurrentUser(updated);
    setUsersList((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
  };

  const persistDb = useCallback(
    (nextDb: AppDatabase) => {
      if (!authToken) return;
      const previousDb = db;
      setDb(nextDb);
      fetch('/api/db', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(nextDb),
      })
        .then(async (res) => {
          if (res.status === 401) {
            setAuthToken(null);
            setCurrentUser(null);
            return;
          }
          if (!res.ok) {
            const errBody = (await res.json().catch(() => ({}))) as { error?: string };
            setDb(previousDb);
            setAuthBanner(errBody.error || 'Perubahan ditolak oleh server.');
          }
        })
        .catch(() => {
          // ignore network failure
        });
    },
    [authToken, db]
  );

  const handleSaveInputan = (payload: {
    master: MasterUtility;
    tglInput: string;
    bulan: string;
    total: number;
    allocations?: { perusahaan: string; persentase: number; nominal: number }[];
  }): InputanRecord => {
    const nextNo = (db.inputans.reduce((m, r) => Math.max(m, r.no), 0) || 0) + 1;
    const kode = payload.master.kode || payload.master.kota;
    const currentCounter = db.settings.memoCounters[kode] ?? 0;
    const tahun = getYearFromDate(payload.tglInput);

    const shares =
      payload.allocations && payload.allocations.length > 0
        ? payload.allocations
        : calculateAllocationNominals(payload.total, payload.master.allocations);

    const pembagian = shares.map((s, idx) => ({
      id: `p-${nextNo}-${idx + 1}-${Date.now()}`,
      noInputan: nextNo,
      noMemo: generateNoMemo(kode, currentCounter + idx + 1, tahun),
      namaPt: s.perusahaan,
      persentase: s.persentase,
      nominal: s.nominal,
    }));

    const userCanAcc =
      currentUser?.role === 'admin' ||
      currentUser?.role === 'manager' ||
      currentUser?.role === 'spv';

    const newRecord: InputanRecord = {
      id: `inp-${Date.now()}`,
      no: nextNo,
      masterId: payload.master.id,
      kota: payload.master.kota,
      kode,
      jenis: payload.master.jenisTagihan,
      gedung: payload.master.gedung,
      idPelanggan: payload.master.noId,
      namaId: payload.master.namaId,
      alamat: payload.master.alamat,
      tglInput: payload.tglInput,
      bulan: payload.bulan,
      total: payload.total,
      pembagian,
      createdBy: currentUser?.nama,
      createdByJabatan: currentUser?.jabatan,
      accStatus: userCanAcc ? 'approved' : 'pending',
      accBy: userCanAcc ? currentUser?.nama : undefined,
      accByJabatan: userCanAcc ? currentUser?.jabatan : undefined,
      accDate: userCanAcc ? new Date().toISOString().slice(0, 10) : undefined,
    };

    const nextDb: AppDatabase = {
      ...db,
      inputans: [...db.inputans, newRecord],
      settings: {
        ...db.settings,
        memoCounters: {
          ...db.settings.memoCounters,
          [kode]: currentCounter + shares.length,
        },
      },
    };

    persistDb(nextDb);
    setSelectedDocNo(nextNo);
    return newRecord;
  };

  const handleApproveInputan = (id: string, approve: boolean) => {
    if (
      currentUser?.role !== 'admin' &&
      currentUser?.role !== 'manager' &&
      currentUser?.role !== 'spv'
    ) {
      return;
    }
    const nextInputans = db.inputans.map((inp) => {
      if (inp.id !== id) return inp;
      return {
        ...inp,
        accStatus: approve ? ('approved' as const) : ('pending' as const),
        accBy: approve ? currentUser?.nama : undefined,
        accByJabatan: approve ? currentUser?.jabatan : undefined,
        accDate: approve ? new Date().toISOString().slice(0, 10) : undefined,
      };
    });
    persistDb({ ...db, inputans: nextInputans });
  };

  const handleDeleteInputan = (id: string) => {
    const nextInputans = db.inputans.filter((i) => i.id !== id);
    persistDb({ ...db, inputans: nextInputans });
  };

  const handleSaveMaster = (master: MasterUtility) => {
    const exists = db.masters.some((m) => m.id === master.id);
    const nextMasters = exists
      ? db.masters.map((m) => (m.id === master.id ? master : m))
      : [...db.masters, master];
    persistDb({ ...db, masters: nextMasters });
  };

  const handleDeleteMaster = (id: string) => {
    persistDb({
      ...db,
      masters: db.masters.filter((m) => m.id !== id),
    });
  };

  const handleUpdateSettings = (settings: AppSettings) => {
    persistDb({ ...db, settings });
  };

  const handleSaveSemester = (config: SemesterConfig) => {
    const exists = db.semesters.some((s) => s.id === config.id);
    const nextSemesters = exists
      ? db.semesters.map((s) => (s.id === config.id ? config : s))
      : [...db.semesters, config];
    persistDb({ ...db, semesters: nextSemesters });
  };

  const handleApplyToMasters = (
    targetMasterIds: string[],
    allocations: { perusahaan: string; persentase: number; nominalRef: number }[]
  ) => {
    const nextMasters = db.masters.map((m) => {
      if (!targetMasterIds.includes(m.id)) return m;
      return {
        ...m,
        allocations: allocations.map((a, idx) => ({
          id: `a-${m.id}-${Date.now()}-${idx}`,
          perusahaan: a.perusahaan,
          persentase: a.persentase,
          nominalRef: a.nominalRef,
        })),
      };
    });
    persistDb({ ...db, masters: nextMasters });
  };

  const handleSaveCollection = (nextCollection: CollectionDatabase) => {
    persistDb({ ...db, collection: nextCollection });
  };

  const handleSaveSuratTugas = (nextSuratTugas: SuratTugasDatabase) => {
    persistDb({ ...db, suratTugas: nextSuratTugas });
  };

  const navigateModule = (module: MainModule, retribusiTab?: ActiveTab) => {
    setActiveModule(module);
    if (module === 'retribusi' && retribusiTab) {
      setActiveTab(retribusiTab);
    }
    setMobileMenuOpen(false);
    setOtherMenuOpen(false);
  };

  const openMemoFor = (noInputan: number) => {
    setSelectedDocNo(noInputan);
    setActiveModule('retribusi');
    setActiveTab('memo');
  };

  const openKwitansiFor = (noInputan: number) => {
    setSelectedDocNo(noInputan);
    setActiveModule('retribusi');
    setActiveTab('kwitansi');
  };

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="text-sm text-slate-500">Memuat FIS Enterprise...</div>
      </div>
    );
  }

  if (!authToken || !currentUser) {
    return (
      <AuthGateView
        adminClaimed={adminClaimed}
        envPasscodeConfigured={envPasscodeConfigured}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  const ActiveIcon = MODULE_ICONS[activeModule];
  const isUpcomingActive =
    activeModule === 'asuransi-kendaraan' ||
    activeModule === 'asuransi-stok' ||
    activeModule === 'pengajuan-supplier';

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f7fa] text-slate-900 overflow-x-hidden">
      {/* Row 1: Top Dark Navy Navigation Bar matching Gambar 2 */}
      <header className="no-print bg-[#061829] text-white border-b border-white/10 sticky top-0 z-40">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-4 lg:px-6 h-14 flex items-center justify-between gap-3">
          {/* Left: FIS Logo + Single-Line Module Navigation */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 -ml-1 text-slate-300 hover:text-white rounded"
              aria-label="Buka Menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => navigateModule('dashboard')}
              className="flex items-center gap-2.5 shrink-0 pr-2 group"
            >
              <div className="h-9 w-11 rounded bg-white px-1 py-0.5 flex items-center justify-center shrink-0 shadow-xs">
                <img
                  src="/assets/aistudio/FIS-Logo-Graphic-Representation-PNG_5c23ca04.png"
                  alt="Logo FIS"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain"
                />
              </div>
              <span className="font-display font-bold text-sm text-white whitespace-nowrap hidden sm:inline group-hover:text-cyan-200 transition-colors">
                FIS Enterprise
              </span>
            </button>

            <nav className="hidden lg:flex items-center gap-1 ml-2">
              <button
                type="button"
                onClick={() => navigateModule('dashboard')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeModule === 'dashboard'
                    ? 'bg-white/15 text-white'
                    : 'text-slate-300 hover:text-white hover:bg-white/10'
                }`}
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                <span>Dashboard</span>
              </button>

              <button
                type="button"
                onClick={() => navigateModule('retribusi', activeTab)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeModule === 'retribusi'
                    ? 'bg-teal-600 text-white'
                    : 'text-slate-300 hover:text-white hover:bg-white/10'
                }`}
              >
                <ClipboardList className="w-3.5 h-3.5" />
                <span>Retribusi</span>
              </button>

              <button
                type="button"
                onClick={() => navigateModule('generator-collection')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeModule === 'generator-collection'
                    ? 'bg-teal-600 text-white'
                    : 'text-slate-300 hover:text-white hover:bg-white/10'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Generator Collection</span>
              </button>

              <button
                type="button"
                onClick={() => navigateModule('surat-tugas')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeModule === 'surat-tugas'
                    ? 'bg-teal-600 text-white'
                    : 'text-slate-300 hover:text-white hover:bg-white/10'
                }`}
              >
                <FileSignature className="w-3.5 h-3.5" />
                <span>Surat Tugas</span>
              </button>

              {/* Modul Lainnya Dropdown */}
              <div className="relative" ref={otherMenuRef}>
                <button
                  type="button"
                  onClick={() => setOtherMenuOpen((p) => !p)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    isUpcomingActive
                      ? 'bg-teal-600 text-white'
                      : 'text-slate-300 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <PackageCheck className="w-3.5 h-3.5" />
                  <span>Modul Lainnya</span>
                  <ChevronDown className="w-3.5 h-3.5 opacity-80" />
                </button>

                {otherMenuOpen && (
                  <div className="absolute left-0 mt-1.5 w-52 bg-white text-slate-900 border border-slate-200 rounded-lg shadow-lg py-1.5 z-50">
                    {UPCOMING_MODULES.map((mod) => {
                      const Icon = mod.icon;
                      return (
                        <button
                          key={mod.id}
                          type="button"
                          onClick={() => navigateModule(mod.id)}
                          className={`w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-left hover:bg-slate-100 ${
                            activeModule === mod.id ? 'text-teal-700 bg-teal-50/70' : 'text-slate-700'
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0" />
                          <span>{mod.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {currentUser.role === 'admin' && (
                <button
                  type="button"
                  onClick={() => navigateModule('admin-users')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    activeModule === 'admin-users'
                      ? 'bg-teal-600 text-white'
                      : 'text-slate-300 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Manajemen Akun</span>
                </button>
              )}
            </nav>
          </div>

          {/* Right: User Profile Avatar + Dropdown Menu */}
          <div className="relative shrink-0" ref={userMenuRef}>
            <button
              type="button"
              onClick={() => setUserMenuOpen((p) => !p)}
              className="flex items-center gap-2.5 px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 transition-colors"
            >
              <UserAvatar
                nama={currentUser.nama}
                avatarUrl={currentUser.avatarUrl}
                size="sm"
              />
              <div className="hidden sm:block text-left max-w-[160px] pr-0.5">
                <div className="text-xs font-semibold text-white truncate leading-tight">
                  {currentUser.nama}
                </div>
                <div className="text-[10px] text-cyan-200 truncate leading-tight">
                  {currentUser.jabatan}
                </div>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-300 shrink-0" />
            </button>

            {userMenuOpen && (
              <div className="absolute right-0 mt-2 w-64 bg-white text-slate-900 border border-slate-200 rounded-lg shadow-lg overflow-hidden z-50">
                <div className="p-3.5 bg-slate-50 border-b border-slate-200 flex items-center gap-3">
                  <UserAvatar
                    nama={currentUser.nama}
                    avatarUrl={currentUser.avatarUrl}
                    size="md"
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 truncate">
                      {currentUser.nama}
                    </div>
                    <div className="text-[11px] text-slate-600 truncate">
                      {currentUser.jabatan}
                    </div>
                    <div className="text-[10px] font-medium text-teal-700 mt-0.5">
                      {ROLE_LABELS[currentUser.role]}
                      {currentUser.nik ? ` · NIK ${currentUser.nik}` : ''}
                    </div>
                  </div>
                </div>

                <div className="py-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      setProfileModalTab('profile');
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 text-left"
                  >
                    <Camera className="w-4 h-4 text-teal-700" />
                    <span>Pengaturan Foto &amp; Profil</span>
                  </button>

                  {currentUser.id !== 'usr-env-admin' && (
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        setProfileModalTab('password');
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 text-left"
                    >
                      <KeyRound className="w-4 h-4 text-slate-600" />
                      <span>Ubah Password</span>
                    </button>
                  )}

                  {currentUser.role === 'admin' && (
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        navigateModule('admin-users');
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 text-left"
                    >
                      <Users className="w-4 h-4 text-slate-600" />
                      <span>Manajemen Akun &amp; Jabatan</span>
                    </button>
                  )}

                  <div className="my-1 border-t border-slate-200" />

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-red-700 hover:bg-red-50 text-left"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Keluar dari Akun</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Row 2: White Sub-Header Context Strip matching Gambar 2 */}
      <div className="no-print bg-white border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-4 lg:px-6 py-2 sm:py-2.5 flex flex-wrap items-center justify-between gap-3">
          {/* Left: Teal Icon Badge + Active Context Breadcrumb */}
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-[#009688] text-white flex items-center justify-center shrink-0">
              <ActiveIcon className="w-4 h-4" />
            </div>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 hidden sm:inline whitespace-nowrap">
                FIS Enterprise
              </span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              {activeModule === 'retribusi' ? (
                <>
                  <span className="text-slate-600 whitespace-nowrap">Retribusi</span>
                  <span className="text-slate-300">/</span>
                  <h1 className="font-display text-sm sm:text-base font-semibold text-slate-900 truncate">
                    {TAB_TITLES[activeTab]}
                  </h1>
                </>
              ) : (
                <h1 className="font-display text-sm sm:text-base font-semibold text-slate-900 truncate">
                  {MODULE_TITLES[activeModule]}
                </h1>
              )}
            </div>
          </div>

          {/* Right: Departement & Level Context Fields */}
          <div className="hidden md:flex items-center gap-2.5 shrink-0">
            <div className="px-3 py-1 bg-slate-50 border border-slate-200 rounded-md min-w-[130px]">
              <div className="text-[10px] font-semibold text-slate-400 tracking-wide">
                DEPARTEMENT
              </div>
              <div className="text-xs font-medium text-slate-800 truncate">
                Finance Support
              </div>
            </div>
            <div className="px-3 py-1 bg-slate-50 border border-slate-200 rounded-md min-w-[120px]">
              <div className="text-[10px] font-semibold text-slate-400 tracking-wide">
                LEVEL
              </div>
              <div className="text-xs font-medium text-slate-800 truncate">
                {ROLE_LABELS[currentUser.role]}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: Retribusi Sub-Navigation Bar when inside Retribusi module */}
      {activeModule === 'retribusi' && (
        <div className="no-print bg-slate-50 border-b border-slate-200 px-3 sm:px-4 lg:px-6 overflow-x-auto scrollbar-none">
          <div className="max-w-[1440px] mx-auto flex items-center gap-1.5 py-2">
            {RETRIBUSI_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 sm:gap-2 px-3 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#061829] text-white'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-72 bg-[#061829] text-white h-full flex flex-col">
            <div className="h-14 px-4 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-10 rounded bg-white p-1 flex items-center justify-center">
                  <img
                    src="/assets/aistudio/FIS-Logo-Graphic-Representation-PNG_5c23ca04.png"
                    alt="Logo FIS"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                  />
                </div>
                <span className="font-display font-bold text-sm text-white">
                  FIS Enterprise
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-slate-300 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 p-3 space-y-1 overflow-y-auto text-xs">
              <button
                type="button"
                onClick={() => navigateModule('dashboard')}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-md font-medium ${
                  activeModule === 'dashboard'
                    ? 'bg-teal-600 text-white'
                    : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Dashboard</span>
              </button>

              <button
                type="button"
                onClick={() => navigateModule('retribusi', activeTab)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-md font-medium ${
                  activeModule === 'retribusi'
                    ? 'bg-teal-600 text-white'
                    : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                <ClipboardList className="w-4 h-4" />
                <span>Retribusi</span>
              </button>

              <button
                type="button"
                onClick={() => navigateModule('generator-collection')}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-md font-medium ${
                  activeModule === 'generator-collection'
                    ? 'bg-teal-600 text-white'
                    : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                <BarChart3 className="w-4 h-4" />
                <span>Generator Collection</span>
              </button>

              <button
                type="button"
                onClick={() => navigateModule('surat-tugas')}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-md font-medium ${
                  activeModule === 'surat-tugas'
                    ? 'bg-teal-600 text-white'
                    : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                <FileSignature className="w-4 h-4" />
                <span>Surat Tugas</span>
              </button>

              {currentUser.role === 'admin' && (
                <button
                  type="button"
                  onClick={() => navigateModule('admin-users')}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-md font-medium ${
                    activeModule === 'admin-users'
                      ? 'bg-teal-600 text-white'
                      : 'text-slate-200 hover:bg-white/10'
                  }`}
                >
                  <Users className="w-4 h-4" />
                  <span>Manajemen Akun</span>
                </button>
              )}

              <div className="pt-3 mt-2 border-t border-white/10 space-y-1">
                <div className="px-3 pb-1 text-[11px] text-slate-400">Modul Lainnya</div>
                {UPCOMING_MODULES.map((mod) => {
                  const Icon = mod.icon;
                  return (
                    <button
                      key={mod.id}
                      type="button"
                      onClick={() => navigateModule(mod.id)}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md font-medium ${
                        activeModule === mod.id
                          ? 'bg-teal-600 text-white'
                          : 'text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{mod.label}</span>
                    </button>
                  );
                })}
              </div>
            </nav>

            <div className="p-4 border-t border-white/10 space-y-2.5 bg-black/20">
              <div className="flex items-center gap-2.5">
                <UserAvatar
                  nama={currentUser.nama}
                  avatarUrl={currentUser.avatarUrl}
                  size="sm"
                />
                <div className="min-w-0 text-xs">
                  <div className="font-semibold text-white truncate">{currentUser.nama}</div>
                  <div className="text-[11px] text-cyan-200 truncate">
                    {currentUser.jabatan}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setProfileModalTab('profile');
                  }}
                  className="flex-1 py-1.5 px-2 text-[11px] font-medium bg-white/10 hover:bg-white/20 rounded text-white"
                >
                  Foto &amp; Profil
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex-1 py-1.5 px-2 text-[11px] font-medium bg-red-600/80 hover:bg-red-600 rounded text-white"
                >
                  Keluar
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Viewport */}
      <main className="flex-1 p-3 sm:p-4 lg:p-6 pb-20 lg:pb-6 max-w-[1440px] w-full mx-auto min-w-0">
        {authBanner && (
          <div className="no-print mb-5 flex items-center justify-between gap-3 px-4 py-3 bg-red-50 border border-red-200 rounded-md text-xs text-red-900">
            <span>{authBanner}</span>
            <button
              type="button"
              onClick={() => setAuthBanner(null)}
              className="p-0.5 text-red-700 hover:text-red-900"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {!isLoaded && db.masters.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-lg p-8 space-y-3">
            <div className="h-5 bg-slate-200 rounded w-1/3" />
            <div className="h-10 bg-slate-100 rounded w-full" />
            <div className="h-10 bg-slate-100 rounded w-full" />
          </div>
        ) : (
          <>
            {activeModule === 'dashboard' && (
              <DashboardView
                db={db}
                currentUser={currentUser}
                onNavigateModule={navigateModule}
                onOpenMemo={openMemoFor}
                onOpenKwitansi={openKwitansiFor}
                onOpenProfileSettings={() => setProfileModalTab('profile')}
              />
            )}

            {activeModule === 'retribusi' && (
              <>
                {activeTab === 'input' && (
                  <InputRetribusiView
                    masters={db.masters}
                    inputans={db.inputans}
                    memoCounters={db.settings.memoCounters}
                    currentUser={currentUser}
                    onSaveInputan={handleSaveInputan}
                    onDeleteInputan={handleDeleteInputan}
                    onApproveInputan={handleApproveInputan}
                    onOpenMemo={openMemoFor}
                    onOpenKwitansi={openKwitansiFor}
                  />
                )}

                {activeTab === 'pembagian' && (
                  <DataPembagianView
                    inputans={db.inputans}
                    onOpenMemo={openMemoFor}
                    onOpenKwitansi={openKwitansiFor}
                  />
                )}

                {activeTab === 'memo' && (
                  <MemoPreviewView
                    inputans={db.inputans}
                    selectedNo={selectedDocNo}
                    onSelectNo={setSelectedDocNo}
                    settings={db.settings}
                    onUpdateSettings={handleUpdateSettings}
                  />
                )}

                {activeTab === 'kwitansi' && (
                  <KwitansiPreviewView
                    inputans={db.inputans}
                    selectedNo={selectedDocNo}
                    onSelectNo={setSelectedDocNo}
                    settings={db.settings}
                  />
                )}

                {activeTab === 'master' && (
                  <MasterPembebananView
                    masters={db.masters}
                    settings={db.settings}
                    onSaveMaster={handleSaveMaster}
                    onDeleteMaster={handleDeleteMaster}
                    onUpdateSettings={handleUpdateSettings}
                  />
                )}

                {activeTab === 'semester' && (
                  <MasterSemesterView
                    semesters={db.semesters}
                    masters={db.masters}
                    currentUser={currentUser}
                    onSaveSemester={handleSaveSemester}
                    onApplyToMasters={handleApplyToMasters}
                  />
                )}
              </>
            )}

            {activeModule === 'generator-collection' && (
              <GeneratorCollectionView
                collection={db.collection}
                onSaveCollection={handleSaveCollection}
              />
            )}

            {activeModule === 'surat-tugas' && (
              <SuratTugasView
                suratTugas={db.suratTugas}
                currentUser={currentUser}
                usersList={usersList}
                onSaveSuratTugas={handleSaveSuratTugas}
              />
            )}

            {activeModule === 'admin-users' && currentUser.role === 'admin' && (
              <AdminUsersView
                users={usersList}
                currentUser={currentUser}
                authToken={authToken}
                settings={db.settings}
                onUpdateSettings={handleUpdateSettings}
                onUsersChanged={setUsersList}
                onCurrentUserUpdated={handleCurrentUserUpdated}
              />
            )}

            {(activeModule === 'asuransi-kendaraan' ||
              activeModule === 'asuransi-stok' ||
              activeModule === 'pengajuan-supplier') && (
              <UpcomingModuleView
                moduleId={activeModule}
                onGoToDashboard={() => navigateModule('dashboard')}
                onGoToRetribusi={() => navigateModule('retribusi', 'input')}
              />
            )}
          </>
        )}
      </main>

      {/* Mobile & Portrait Tablet Bottom Navigation Bar */}
      <nav
        aria-label="Navigasi Mobile"
        className="no-print lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div className="grid grid-cols-5 h-[60px] max-w-2xl mx-auto">
          <button
            type="button"
            onClick={() => navigateModule('dashboard')}
            className={`flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors ${
              activeModule === 'dashboard'
                ? 'text-teal-700 font-semibold'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <LayoutDashboard className="w-5 h-5" />
            <span>Dashboard</span>
          </button>

          <button
            type="button"
            onClick={() => navigateModule('retribusi', activeTab)}
            className={`flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors ${
              activeModule === 'retribusi'
                ? 'text-teal-700 font-semibold'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <ClipboardList className="w-5 h-5" />
            <span>Retribusi</span>
          </button>

          <button
            type="button"
            onClick={() => navigateModule('generator-collection')}
            className={`flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors ${
              activeModule === 'generator-collection'
                ? 'text-teal-700 font-semibold'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <BarChart3 className="w-5 h-5" />
            <span>Collection</span>
          </button>

          <button
            type="button"
            onClick={() => navigateModule('surat-tugas')}
            className={`flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors ${
              activeModule === 'surat-tugas'
                ? 'text-teal-700 font-semibold'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <FileSignature className="w-5 h-5" />
            <span>Surat Tugas</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className={`flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors ${
              mobileMenuOpen || activeModule === 'admin-users' || isUpcomingActive
                ? 'text-teal-700 font-semibold'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <Menu className="w-5 h-5" />
            <span>Lainnya</span>
          </button>
        </div>
      </nav>

      {/* Modal Pengaturan Foto Profil & Password */}
      {profileModalTab && (
        <ProfileSettingsModal
          currentUser={currentUser}
          authToken={authToken}
          initialTab={profileModalTab}
          onUserUpdated={handleCurrentUserUpdated}
          onClose={() => setProfileModalTab(null)}
        />
      )}
    </div>
  );
}
