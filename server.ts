import crypto from 'crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import JSZip from 'jszip';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { SEED_DATABASE } from './src/data/seedData';
import { SEED_USERS } from './src/data/usersSeed';
import type { AppDatabase, UserAccount, UserRole } from './src/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'retribusi-db.json');
const AUTH_FILE = path.join(DATA_DIR, 'auth-store.json');

const SESSION_SECRET =
  (process.env.SESSION_SECRET || '').trim() || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

const VALID_ROLES: UserRole[] = ['admin', 'manager', 'spv', 'staff'];

interface StoredUserAccount {
  id: string;
  username: string;
  nik: string;
  nama: string;
  jabatan: string;
  role: UserRole;
  active: boolean;
  avatarUrl?: string;
  passwordSalt?: string;
  passwordHash?: string;
  createdAt: string;
  updatedAt: string;
}

interface AuthStore {
  adminClaimed: boolean;
  envAdminAvatarUrl?: string;
  users: StoredUserAccount[];
}

interface SessionPayload {
  uid: string;
  role: UserRole;
  exp: number;
}

interface AuthenticatedRequest extends Request {
  authUser?: StoredUserAccount;
}

function getEnvAdminPasscode(): string {
  return (process.env.ADMIN_PASSCODE || '').trim();
}

function hashPassword(password: string, saltHex?: string): { salt: string; hash: string } {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash: derived };
}

function verifyPassword(password: string, salt?: string, expectedHash?: string): boolean {
  if (!salt || !expectedHash) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHash, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function safeCompareString(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf-8');
  const bufB = Buffer.from(b, 'utf-8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function signSessionToken(user: StoredUserAccount): string {
  const payload: SessionPayload = {
    uid: user.id,
    role: user.role,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySessionToken(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  if (!safeCompareString(sig, expectedSig)) return null;
  try {
    const payload = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf-8')
    ) as SessionPayload;
    if (!payload.uid || !payload.exp || Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

const AVATAR_DATA_URL_RE = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/;
const MAX_AVATAR_BYTES = 1_500_000;

function validateAvatarDataUrl(
  val: unknown
): { ok: true; value: string } | { ok: false; error: string } {
  if (val === undefined || val === null || val === '') {
    return { ok: true, value: '' };
  }
  if (typeof val !== 'string') {
    return { ok: false, error: 'Format foto profil tidak valid.' };
  }
  const trimmed = val.trim();
  if (!trimmed) {
    return { ok: true, value: '' };
  }
  if (trimmed.length > MAX_AVATAR_BYTES) {
    return {
      ok: false,
      error: 'Ukuran foto profil terlalu besar. Maksimal 1 MB setelah kompresi.',
    };
  }
  if (!AVATAR_DATA_URL_RE.test(trimmed)) {
    return {
      ok: false,
      error: 'Format gambar harus PNG, JPG, WEBP, atau GIF yang valid.',
    };
  }
  return { ok: true, value: trimmed };
}

function toPublicUser(u: StoredUserAccount): UserAccount {
  return {
    id: u.id,
    username: u.username,
    nik: u.nik,
    nama: u.nama,
    jabatan: u.jabatan,
    role: u.role,
    active: u.active,
    hasPassword: u.id === 'usr-env-admin' || Boolean(u.passwordHash && u.passwordSalt),
    avatarUrl: u.avatarUrl || '',
    createdAt: u.createdAt,
    updatedAt: u.updatedAt,
  };
}

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function buildInitialAuthStore(): AuthStore {
  const now = new Date().toISOString();
  const seeded: StoredUserAccount[] = SEED_USERS.map((u) => ({
    id: u.id,
    username: u.username,
    nik: u.nik,
    nama: u.nama,
    jabatan: u.jabatan,
    role: u.role,
    active: u.active,
    createdAt: now,
    updatedAt: now,
  }));
  return {
    adminClaimed: false,
    users: seeded,
  };
}

function ensureAuthStore(): AuthStore {
  ensureDataDir();
  if (!fs.existsSync(AUTH_FILE)) {
    const initial = buildInitialAuthStore();
    fs.writeFileSync(AUTH_FILE, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(AUTH_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as AuthStore;
    if (!parsed || !Array.isArray(parsed.users)) {
      const initial = buildInitialAuthStore();
      fs.writeFileSync(AUTH_FILE, JSON.stringify(initial, null, 2), 'utf-8');
      return initial;
    }
    return parsed;
  } catch {
    const initial = buildInitialAuthStore();
    fs.writeFileSync(AUTH_FILE, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
}

function writeAuthStore(store: AuthStore): void {
  ensureDataDir();
  fs.writeFileSync(AUTH_FILE, JSON.stringify(store, null, 2), 'utf-8');
}

function ensureDbFile(): AppDatabase {
  ensureDataDir();
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(SEED_DATABASE, null, 2), 'utf-8');
    return SEED_DATABASE;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as AppDatabase;
    if (!parsed.masters || !parsed.inputans || !parsed.semesters || !parsed.settings) {
      return SEED_DATABASE;
    }
    if (!parsed.settings.dashboardWelcomeMessage) {
      parsed.settings.dashboardWelcomeMessage =
        SEED_DATABASE.settings.dashboardWelcomeMessage;
    }
    return parsed;
  } catch {
    return SEED_DATABASE;
  }
}

function writeDbFile(data: AppDatabase): void {
  ensureDataDir();
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Sesi tidak ditemukan. Silakan login terlebih dahulu.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const payload = verifySessionToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Sesi telah berakhir. Silakan login kembali.' });
    return;
  }
  const store = ensureAuthStore();
  let user = store.users.find((u) => u.id === payload.uid);
  if (!user && payload.uid === 'usr-env-admin' && getEnvAdminPasscode()) {
    const now = new Date().toISOString();
    user = {
      id: 'usr-env-admin',
      username: 'admin',
      nik: '',
      nama: 'Administrator FIS',
      jabatan: 'Admin Sistem',
      role: 'admin',
      active: true,
      avatarUrl: store.envAdminAvatarUrl || '',
      createdAt: now,
      updatedAt: now,
    };
  }
  if (!user || !user.active) {
    res.status(401).json({ error: 'Akun tidak aktif atau tidak ditemukan.' });
    return;
  }
  req.authUser = user;
  next();
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.authUser || req.authUser.role !== 'admin') {
    res.status(403).json({ error: 'Akses ditolak. Fitur ini khusus Admin Sistem.' });
    return;
  }
  next();
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '5mb' }));

  // Ensure initial files exist on boot
  ensureAuthStore();
  ensureDbFile();

  // --- Auth Routes ---
  app.get('/api/auth/status', (_req, res) => {
    const store = ensureAuthStore();
    const envPasscodeConfigured = Boolean(getEnvAdminPasscode());
    res.json({
      adminClaimed: store.adminClaimed || envPasscodeConfigured,
      envPasscodeConfigured,
      totalUsers: store.users.length,
    });
  });

  app.post('/api/auth/bootstrap-admin', (req, res) => {
    const store = ensureAuthStore();
    if (store.adminClaimed || getEnvAdminPasscode()) {
      res.status(403).json({ error: 'Akun Admin sudah diaktifkan sebelumnya.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const nama = typeof body?.nama === 'string' ? body.nama.trim() : '';
    const username = typeof body?.username === 'string' ? body.username.trim().toLowerCase() : '';
    const nik = typeof body?.nik === 'string' ? body.nik.trim() : '';
    const jabatan = typeof body?.jabatan === 'string' ? body.jabatan.trim() : 'Admin Sistem';
    const password = typeof body?.password === 'string' ? body.password : '';

    if (!nama || !username || username.length < 3) {
      res.status(400).json({ error: 'Nama dan username admin (min. 3 karakter) wajib diisi.' });
      return;
    }
    if (!/^[a-z0-9._-]+$/.test(username)) {
      res.status(400).json({
        error: 'Username hanya boleh berisi huruf kecil, angka, titik, underscore, atau tanda hubung.',
      });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'Password minimal 6 karakter.' });
      return;
    }

    const conflict = store.users.find(
      (u) =>
        u.username.toLowerCase() === username ||
        (nik && u.nik && u.nik === nik)
    );
    if (conflict) {
      res.status(400).json({ error: 'Username atau NIK sudah digunakan akun lain.' });
      return;
    }

    const now = new Date().toISOString();
    const { salt, hash } = hashPassword(password);
    const adminUser: StoredUserAccount = {
      id: `usr-admin-${Date.now()}`,
      username,
      nik,
      nama,
      jabatan: jabatan || 'Admin Sistem',
      role: 'admin',
      active: true,
      passwordSalt: salt,
      passwordHash: hash,
      createdAt: now,
      updatedAt: now,
    };

    const nextStore: AuthStore = {
      adminClaimed: true,
      users: [adminUser, ...store.users],
    };
    writeAuthStore(nextStore);

    const token = signSessionToken(adminUser);
    res.json({ token, user: toPublicUser(adminUser) });
  });

  app.post('/api/auth/login', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const identifier =
      typeof body?.identifier === 'string' ? body.identifier.trim() : '';
    const password = typeof body?.password === 'string' ? body.password : '';

    if (!identifier || !password) {
      res.status(400).json({ error: 'Masukkan Username/NIK dan Password.' });
      return;
    }

    const store = ensureAuthStore();
    const envPasscode = getEnvAdminPasscode();
    const lowerId = identifier.toLowerCase();

    // Check env ADMIN_PASSCODE override for 'admin'
    if (envPasscode && lowerId === 'admin' && safeCompareString(password, envPasscode)) {
      let existingAdmin = store.users.find(
        (u) => u.username.toLowerCase() === 'admin' && u.role === 'admin'
      );
      if (!existingAdmin) {
        const now = new Date().toISOString();
        existingAdmin = {
          id: 'usr-env-admin',
          username: 'admin',
          nik: '',
          nama: 'Administrator FIS',
          jabatan: 'Admin Sistem',
          role: 'admin',
          active: true,
          avatarUrl: store.envAdminAvatarUrl || '',
          createdAt: now,
          updatedAt: now,
        };
      }
      const token = signSessionToken(existingAdmin);
      res.json({ token, user: toPublicUser(existingAdmin) });
      return;
    }

    const user = store.users.find(
      (u) => u.username.toLowerCase() === lowerId || (u.nik !== '' && u.nik === identifier)
    );

    if (!user) {
      res.status(401).json({ error: 'Username/NIK atau Password salah.' });
      return;
    }
    if (!user.active) {
      res.status(403).json({ error: 'Akun Anda sedang dinonaktifkan oleh Admin.' });
      return;
    }
    if (!user.passwordHash || !user.passwordSalt) {
      res.status(401).json({
        error: 'Akun belum memiliki password. Hubungi Admin untuk mengatur password awal Anda.',
      });
      return;
    }
    if (!verifyPassword(password, user.passwordSalt, user.passwordHash)) {
      res.status(401).json({ error: 'Username/NIK atau Password salah.' });
      return;
    }

    const token = signSessionToken(user);
    res.json({ token, user: toPublicUser(user) });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({ user: toPublicUser(req.authUser!) });
  });

  app.post('/api/auth/change-password', requireAuth, (req: AuthenticatedRequest, res) => {
    const body = req.body as Record<string, unknown>;
    const currentPassword =
      typeof body?.currentPassword === 'string' ? body.currentPassword : '';
    const newPassword = typeof body?.newPassword === 'string' ? body.newPassword : '';

    if (newPassword.length < 6) {
      res.status(400).json({ error: 'Password baru minimal 6 karakter.' });
      return;
    }

    const store = ensureAuthStore();
    const user = store.users.find((u) => u.id === req.authUser!.id);
    if (!user) {
      res.status(404).json({ error: 'Akun tidak ditemukan di penyimpanan.' });
      return;
    }
    if (!verifyPassword(currentPassword, user.passwordSalt, user.passwordHash)) {
      res.status(400).json({ error: 'Password saat ini tidak sesuai.' });
      return;
    }

    const { salt, hash } = hashPassword(newPassword);
    user.passwordSalt = salt;
    user.passwordHash = hash;
    user.updatedAt = new Date().toISOString();
    writeAuthStore(store);

    res.json({ ok: true });
  });

  // Update own profile picture (all authenticated users including usr-env-admin)
  app.put('/api/auth/profile', requireAuth, (req: AuthenticatedRequest, res) => {
    const body = req.body as Record<string, unknown>;
    const check = validateAvatarDataUrl(body?.avatarUrl);
    if (!check.ok) {
      res.status(400).json({ error: check.error });
      return;
    }

    const store = ensureAuthStore();
    if (req.authUser!.id === 'usr-env-admin') {
      store.envAdminAvatarUrl = check.value;
      writeAuthStore(store);
      const updatedEnvAdmin: StoredUserAccount = {
        ...req.authUser!,
        avatarUrl: check.value,
        updatedAt: new Date().toISOString(),
      };
      res.json({ user: toPublicUser(updatedEnvAdmin) });
      return;
    }

    const user = store.users.find((u) => u.id === req.authUser!.id);
    if (!user) {
      res.status(404).json({ error: 'Akun tidak ditemukan.' });
      return;
    }

    user.avatarUrl = check.value;
    user.updatedAt = new Date().toISOString();
    writeAuthStore(store);
    res.json({ user: toPublicUser(user) });
  });

  // --- User Management Routes ---
  app.get('/api/users', requireAuth, (_req, res) => {
    const store = ensureAuthStore();
    res.json({ users: store.users.map(toPublicUser) });
  });

  app.post('/api/users', requireAuth, requireAdmin, (req: AuthenticatedRequest, res) => {
    const body = req.body as Record<string, unknown>;
    const nama = typeof body?.nama === 'string' ? body.nama.trim() : '';
    const username = typeof body?.username === 'string' ? body.username.trim().toLowerCase() : '';
    const nik = typeof body?.nik === 'string' ? body.nik.trim() : '';
    const jabatan = typeof body?.jabatan === 'string' ? body.jabatan.trim() : '';
    const role = typeof body?.role === 'string' ? (body.role as UserRole) : 'staff';
    const active = typeof body?.active === 'boolean' ? body.active : true;
    const password = typeof body?.password === 'string' ? body.password : '';

    if (!nama || !username || !jabatan) {
      res.status(400).json({ error: 'Nama, Username, dan Jabatan wajib diisi.' });
      return;
    }
    if (username.length < 3) {
      res.status(400).json({ error: 'Username minimal 3 karakter.' });
      return;
    }
    if (!/^[a-z0-9._-]+$/.test(username)) {
      res.status(400).json({
        error: 'Username hanya boleh berisi huruf kecil, angka, titik, underscore, atau tanda hubung.',
      });
      return;
    }
    if (!VALID_ROLES.includes(role)) {
      res.status(400).json({ error: 'Role tidak valid.' });
      return;
    }
    if (password && password.length < 6) {
      res.status(400).json({ error: 'Password awal minimal 6 karakter.' });
      return;
    }

    const store = ensureAuthStore();
    if (store.users.some((u) => u.username.toLowerCase() === username)) {
      res.status(400).json({ error: `Username "${username}" sudah digunakan.` });
      return;
    }
    if (nik && store.users.some((u) => u.nik === nik)) {
      res.status(400).json({ error: `NIK "${nik}" sudah terdaftar.` });
      return;
    }

    const now = new Date().toISOString();
    const creds = password ? hashPassword(password) : null;
    const created: StoredUserAccount = {
      id: `usr-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      username,
      nik,
      nama,
      jabatan,
      role,
      active,
      passwordSalt: creds?.salt,
      passwordHash: creds?.hash,
      createdAt: now,
      updatedAt: now,
    };

    store.users.push(created);
    writeAuthStore(store);
    res.status(201).json({ user: toPublicUser(created) });
  });

  app.put('/api/users/:id', requireAuth, requireAdmin, (req: AuthenticatedRequest, res) => {
    const targetId = req.params.id;
    const body = req.body as Record<string, unknown>;
    const nama = typeof body?.nama === 'string' ? body.nama.trim() : '';
    const username = typeof body?.username === 'string' ? body.username.trim().toLowerCase() : '';
    const nik = typeof body?.nik === 'string' ? body.nik.trim() : '';
    const jabatan = typeof body?.jabatan === 'string' ? body.jabatan.trim() : '';
    const role = typeof body?.role === 'string' ? (body.role as UserRole) : 'staff';
    const active = typeof body?.active === 'boolean' ? body.active : true;

    if (!nama || !username || !jabatan) {
      res.status(400).json({ error: 'Nama, Username, dan Jabatan wajib diisi.' });
      return;
    }
    if (username.length < 3) {
      res.status(400).json({ error: 'Username minimal 3 karakter.' });
      return;
    }
    if (!/^[a-z0-9._-]+$/.test(username)) {
      res.status(400).json({
        error: 'Username hanya boleh berisi huruf kecil, angka, titik, underscore, atau tanda hubung.',
      });
      return;
    }
    if (!VALID_ROLES.includes(role)) {
      res.status(400).json({ error: 'Role tidak valid.' });
      return;
    }

    const store = ensureAuthStore();
    const target = store.users.find((u) => u.id === targetId);
    if (!target) {
      res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
      return;
    }
    if (target.id === req.authUser!.id && (!active || role !== 'admin')) {
      res.status(400).json({
        error: 'Anda tidak dapat menonaktifkan atau menurunkan role akun Admin yang sedang login.',
      });
      return;
    }
    if (
      store.users.some(
        (u) => u.id !== targetId && u.username.toLowerCase() === username
      )
    ) {
      res.status(400).json({ error: `Username "${username}" sudah digunakan.` });
      return;
    }
    if (nik && store.users.some((u) => u.id !== targetId && u.nik === nik)) {
      res.status(400).json({ error: `NIK "${nik}" sudah terdaftar.` });
      return;
    }

    target.nama = nama;
    target.username = username;
    target.nik = nik;
    target.jabatan = jabatan;
    target.role = role;
    target.active = active;
    target.updatedAt = new Date().toISOString();

    writeAuthStore(store);
    res.json({ user: toPublicUser(target) });
  });

  // Admin-only: ubah Nama & Username user
  app.patch(
    '/api/users/:id/identity',
    requireAuth,
    requireAdmin,
    (req: AuthenticatedRequest, res) => {
      const targetId = req.params.id;
      const body = req.body as Record<string, unknown>;
      const nama = typeof body?.nama === 'string' ? body.nama.trim() : '';
      const username =
        typeof body?.username === 'string' ? body.username.trim().toLowerCase() : '';

      if (!nama || !username) {
        res.status(400).json({ error: 'Nama dan Username wajib diisi.' });
        return;
      }
      if (username.length < 3) {
        res.status(400).json({ error: 'Username minimal 3 karakter.' });
        return;
      }
      if (!/^[a-z0-9._-]+$/.test(username)) {
        res.status(400).json({
          error:
            'Username hanya boleh berisi huruf kecil, angka, titik, underscore, atau tanda hubung.',
        });
        return;
      }

      const store = ensureAuthStore();
      const target = store.users.find((u) => u.id === targetId);
      if (!target) {
        res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
        return;
      }
      if (
        store.users.some(
          (u) => u.id !== targetId && u.username.toLowerCase() === username
        )
      ) {
        res.status(400).json({ error: `Username "${username}" sudah digunakan akun lain.` });
        return;
      }

      target.nama = nama;
      target.username = username;
      target.updatedAt = new Date().toISOString();
      writeAuthStore(store);
      res.json({ user: toPublicUser(target) });
    }
  );

  // Admin-only: ubah Jabatan & NIK user
  app.patch(
    '/api/users/:id/position',
    requireAuth,
    requireAdmin,
    (req: AuthenticatedRequest, res) => {
      const targetId = req.params.id;
      const body = req.body as Record<string, unknown>;
      const nik = typeof body?.nik === 'string' ? body.nik.trim() : '';
      const jabatan = typeof body?.jabatan === 'string' ? body.jabatan.trim() : '';
      const maybeRole = typeof body?.role === 'string' ? (body.role as UserRole) : undefined;

      if (!jabatan) {
        res.status(400).json({ error: 'Jabatan wajib diisi.' });
        return;
      }
      if (maybeRole !== undefined && !VALID_ROLES.includes(maybeRole)) {
        res.status(400).json({ error: 'Tingkat kewenangan tidak valid.' });
        return;
      }

      const store = ensureAuthStore();
      const target = store.users.find((u) => u.id === targetId);
      if (!target) {
        res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
        return;
      }
      if (
        maybeRole !== undefined &&
        target.id === req.authUser!.id &&
        maybeRole !== 'admin'
      ) {
        res.status(400).json({
          error: 'Anda tidak dapat menurunkan tingkat kewenangan akun Admin yang sedang login.',
        });
        return;
      }
      if (nik && store.users.some((u) => u.id !== targetId && u.nik === nik)) {
        res.status(400).json({ error: `NIK "${nik}" sudah terdaftar pada akun lain.` });
        return;
      }

      target.nik = nik;
      target.jabatan = jabatan;
      if (maybeRole !== undefined) {
        target.role = maybeRole;
      }
      target.updatedAt = new Date().toISOString();
      writeAuthStore(store);
      res.json({ user: toPublicUser(target) });
    }
  );

  app.post(
    '/api/users/:id/password',
    requireAuth,
    requireAdmin,
    (req: AuthenticatedRequest, res) => {
      const targetId = req.params.id;
      const body = req.body as Record<string, unknown>;
      const newPassword = typeof body?.password === 'string' ? body.password : '';
      if (newPassword.length < 6) {
        res.status(400).json({ error: 'Password minimal 6 karakter.' });
        return;
      }

      const store = ensureAuthStore();
      const target = store.users.find((u) => u.id === targetId);
      if (!target) {
        res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
        return;
      }

      const { salt, hash } = hashPassword(newPassword);
      target.passwordSalt = salt;
      target.passwordHash = hash;
      target.updatedAt = new Date().toISOString();
      writeAuthStore(store);
      res.json({ user: toPublicUser(target) });
    }
  );

  app.put(
    '/api/users/:id/avatar',
    requireAuth,
    requireAdmin,
    (req: AuthenticatedRequest, res) => {
      const targetId = req.params.id;
      const body = req.body as Record<string, unknown>;
      const check = validateAvatarDataUrl(body?.avatarUrl);
      if (!check.ok) {
        res.status(400).json({ error: check.error });
        return;
      }

      const store = ensureAuthStore();
      const target = store.users.find((u) => u.id === targetId);
      if (!target) {
        res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
        return;
      }

      target.avatarUrl = check.value;
      target.updatedAt = new Date().toISOString();
      writeAuthStore(store);
      res.json({ user: toPublicUser(target) });
    }
  );

  app.delete('/api/users/:id', requireAuth, requireAdmin, (req: AuthenticatedRequest, res) => {
    const targetId = req.params.id;
    if (targetId === req.authUser!.id) {
      res.status(400).json({ error: 'Tidak dapat menghapus akun yang sedang digunakan.' });
      return;
    }
    const store = ensureAuthStore();
    const exists = store.users.some((u) => u.id === targetId);
    if (!exists) {
      res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
      return;
    }
    store.users = store.users.filter((u) => u.id !== targetId);
    writeAuthStore(store);
    res.json({ ok: true });
  });

  // --- Admin Source Code ZIP Export ---
  app.get(
    '/api/admin/export-zip',
    requireAuth,
    requireAdmin,
    async (_req: AuthenticatedRequest, res) => {
      try {
        const zip = new JSZip();
        const rootDir = path.resolve(__dirname);
        const ignoredDirs = new Set([
          'node_modules',
          'dist',
          '.git',
          '.next',
          '.aistudio',
        ]);

        const walkDir = (currentDir: string) => {
          const entries = fs.readdirSync(currentDir, { withFileTypes: true });
          for (const entry of entries) {
            if (entry.isSymbolicLink()) continue;
            const fullPath = path.resolve(currentDir, entry.name);
            if (!fullPath.startsWith(rootDir + path.sep)) continue;

            const relPath = path.relative(rootDir, fullPath).replace(/\\/g, '/');
            if (entry.isDirectory()) {
              if (ignoredDirs.has(entry.name)) continue;
              walkDir(fullPath);
              continue;
            }

            if (!entry.isFile()) continue;
            if (entry.name.endsWith('.zip')) continue;
            if (
              (entry.name === '.env' || entry.name.startsWith('.env.')) &&
              entry.name !== '.env.example'
            ) {
              continue;
            }
            if (relPath === 'data/auth-store.json') continue;

            zip.file(relPath, fs.readFileSync(fullPath));
          }
        };

        walkDir(rootDir);
        const buffer = await zip.generateAsync({
          type: 'nodebuffer',
          compression: 'DEFLATE',
          compressionOptions: { level: 6 },
        });

        res.setHeader('Content-Type', 'application/zip');
        res.setHeader(
          'Content-Disposition',
          'attachment; filename="fis-enterprise-source.zip"'
        );
        res.send(buffer);
      } catch {
        res.status(500).json({ error: 'Gagal membuat arsip ZIP kode aplikasi.' });
      }
    }
  );

  // --- Protected Application Database Routes ---
  app.get('/api/db', requireAuth, (_req, res) => {
    const db = ensureDbFile();
    res.json(db);
  });

  app.put('/api/db', requireAuth, (req: AuthenticatedRequest, res) => {
    const body = req.body as AppDatabase;
    if (!body || !Array.isArray(body.masters) || !Array.isArray(body.inputans)) {
      res.status(400).json({ error: 'Format data tidak valid.' });
      return;
    }

    const existing = ensureDbFile();

    // Server-side RBAC check: Only Admin can modify dashboardWelcomeMessage
    if (req.authUser!.role !== 'admin') {
      const prevMsg =
        existing.settings?.dashboardWelcomeMessage ??
        SEED_DATABASE.settings.dashboardWelcomeMessage ??
        '';
      const nextMsg =
        body.settings?.dashboardWelcomeMessage ??
        SEED_DATABASE.settings.dashboardWelcomeMessage ??
        '';
      if (prevMsg !== nextMsg) {
        res.status(403).json({
          error: 'Pengaturan pesan sambutan Dashboard hanya dapat diubah oleh Admin Sistem.',
        });
        return;
      }
    }

    // Server-side RBAC check: Staff cannot perform ACC approvals
    if (req.authUser!.role === 'staff') {
      const prevSemMap = new Map((existing.semesters || []).map((s) => [s.id, s]));
      for (const nextSem of body.semesters || []) {
        const prevSem = prevSemMap.get(nextSem.id);
        const wasApproved = Boolean(prevSem?.accApproved);
        const nowApproved = Boolean(nextSem.accApproved);
        if (!wasApproved && nowApproved) {
          res.status(403).json({
            error: 'Persetujuan (ACC) Pembaharuan Data hanya dapat dilakukan oleh tingkat Manager atau SPV.',
          });
          return;
        }
      }

      const prevInpMap = new Map((existing.inputans || []).map((i) => [i.id, i]));
      for (const nextInp of body.inputans || []) {
        const prevInp = prevInpMap.get(nextInp.id);
        const prevStatus = prevInp?.accStatus;
        const nextStatus = nextInp.accStatus;
        if (
          (nextStatus === 'approved' || nextStatus === 'rejected') &&
          prevStatus !== nextStatus
        ) {
          res.status(403).json({
            error: 'Persetujuan (ACC) Nota Retribusi hanya dapat dilakukan oleh tingkat Manager atau SPV.',
          });
          return;
        }
      }
    }

    writeDbFile(body);
    res.json({ ok: true });
  });

  app.post('/api/db/reset', requireAuth, requireAdmin, (_req, res) => {
    writeDbFile(SEED_DATABASE);
    res.json(SEED_DATABASE);
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
