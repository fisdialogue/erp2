import type {
  SuratTugasCompany,
  SuratTugasDatabase,
  SuratTugasMember,
  SuratTugasPerson,
  SuratTugasRecord,
} from '../types';

export const SEED_SURAT_TUGAS_COMPANIES: SuratTugasCompany[] = [
  { id: 'stc-bln', nama: 'PT. Bahtera Laju Nusantara', kode: 'BLN' },
  { id: 'stc-bcl', nama: 'CV. Bangun Citra Lestari', kode: 'BCL' },
  { id: 'stc-imma', nama: 'CV. Immanuel Kniting', kode: 'IMMA' },
  { id: 'stc-kkn', nama: 'CV. Karya Kreasi Nusantara', kode: 'KKN' },
  { id: 'stc-raj', nama: 'PT. Rabat Abadi Jaya', kode: 'RAJ' },
  { id: 'stc-sab', nama: 'CV. Sinar Anak Bangsa', kode: 'SAB' },
  { id: 'stc-trn', nama: 'PT. Tirai Pelangi Nusantara', kode: 'TRN' },
  { id: 'stc-kgh', nama: 'CV. Karya Generasi Hebat', kode: 'KGH' },
  { id: 'stc-wkm', nama: 'PT. Wahana Kasih Mulia', kode: 'WKM' },
  { id: 'stc-kab', nama: 'CV. Karya Anak Bangsa', kode: 'KAB' },
  { id: 'stc-dpp', nama: 'CV. Dialogue Putra Prima', kode: 'DPP' },
  { id: 'stc-pka', nama: 'CV. Pelangi Kasih Anugrah', kode: 'PKA' },
  { id: 'stc-dgu', nama: 'PT. Dialogue Garmindo Utama', kode: 'DGU' },
  { id: 'stc-prs', nama: 'PT. Putera Raja Sejahtera', kode: 'PRS' },
  { id: 'stc-cia', nama: 'CV. Creative Indo Apparel', kode: 'CIA' },
  { id: 'stc-mk', nama: 'CV. Muara Kasih', kode: 'MK' },
  { id: 'stc-cbp', nama: 'PT. CHINTAKA BUMI PERTIWI', kode: 'CBP' },
  { id: 'stc-ks', nama: 'CV. KASIH SEJATI', kode: 'KS' },
  { id: 'stc-dsg', nama: 'CV. DUTA SETIA GARMEN', kode: 'DSG' },
  { id: 'stc-hut', nama: 'PT HARMONI UTAMA TEKSTIL', kode: 'HUT' },
  { id: 'stc-tpn', nama: 'PT. TEGAR PRIMA NUSANTARA', kode: 'TPN' },
  { id: 'stc-pkn', nama: 'CV. PELANGI KASIH NUSANTARA', kode: 'PKN' },
  { id: 'stc-skb', nama: 'CV. SUMBER KREASI BANGSA', kode: 'SKB' },
  { id: 'stc-aag', nama: 'PT. ANUGERAH ABADI GUNA', kode: 'AAG' },
  { id: 'stc-ajg', nama: 'PT. ANGEL JAYA GLOBALINDO', kode: 'AJG' },
  { id: 'stc-jab', nama: 'CV. JASA ANAK BANGSA', kode: 'JAB' },
  { id: 'stc-jkn', nama: 'CV. JASA KARYA NUSANTARA', kode: 'JKN' },
  { id: 'stc-jhb', nama: 'CV. JASA HARAPAN BANGSA', kode: 'JHB' },
  { id: 'stc-jkt', nama: 'CV. JASA KARYA TALENTA', kode: 'JKT' },
  { id: 'stc-jkm', nama: 'CV. JAYA KREASI MANDIRI', kode: 'JKM' },
  { id: 'stc-dsr', nama: 'DANIEL SUSILO RAJUT', kode: 'DSR' },
  { id: 'stc-krga', nama: 'Dept. KrGA', kode: 'KrGA' },
];

export const SEED_SURAT_TUGAS_PERSONNEL: SuratTugasPerson[] = [
  {
    id: 'stp-susy',
    nama: 'Susy Ferawaty',
    nik: '',
    jabatan: 'Manager Finance Support',
    isSigner: true,
  },
  {
    id: 'stp-meri',
    nama: 'Meri Kristina. S',
    nik: '150518001',
    jabatan: 'Spv Finance Support',
    isSigner: true,
  },
  {
    id: 'stp-rosmailina',
    nama: 'Rosmailina',
    nik: '200907001',
    jabatan: 'Spv Finance Support',
    isSigner: true,
  },
  {
    id: 'stp-intan',
    nama: 'Intan Novi',
    nik: '230101048',
    jabatan: 'Spv Finance Support',
    isSigner: true,
  },
  {
    id: 'stp-priscilla',
    nama: 'Priscilla',
    nik: '160512001',
    jabatan: 'Staff Finance Support',
    isSigner: false,
  },
  {
    id: 'stp-andre',
    nama: 'Andre Ariyanto',
    nik: '240301004',
    jabatan: 'Staff Finance Support',
    isSigner: false,
  },
  {
    id: 'stp-alma',
    nama: 'Alma Ashilah K',
    nik: '250623117',
    jabatan: 'Staff Finance Support',
    isSigner: false,
  },
  {
    id: 'stp-poppy',
    nama: 'Poppy Nabylla Zannati',
    nik: '260901014',
    jabatan: 'Staff Finance Support',
    isSigner: false,
  },
  {
    id: 'stp-hilmy',
    nama: 'Muhammad Hilmy Gilar S',
    nik: '251105024',
    jabatan: 'Staff Finance Support',
    isSigner: false,
  },
  {
    id: 'stp-fina',
    nama: 'Fina Nuraghnia',
    nik: '260107602',
    jabatan: 'Staff Finance Support',
    isSigner: false,
  },
  {
    id: 'stp-rian',
    nama: 'Rian K Mohamad Sofyan',
    nik: '260511036',
    jabatan: 'Staff Finance Support',
    isSigner: false,
  },
  {
    id: 'stp-erika',
    nama: 'Erika Sukma Andara',
    nik: '260907002',
    jabatan: 'Staff Finance Support',
    isSigner: false,
  },
];

const personById = new Map(SEED_SURAT_TUGAS_PERSONNEL.map((p) => [p.id, p]));
const companyByKode = new Map(SEED_SURAT_TUGAS_COMPANIES.map((c) => [c.kode, c]));

function m(personId: string): SuratTugasMember {
  const p = personById.get(personId)!;
  return { personId: p.id, nama: p.nama, nik: p.nik, jabatan: p.jabatan };
}

function makeRec(
  no: number,
  kode: string,
  noSurat: string,
  keperluan: string,
  memberIds: string[],
  tanggal: string,
  atasanId = 'stp-susy',
  departement = 'Finance Support'
): SuratTugasRecord {
  const comp = companyByKode.get(kode);
  const atasan = personById.get(atasanId) || SEED_SURAT_TUGAS_PERSONNEL[0];
  return {
    id: `st-${no}`,
    no,
    perusahaanKode: kode,
    perusahaanNama: comp?.nama || kode,
    noSurat,
    keperluan,
    departement,
    members: memberIds.map(m),
    tanggal,
    atasanNama: atasan.nama,
    atasanJabatan: atasan.jabatan,
  };
}

const ROMAN_MONTHS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

export function formatNoSuratTugas(
  counter: number,
  tanggalIso: string,
  deptCode = 'FIS'
): string {
  const parts = tanggalIso.split('-').map((x) => parseInt(x, 10));
  const yearNum = parts[0] && !isNaN(parts[0]) ? parts[0] : 2026;
  const monthIdx = parts[1] && !isNaN(parts[1]) ? Math.max(0, Math.min(11, parts[1] - 1)) : 0;
  const roman = ROMAN_MONTHS[monthIdx];
  const yy = String(yearNum).slice(-2);
  const numStr = String(counter).padStart(3, '0');
  return `${deptCode}/DG/${roman}/${yy}/ST/${numStr}`;
}

export function formatTanggalSuratTugas(isoDate: string): string {
  if (!isoDate) return '-';
  const months = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
  ];
  const parts = isoDate.split('-').map((x) => parseInt(x, 10));
  if (parts.length !== 3 || parts.some(isNaN)) return isoDate;
  return `${parts[2]}-${months[parts[1] - 1] || ''}-${parts[0]}`;
}

export const SEED_SURAT_TUGAS_DATABASE: SuratTugasDatabase = {
  companies: SEED_SURAT_TUGAS_COMPANIES,
  personnel: SEED_SURAT_TUGAS_PERSONNEL,
  lastCounter: 110,
  records: [
    makeRec(2, 'TPN', 'FIS/DG/VII/26/ST/083', 'Cash Opname & Materai', ['stp-rosmailina', 'stp-rian'], '2026-07-08'),
    makeRec(3, 'IMMA', 'FIS/DG/VII/26/ST/084', 'Pemeriksaan Daftar Tagihan', ['stp-poppy'], '2026-07-13'),
    makeRec(4, 'JKT', 'FIS/DG/VII/26/ST/085', 'Penyelesaian Audit', ['stp-andre'], '2026-07-13'),
    makeRec(5, 'BCL', 'FIS/DG/VII/26/ST/086', 'Pengecekan Voucher', ['stp-alma'], '2026-07-14'),
    makeRec(6, 'IMMA', 'FIS/DG/VII/26/ST/087', 'Cash Opname, Materai, Pemeriksaan Voucher', ['stp-poppy'], '2026-07-14'),
    makeRec(7, 'DPP', 'FIS/DG/VII/26/ST/088', 'Pengecekan Voucher', ['stp-alma'], '2026-07-16'),
    makeRec(9, 'JKN', 'FIS/DG/VII/26/ST/089', 'Voucher', ['stp-andre'], '2026-07-20'),
    makeRec(10, 'JAB', 'FIS/DG/VII/26/ST/090', 'Voucher', ['stp-andre'], '2026-07-21'),
    makeRec(11, 'CIA', 'FIS/DG/VII/26/ST/091', 'Cash Opname, Materai, Pemeriksaan Voucher', ['stp-poppy'], '2026-07-23'),
    makeRec(12, 'SAB', 'FIS/DG/VII/26/ST/092', 'Cash Opname, Materai, Pemeriksaan Voucher, Opname Hutang', ['stp-meri', 'stp-alma'], '2026-07-27'),
    makeRec(13, 'PKN', 'FIS/DG/VII/26/ST/093', 'Cash Opname, Materai, Pemeriksaan Voucher', ['stp-poppy'], '2026-07-27'),
    makeRec(14, 'TRN', 'FIS/DG/VII/26/ST/094', 'Cash Opname, Materai, Pemeriksaan Voucher', ['stp-poppy'], '2026-07-27'),
    makeRec(15, 'IMMA', 'MKT/DG/VIII/26/ST/095', 'Opname Nota Piutang dan Daftar Tagihan', ['stp-poppy'], '2026-08-10'),
    makeRec(16, 'JKM', 'FIS/DG/VIII/26/ST/096', 'Penyelesaian Audit', ['stp-andre'], '2026-08-13'),
    makeRec(17, 'RAJ', 'FIS/DG/VIII/26/ST/097', 'Cash Opname & Materai', ['stp-fina'], '2026-08-26'),
    makeRec(18, 'DGU', 'FIS/DG/VIII/26/ST/098', 'Cash Opname & Materai', ['stp-fina'], '2026-08-27'),
    makeRec(19, 'IMMA', 'MKT/DG/VIII/26/ST/099', 'Opname Nota Piutang', ['stp-poppy'], '2026-08-28'),
    makeRec(20, 'WKM', 'FIS/DG/IX/26/ST/100', 'CO', ['stp-rosmailina'], '2026-09-01'),
    makeRec(21, 'KrGA', 'FIS/DG/IX/26/ST/101', 'pendampingan operasional budgeting KrGA', ['stp-priscilla'], '2026-09-01'),
    makeRec(22, 'RAJ', 'FIS/DG/IX/26/ST/102', 'Pengecekan Voucher', ['stp-fina'], '2026-09-01'),
    makeRec(23, 'PRS', 'FIS/DG/IX/26/ST/103', 'Pengecekan Voucher, Cash Opname, dan Materai', ['stp-meri', 'stp-erika'], '2026-09-01'),
    makeRec(24, 'WKM', 'FIS/DG/IX/26/ST/104', 'Cash Opname, Materai, Pemeriksaan Voucher', ['stp-rian'], '2026-09-01'),
    makeRec(25, 'SKB', 'FIS/DG/IX/26/ST/105', 'Cash Opname, Materai, Pemeriksaan Voucher', ['stp-rian'], '2026-09-01'),
    makeRec(26, 'DGU', 'FIS/DG/IX/26/ST/106', 'Cash Opname, Materai, Pemeriksaan Voucher', ['stp-meri', 'stp-erika'], '2026-09-02'),
    makeRec(27, 'HUT', 'FIS/DG/IX/26/ST/107', 'Cash Opname, Materai, Pemeriksaan Voucher', ['stp-rian'], '2026-09-02'),
    makeRec(28, 'SAB', 'FIS/DG/IX/26/ST/108', 'Cash Opname dan Pemeriksaan Voucher', ['stp-meri', 'stp-fina'], '2026-09-03'),
    makeRec(29, 'DSG', 'FIS/DG/IX/26/ST/109', 'Cash Opname dan Pengecekan Alokasi', ['stp-hilmy'], '2026-09-03'),
    makeRec(30, 'PKA', 'FIS/DG/IX/26/ST/110', 'Cash Opname, Materai, Pemeriksaan Voucher', ['stp-meri', 'stp-erika'], '2026-09-04'),
  ],
};
