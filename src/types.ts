export interface CompanyAllocation {
  id: string;
  perusahaan: string;
  persentase: number;
  nominalRef: number;
}

export interface MasterUtility {
  id: string;
  kota: string;
  kode: string;
  jenisTagihan: string;
  gedung: string;
  alamat: string;
  namaId: string;
  noId: string;
  allocations: CompanyAllocation[];
}

export interface PembagianItem {
  id: string;
  noInputan: number;
  noMemo: string;
  namaPt: string;
  persentase: number;
  nominal: number;
}

export type UserRole = 'admin' | 'manager' | 'spv' | 'staff';

export interface UserAccount {
  id: string;
  username: string;
  nik: string;
  nama: string;
  jabatan: string;
  role: UserRole;
  active: boolean;
  hasPassword: boolean;
  avatarUrl?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface InputanRecord {
  id: string;
  no: number;
  masterId: string;
  kota: string;
  kode: string;
  jenis: string;
  gedung: string;
  idPelanggan: string;
  namaId: string;
  alamat: string;
  tglInput: string; // e.g. "2026-07-16"
  bulan: string;    // e.g. "Juni 2026"
  total: number;
  pembagian: PembagianItem[];
  createdBy?: string;
  createdByJabatan?: string;
  accStatus?: 'pending' | 'approved' | 'rejected';
  accBy?: string;
  accByJabatan?: string;
  accDate?: string;
}

export interface SemesterCompanyRow {
  id: string;
  kodePt: string;
  namaPt: string;
  omsetBulanan: number[]; // 12 months (Jan..Des)
  karyawan: number;
  sewa: boolean;
  manualPersen?: number;
}

export interface SemesterCostItem {
  id: string;
  gedung: string;
  idPelanggan: string;
  namaId: string;
  keterangan: string;
  tipeBayar: string;
  jumlahBayar: number;
  allocations?: Record<string, number>; // companyId -> %
  nominalAllocations?: Record<string, number>; // companyId -> exact Rp when entered manually
}

export interface SemesterConfig {
  id: string;
  tahun: number;
  semester?: 1 | 2;
  periodeLabel: string;
  evaluasiRentang: '12bulan' | 'sem1' | 'sem2';
  area: string;
  alamat: string;
  metode: 'omset' | 'karyawan' | 'manual';
  hanyaYangSewa: boolean;
  accApproved: boolean;
  accDate?: string;
  accBy?: string;
  accByJabatan?: string;
  memoNomor: string;
  memoTanggal: string;
  memoDari: string;
  memoPenandatangan: string;
  memoKota: string;
  notes: string[];
  gedungCompanies?: Record<string, string[]>;
  gedungAddresses?: Record<string, string>;
  companies: SemesterCompanyRow[];
  costs: SemesterCostItem[];
  updatedAt: string;
}

export interface AppSettings {
  kotaPenandatangan: string;
  namaPenandatangan: string;
  memoCounters: Record<string, number>;
  dashboardWelcomeMessage?: string;
}

export type CollectionCategory =
  | 'pabrikan'
  | 'distributor-online'
  | 'distributor'
  | 'jasa';

export interface CollectionEntryRow {
  id: string;
  tgl: string; // YYYY-MM-DD
  target: number;
  realisasi: number;
}

export interface CollectionCategoryMapping {
  category: CollectionCategory;
  source: 'main' | 'ds' | 'distributor';
  displayCode?: string;
}

export interface CollectionCompany {
  id: string;
  kode: string;
  nama: string;
  hasDualSegment: boolean;
  categories: CollectionCategoryMapping[];
  entriesByMonth: Record<string, CollectionEntryRow[]>;
  dsEntriesByMonth?: Record<string, CollectionEntryRow[]>;
  distEntriesByMonth?: Record<string, CollectionEntryRow[]>;
}

export interface CollectionDatabase {
  companies: CollectionCompany[];
}

export interface SuratTugasPerson {
  id: string;
  nama: string;
  nik: string;
  jabatan: string;
  isSigner?: boolean;
}

export interface SuratTugasCompany {
  id: string;
  kode: string;
  nama: string;
}

export interface SuratTugasMember {
  personId: string;
  nama: string;
  nik: string;
  jabatan: string;
}

export interface SuratTugasRecord {
  id: string;
  no: number;
  perusahaanKode: string;
  perusahaanNama: string;
  noSurat: string;
  keperluan: string;
  departement: string;
  members: SuratTugasMember[];
  tanggal: string; // YYYY-MM-DD
  atasanNama: string;
  atasanJabatan: string;
  createdBy?: string;
}

export interface SuratTugasDatabase {
  records: SuratTugasRecord[];
  companies: SuratTugasCompany[];
  personnel: SuratTugasPerson[];
  lastCounter: number;
}

export interface AppDatabase {
  masters: MasterUtility[];
  inputans: InputanRecord[];
  semesters: SemesterConfig[];
  settings: AppSettings;
  collection?: CollectionDatabase;
  suratTugas?: SuratTugasDatabase;
  asuransiKendaraan?: unknown[];
  asuransiStok?: unknown[];
  pengajuanSupplier?: unknown[];
}

export type MainModule =
  | 'dashboard'
  | 'retribusi'
  | 'generator-collection'
  | 'surat-tugas'
  | 'admin-users'
  | 'asuransi-kendaraan'
  | 'asuransi-stok'
  | 'pengajuan-supplier';

export type ActiveTab =
  | 'input'
  | 'pembagian'
  | 'memo'
  | 'kwitansi'
  | 'master'
  | 'semester';


