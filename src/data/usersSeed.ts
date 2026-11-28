import type { UserAccount, UserRole } from '../types';

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Admin Sistem',
  manager: 'Manager (ACC)',
  spv: 'SPV (ACC)',
  staff: 'Staff (Input)',
};

export function canApproveAcc(role?: UserRole | null): boolean {
  return role === 'admin' || role === 'manager' || role === 'spv';
}

export function inferRoleFromJabatan(jabatan: string): UserRole {
  const lower = jabatan.toLowerCase();
  if (lower.includes('admin')) return 'admin';
  if (lower.includes('manager') || lower.includes('mgr')) return 'manager';
  if (lower.includes('spv') || lower.includes('supervisor')) return 'spv';
  return 'staff';
}

export const SEED_USERS: UserAccount[] = [
  {
    id: 'usr-susy',
    username: 'susy.ferawaty',
    nik: '',
    nama: 'Susy Ferawaty',
    jabatan: 'Manager Finance Support',
    role: 'manager',
    active: true,
    hasPassword: false,
  },
  {
    id: 'usr-meri',
    username: 'meri.kristina',
    nik: '150518001',
    nama: 'Meri Kristina. S',
    jabatan: 'Spv Finance Support',
    role: 'spv',
    active: true,
    hasPassword: false,
  },
  {
    id: 'usr-rosmailina',
    username: 'rosmailina',
    nik: '200907001',
    nama: 'Rosmailina',
    jabatan: 'Spv Finance Support',
    role: 'spv',
    active: true,
    hasPassword: false,
  },
  {
    id: 'usr-intan',
    username: 'intan.novi',
    nik: '230101048',
    nama: 'Intan Novi',
    jabatan: 'Spv Finance Support',
    role: 'spv',
    active: true,
    hasPassword: false,
  },
  {
    id: 'usr-priscilla',
    username: 'priscilla',
    nik: '160512001',
    nama: 'Priscilla',
    jabatan: 'Staff Finance Support',
    role: 'staff',
    active: true,
    hasPassword: false,
  },
  {
    id: 'usr-andre',
    username: 'andre.ariyanto',
    nik: '240301004',
    nama: 'Andre Ariyanto',
    jabatan: 'Staff Finance Support',
    role: 'staff',
    active: true,
    hasPassword: false,
  },
  {
    id: 'usr-alma',
    username: 'alma.ashilah',
    nik: '250623117',
    nama: 'Alma Ashilah K',
    jabatan: 'Staff Finance Support',
    role: 'staff',
    active: true,
    hasPassword: false,
  },
  {
    id: 'usr-poppy',
    username: 'poppy.nabylla',
    nik: '260901014',
    nama: 'Poppy Nabylla Zannati',
    jabatan: 'Staff Finance Support',
    role: 'staff',
    active: true,
    hasPassword: false,
  },
  {
    id: 'usr-hilmy',
    username: 'muhammad.hilmy',
    nik: '251105024',
    nama: 'Muhammad Hilmy Gilar S',
    jabatan: 'Staff Finance Support',
    role: 'staff',
    active: true,
    hasPassword: false,
  },
  {
    id: 'usr-fina',
    username: 'fina.nuraghnia',
    nik: '260107602',
    nama: 'Fina Nuraghnia',
    jabatan: 'Staff Finance Support',
    role: 'staff',
    active: true,
    hasPassword: false,
  },
  {
    id: 'usr-rian',
    username: 'rian.sofyan',
    nik: '260511036',
    nama: 'Rian K Mohamad Sofyan',
    jabatan: 'Staff Finance Support',
    role: 'staff',
    active: true,
    hasPassword: false,
  },
  {
    id: 'usr-erika',
    username: 'erika.sukma',
    nik: '260907002',
    nama: 'Erika Sukma Andara',
    jabatan: 'Staff Finance Support',
    role: 'staff',
    active: true,
    hasPassword: false,
  },
];
