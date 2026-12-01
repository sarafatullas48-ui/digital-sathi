import crypto from 'crypto';
import dns from 'dns';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import net from 'net';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { INITIAL_SEED_DB } from './src/data/seedData.ts';
import type {
  AdminCustomerDetail,
  AdminCustomerSummary,
  AppDatabase,
  AppNotification,
  AppSettings,
  CustomScreen,
  CustomerAccountPublic,
  CustomerApplicationRecord,
  CustomerSavedForm,
  DirectLink,
  GovScheme,
  GovService,
  JobAlert,
  LockerCategoryId,
  LockerDocument,
  MainService,
  ProblemReport,
} from './src/types.ts';
import { normalizeButtonType } from './src/utils/actionButtons.ts';

dotenv.config();

const PORT = 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');
const CUSTOMERS_PATH = path.resolve(DATA_DIR, 'customers.json');
const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');

if (
  !STORE_PATH.startsWith(DATA_DIR + path.sep) ||
  !CUSTOMERS_PATH.startsWith(DATA_DIR + path.sep) ||
  !UPLOADS_DIR.startsWith(DATA_DIR + path.sep)
) {
  throw new Error('Invalid store path configuration');
}

const ADMIN_SALT = 'ds-admin-salt-v1-8389098289';
const DEFAULT_ADMIN_ID = '8389098289';
const DEFAULT_ADMIN_HASH_HEX =
  '9760c13f0154fdd7a6ced8ff22ae719b76c969e975d85bc3b0b9632023155f8e';

const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

const COOKIE_NAME = 'ds_admin_session';
const CUSTOMER_COOKIE_NAME = 'ds_customer_session';

function ensureStore(): AppDatabase {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    fs.writeFileSync(STORE_PATH, JSON.stringify(INITIAL_SEED_DB, null, 2), 'utf-8');
    return structuredClone(INITIAL_SEED_DB);
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<AppDatabase>;
    const mainServices: MainService[] = Array.isArray(parsed.mainServices) && parsed.mainServices.length > 0
      ? parsed.mainServices.map((m, idx) => ({
          ...m,
          displayOrder: typeof m.displayOrder === 'number' ? m.displayOrder : idx + 1,
          active: m.active !== undefined ? Boolean(m.active) : true,
        }))
      : structuredClone(INITIAL_SEED_DB.mainServices);

    const rawServices = Array.isArray(parsed.services)
      ? parsed.services
      : INITIAL_SEED_DB.services;
    const services: GovService[] = rawServices.map((s, idx) => ({
      ...s,
      active: s.active !== undefined ? Boolean(s.active) : true,
      linkActive:
        s.linkActive !== undefined ? Boolean(s.linkActive) : Boolean(s.officialLink),
      buttonType: normalizeButtonType(s.buttonType),
      buttonLabelEn: typeof s.buttonLabelEn === 'string' ? s.buttonLabelEn : '',
      buttonLabelBn: typeof s.buttonLabelBn === 'string' ? s.buttonLabelBn : '',
      displayOrder: typeof s.displayOrder === 'number' ? s.displayOrder : idx + 1,
    }));

    return {
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
      mainServices,
      services,
      customScreens: Array.isArray(parsed.customScreens) ? parsed.customScreens : [],
      directLinks: Array.isArray(parsed.directLinks) ? parsed.directLinks : [],
      schemes: Array.isArray(parsed.schemes) ? parsed.schemes : INITIAL_SEED_DB.schemes,
      jobs: Array.isArray(parsed.jobs) ? parsed.jobs : INITIAL_SEED_DB.jobs,
      settings: { ...INITIAL_SEED_DB.settings, ...(parsed.settings || {}) },
      reports: Array.isArray(parsed.reports) ? parsed.reports : [],
    };
  } catch {
    fs.writeFileSync(STORE_PATH, JSON.stringify(INITIAL_SEED_DB, null, 2), 'utf-8');
    return structuredClone(INITIAL_SEED_DB);
  }
}

let db: AppDatabase = ensureStore();

function saveStore() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = path.resolve(DATA_DIR, `store.${Date.now()}.tmp.json`);
  if (!tmpPath.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid temp store path');
  }
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpPath, STORE_PATH);
}

function safeEqualString(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function verifyAdminCredentials(userId: string, password: string): boolean {
  const envUser = process.env.ADMIN_USER_ID?.trim();
  const envPass = process.env.ADMIN_PASSWORD;

  if (envUser && envPass) {
    return safeEqualString(userId.trim(), envUser) && safeEqualString(password, envPass);
  }

  if (!safeEqualString(userId.trim(), DEFAULT_ADMIN_ID)) {
    return false;
  }

  const derived = crypto.scryptSync(password, ADMIN_SALT, 32);
  const expected = Buffer.from(DEFAULT_ADMIN_HASH_HEX, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

interface StoredCustomerDocument extends LockerDocument {
  fileName: string;
}

interface CustomerAccountRecord {
  id: string;
  fullName: string;
  mobile: string;
  district: string;
  email: string;
  address: string;
  passwordHash: string;
  recoveryPinHash: string;
  lockerPinHash: string | null;
  mustChangePassword?: boolean;
  active: boolean;
  createdAt: string;
  lastLoginAt: string | null;
  applications: CustomerApplicationRecord[];
  savedForms: CustomerSavedForm[];
  documents: StoredCustomerDocument[];
}

function ensureCustomers(): CustomerAccountRecord[] {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  if (!fs.existsSync(CUSTOMERS_PATH)) {
    fs.writeFileSync(CUSTOMERS_PATH, JSON.stringify([], null, 2), 'utf-8');
    return [];
  }
  try {
    const raw = fs.readFileSync(CUSTOMERS_PATH, 'utf-8');
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((c: Partial<CustomerAccountRecord>) => ({
      id: typeof c.id === 'string' ? c.id : `DS-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
      fullName: typeof c.fullName === 'string' ? c.fullName : 'Citizen',
      mobile: typeof c.mobile === 'string' ? c.mobile : '',
      district: typeof c.district === 'string' ? c.district : '',
      email: typeof c.email === 'string' ? c.email : '',
      address: typeof c.address === 'string' ? c.address : '',
      passwordHash: typeof c.passwordHash === 'string' ? c.passwordHash : '',
      recoveryPinHash: typeof c.recoveryPinHash === 'string' ? c.recoveryPinHash : '',
      lockerPinHash: typeof c.lockerPinHash === 'string' ? c.lockerPinHash : null,
      mustChangePassword: Boolean(c.mustChangePassword),
      active: c.active !== undefined ? Boolean(c.active) : true,
      createdAt: typeof c.createdAt === 'string' ? c.createdAt : new Date().toISOString(),
      lastLoginAt: typeof c.lastLoginAt === 'string' ? c.lastLoginAt : null,
      applications: Array.isArray(c.applications) ? c.applications : [],
      savedForms: Array.isArray(c.savedForms) ? c.savedForms : [],
      documents: Array.isArray(c.documents) ? c.documents : [],
    }));
  } catch {
    return [];
  }
}

let customers: CustomerAccountRecord[] = ensureCustomers();

function saveCustomers() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = path.resolve(DATA_DIR, `customers.${Date.now()}.${Math.random().toString(36).slice(2, 6)}.tmp.json`);
  if (!tmpPath.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid temp customers path');
  }
  fs.writeFileSync(tmpPath, JSON.stringify(customers, null, 2), 'utf-8');
  fs.renameSync(tmpPath, CUSTOMERS_PATH);
}

function hashSecret(secret: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(secret, salt, 32);
  return `${salt}:${derived.toString('hex')}`;
}

function verifySecret(secret: string, stored: string): boolean {
  if (!secret || !stored || !stored.includes(':')) return false;
  const [salt, hashHex] = stored.split(':');
  if (!salt || !hashHex) return false;
  try {
    const derived = crypto.scryptSync(secret, salt, 32);
    const expected = Buffer.from(hashHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function normalizeMobile(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  let digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  if (digits.length < 10 || digits.length > 15) return '';
  return digits;
}

function toPublicDocument(doc: StoredCustomerDocument): LockerDocument {
  return {
    id: doc.id,
    name: doc.name,
    category: doc.category,
    mimeType: doc.mimeType,
    size: doc.size,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

function toPublicCustomer(c: CustomerAccountRecord): CustomerAccountPublic {
  return {
    id: c.id,
    fullName: c.fullName,
    mobile: c.mobile,
    district: c.district,
    email: c.email,
    address: c.address,
    lockerPinHash: c.lockerPinHash,
    mustChangePassword: Boolean(c.mustChangePassword),
    active: c.active,
    createdAt: c.createdAt,
    lastLoginAt: c.lastLoginAt,
    applications: c.applications,
    savedForms: c.savedForms,
    documents: c.documents.map(toPublicDocument),
  };
}

function toAdminCustomerSummary(c: CustomerAccountRecord): AdminCustomerSummary {
  return {
    id: c.id,
    fullName: c.fullName,
    mobile: c.mobile,
    district: c.district,
    email: c.email,
    active: c.active,
    mustChangePassword: Boolean(c.mustChangePassword),
    createdAt: c.createdAt,
    lastLoginAt: c.lastLoginAt,
    applicationsCount: c.applications.length,
    documentsCount: c.documents.length,
    savedFormsCount: c.savedForms.length,
  };
}

function toAdminCustomerDetail(c: CustomerAccountRecord): AdminCustomerDetail {
  return {
    ...toAdminCustomerSummary(c),
    address: c.address,
    applications: c.applications,
    savedForms: c.savedForms,
    documents: c.documents.map(toPublicDocument),
  };
}

interface RateLimitBucket {
  count: number;
  resetAt: number;
}
const authRateLimiter = new Map<string, RateLimitBucket>();

function getRateLimitKey(req: Request, scope: string, identifier: string): string {
  const ip = (req.ip || req.socket.remoteAddress || 'unknown').slice(0, 64);
  return `${scope}:${ip}:${identifier}`;
}

function checkRateLimit(key: string, maxAttempts = 5): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const entry = authRateLimiter.get(key);
  if (!entry || entry.resetAt <= now) {
    return { allowed: true, retryAfterSec: 0 };
  }
  if (entry.count >= maxAttempts) {
    return { allowed: false, retryAfterSec: Math.ceil((entry.resetAt - now) / 1000) };
  }
  return { allowed: true, retryAfterSec: 0 };
}

function recordFailedAttempt(key: string, windowMs = 15 * 60 * 1000) {
  const now = Date.now();
  const entry = authRateLimiter.get(key);
  if (!entry || entry.resetAt <= now) {
    authRateLimiter.set(key, { count: 1, resetAt: now + windowMs });
  } else {
    entry.count += 1;
  }
}

function clearRateLimit(key: string) {
  authRateLimiter.delete(key);
}

interface SessionPayload {
  role: 'admin' | 'customer' | 'password-reset';
  sub: string;
  exp: number;
}

function signSessionToken(payload: SessionPayload): string {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifySessionToken(
  token: string | undefined,
  expectedRole: SessionPayload['role'] = 'admin'
): SessionPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  if (!body || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(body)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf-8')) as SessionPayload;
    if (parsed.role !== expectedRole || typeof parsed.exp !== 'number' || parsed.exp < Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        result[key] = decodeURIComponent(val);
      } catch {
        result[key] = val;
      }
    }
  }
  return result;
}

function isValidHttpUrl(value: unknown): boolean {
  if (value === undefined || value === null || value === '') return true;
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function isValidPosterUrl(value: unknown): boolean {
  if (value === undefined || value === null || value === '') return true;
  if (typeof value !== 'string') return false;
  if (value.startsWith('data:image/')) {
    return value.length < 3_000_000;
  }
  return isValidHttpUrl(value);
}

function isPrivateIpAddress(ip: string): boolean {
  if (!ip) return true;
  const clean = ip.toLowerCase().replace(/^::ffff:/, '');
  if (net.isIPv4(clean)) {
    const parts = clean.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    return false;
  }
  if (net.isIPv6(clean)) {
    if (clean === '::1' || clean === '::') return true;
    if (clean.startsWith('fe80:') || clean.startsWith('fc') || clean.startsWith('fd')) {
      return true;
    }
    return false;
  }
  return true;
}

function isAllowedGasUrl(value: string): boolean {
  try {
    const parsed = new URL(value.trim());
    return (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'script.google.com' ||
        parsed.hostname === 'script.googleusercontent.com')
    );
  } catch {
    return false;
  }
}

function hasValidCsrfCheck(req: Request): boolean {
  if (req.headers['x-requested-with'] === 'DigitalSathi') return true;
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] || req.headers.host || '').toString().split(',')[0].trim();
  if (origin && host) {
    try {
      return new URL(origin).host === host;
    } catch {
      return false;
    }
  }
  return false;
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  let token: string | undefined;
  let usedCookie = false;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.slice(7).trim();
  } else {
    const cookies = parseCookies(req.headers.cookie);
    token = cookies[COOKIE_NAME];
    usedCookie = true;
  }

  const session = verifySessionToken(token, 'admin');
  if (!session) {
    res.status(401).json({ error: 'Admin authentication required' });
    return;
  }

  if (usedCookie && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    if (!hasValidCsrfCheck(req)) {
      res.status(403).json({ error: 'Missing CSRF request validation' });
      return;
    }
  }

  (req as Request & { admin?: SessionPayload }).admin = session;
  next();
}

function requireCustomer(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  let token: string | undefined;
  let usedCookie = false;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.slice(7).trim();
  } else {
    const cookies = parseCookies(req.headers.cookie);
    token = cookies[CUSTOMER_COOKIE_NAME];
    usedCookie = true;
  }

  const session = verifySessionToken(token, 'customer');
  if (!session) {
    res.status(401).json({ error: 'Customer authentication required' });
    return;
  }

  if (usedCookie && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    if (!hasValidCsrfCheck(req)) {
      res.status(403).json({ error: 'Missing CSRF request validation' });
      return;
    }
  }

  const customer = customers.find((c) => c.id === session.sub);
  if (!customer) {
    res.status(401).json({ error: 'Customer account not found' });
    return;
  }
  if (!customer.active) {
    res.status(403).json({ error: 'Account has been deactivated by Admin. Please contact support.' });
    return;
  }

  (req as Request & { customer?: CustomerAccountRecord }).customer = customer;
  next();
}

function setNamedCookie(req: Request, res: Response, name: string, token: string, maxAgeSeconds = 60 * 60 * 24 * 7) {
  const isHttps =
    req.secure || req.headers['x-forwarded-proto'] === 'https';
  const parts = [
    `${name}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (isHttps) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.append('Set-Cookie', parts.join('; '));
}

function clearNamedCookie(req: Request, res: Response, name: string) {
  const isHttps =
    req.secure || req.headers['x-forwarded-proto'] === 'https';
  const parts = [`${name}=`, 'Path=/', 'HttpOnly', 'Max-Age=0'];
  if (isHttps) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.append('Set-Cookie', parts.join('; '));
}

function setSessionCookie(req: Request, res: Response, token: string) {
  setNamedCookie(req, res, COOKIE_NAME, token, 60 * 60 * 24);
}

function clearSessionCookie(req: Request, res: Response) {
  clearNamedCookie(req, res, COOKIE_NAME);
}

function cleanStr(val: unknown, maxLen = 2000): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function cleanStrArr(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .map((item) => (typeof item === 'string' ? item.trim().slice(0, 500) : ''))
    .filter(Boolean)
    .slice(0, 50);
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '4mb' }));

  // Public Data API (only published / active / non-sensitive content)
  app.get('/api/public/data', (_req, res) => {
    const publicSettings = {
      appName: db.settings.appName,
      taglineEn: db.settings.taglineEn,
      taglineBn: db.settings.taglineBn,
      logoVariant: db.settings.logoVariant,
      defaultLanguage: db.settings.defaultLanguage,
      themeAccent: db.settings.themeAccent,
      pushNotificationsEnabled: db.settings.pushNotificationsEnabled,
      defaultNotificationSound: db.settings.defaultNotificationSound,
      requireLockerPinDefault: db.settings.requireLockerPinDefault,
      aboutEn: db.settings.aboutEn,
      aboutBn: db.settings.aboutBn,
      contactEmail: db.settings.contactEmail,
      contactPhone: db.settings.contactPhone,
      helplineHours: db.settings.helplineHours,
      maintenanceMode: db.settings.maintenanceMode,
      maintenanceMessageEn: db.settings.maintenanceMessageEn,
      maintenanceMessageBn: db.settings.maintenanceMessageBn,
      appVersion: db.settings.appVersion,
      gasWebAppUrl: '',
      lastSyncedAt: db.settings.lastSyncedAt,
    };

    const activeMainServices = [...db.mainServices]
      .filter((m) => m.active)
      .sort((a, b) => a.displayOrder - b.displayOrder);
    const activeMainIds = new Set(activeMainServices.map((m) => m.id));
    const publicServices = [...db.services]
      .filter((s) => s.published && s.active && activeMainIds.has(s.categoryId))
      .sort((a, b) => a.displayOrder - b.displayOrder);

    res.json({
      notifications: db.notifications.filter((n) => n.published),
      mainServices: activeMainServices,
      services: publicServices,
      customScreens: db.customScreens.filter((c) => c.published && c.visible),
      directLinks: db.directLinks.filter((l) => l.active),
      schemes: db.schemes.filter((s) => s.published),
      jobs: db.jobs.filter((j) => j.published),
      settings: publicSettings,
    });
  });

  // Safe header check for whether an external HTTP/HTTPS site allows in-app iframe embedding
  app.get('/api/check-embed', async (req, res) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
    if (!rawUrl || !isValidHttpUrl(rawUrl)) {
      res.status(400).json({ embeddable: false, reason: 'invalid_url' });
      return;
    }
    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch {
      res.status(400).json({ embeddable: false, reason: 'invalid_url' });
      return;
    }

    const host = parsed.hostname.toLowerCase();
    const unbracketedHost = host.replace(/^\[|\]$/g, '');
    if (
      host === 'localhost' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      (net.isIP(unbracketedHost) && isPrivateIpAddress(unbracketedHost))
    ) {
      res.status(400).json({ embeddable: false, reason: 'blocked_host' });
      return;
    }

    try {
      const resolved = await dns.promises.lookup(unbracketedHost, { all: true });
      if (!resolved.length || resolved.some((entry) => isPrivateIpAddress(entry.address))) {
        res.status(400).json({ embeddable: false, reason: 'blocked_host' });
        return;
      }

      const headRes = await fetch(parsed.toString(), {
        method: 'HEAD',
        redirect: 'manual',
        signal: AbortSignal.timeout(2200),
      });
      const xfo = (headRes.headers.get('x-frame-options') || '').toLowerCase();
      const csp = (headRes.headers.get('content-security-policy') || '').toLowerCase();

      const xfoBlocks = xfo.includes('deny') || xfo.includes('sameorigin');
      let cspBlocks = false;
      const faMatch = csp.match(/frame-ancestors\s+([^;]+)/);
      if (faMatch) {
        const val = faMatch[1].trim();
        if (val.includes("'none'") || val.includes("'self'") || !val.includes('*')) {
          cspBlocks = true;
        }
      }

      res.json({ embeddable: !(xfoBlocks || cspBlocks) });
    } catch {
      // Network timeout/probe error: fall back to allowing normal iframe attempt
      res.json({ embeddable: true });
    }
  });

  // Public Problem Report submission
  app.post('/api/reports', (req, res) => {
    const { userName, category, description, contact } = req.body || {};
    const cleanDesc = cleanStr(description, 2000);
    if (!cleanDesc) {
      res.status(400).json({ error: 'Description is required' });
      return;
    }
    const report: ProblemReport = {
      id: `rep-${crypto.randomUUID().slice(0, 8)}`,
      userName: cleanStr(userName, 120) || 'Citizen',
      category: cleanStr(category, 100) || 'General',
      description: cleanDesc,
      contact: cleanStr(contact, 150),
      createdAt: new Date().toISOString(),
    };
    db.reports.unshift(report);
    saveStore();
    res.status(201).json({ ok: true, id: report.id });
  });

  // Admin Authentication
  app.post('/api/admin/login', (req, res) => {
    const { userId, password } = req.body || {};
    if (typeof userId !== 'string' || typeof password !== 'string' || !userId.trim() || !password) {
      res.status(400).json({ error: 'Invalid Admin ID or Password' });
      return;
    }

    if (!verifyAdminCredentials(userId, password)) {
      res.status(401).json({ error: 'Invalid Admin ID or Password' });
      return;
    }

    const token = signSessionToken({
      role: 'admin',
      sub: userId.trim(),
      exp: Date.now() + 24 * 60 * 60 * 1000,
    });

    setSessionCookie(req, res, token);
    res.json({ ok: true, adminId: userId.trim(), token });
  });

  app.get('/api/admin/session', (req, res) => {
    const authHeader = req.headers.authorization;
    const cookies = parseCookies(req.headers.cookie);
    const token =
      authHeader && authHeader.startsWith('Bearer ')
        ? authHeader.slice(7).trim()
        : cookies[COOKIE_NAME];
    const session = verifySessionToken(token);
    if (!session) {
      res.json({ authenticated: false });
      return;
    }
    res.json({ authenticated: true, adminId: session.sub });
  });

  app.post('/api/admin/logout', (req, res) => {
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  // Admin Full Data Read
  app.get('/api/admin/data', requireAdmin, (_req, res) => {
    res.json(db);
  });

  // Notifications CRUD
  app.post('/api/admin/notifications', requireAdmin, (req, res) => {
    const body = req.body || {};
    const titleEn = cleanStr(body.titleEn, 240);
    const titleBn = cleanStr(body.titleBn, 240);
    if (!titleEn && !titleBn) {
      res.status(400).json({ error: 'Notification title is required' });
      return;
    }
    if (!isValidHttpUrl(body.officialLink)) {
      res.status(400).json({ error: 'Invalid official link URL (must start with http:// or https://)' });
      return;
    }
    if (!isValidPosterUrl(body.posterUrl)) {
      res.status(400).json({ error: 'Invalid poster image URL or file too large' });
      return;
    }
    const nowIso = new Date().toISOString();
    const item: AppNotification = {
      id: `noti-${crypto.randomUUID().slice(0, 8)}`,
      titleEn: titleEn || titleBn,
      titleBn: titleBn || titleEn,
      descriptionEn: cleanStr(body.descriptionEn, 4000),
      descriptionBn: cleanStr(body.descriptionBn, 4000),
      type: body.type === 'important' ? 'important' : 'normal',
      date: cleanStr(body.date, 40) || nowIso.slice(0, 10),
      posterUrl: cleanStr(body.posterUrl, 3_000_000),
      officialLink: cleanStr(body.officialLink, 1000),
      published: Boolean(body.published),
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    db.notifications.unshift(item);
    saveStore();
    res.status(201).json(item);
  });

  app.put('/api/admin/notifications/:id', requireAdmin, (req, res) => {
    const idx = db.notifications.findIndex((n) => n.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Notification not found' });
      return;
    }
    const body = req.body || {};
    if (body.officialLink !== undefined && !isValidHttpUrl(body.officialLink)) {
      res.status(400).json({ error: 'Invalid official link URL' });
      return;
    }
    if (body.posterUrl !== undefined && !isValidPosterUrl(body.posterUrl)) {
      res.status(400).json({ error: 'Invalid poster image' });
      return;
    }
    const cur = db.notifications[idx];
    db.notifications[idx] = {
      ...cur,
      titleEn: body.titleEn !== undefined ? cleanStr(body.titleEn, 240) : cur.titleEn,
      titleBn: body.titleBn !== undefined ? cleanStr(body.titleBn, 240) : cur.titleBn,
      descriptionEn: body.descriptionEn !== undefined ? cleanStr(body.descriptionEn, 4000) : cur.descriptionEn,
      descriptionBn: body.descriptionBn !== undefined ? cleanStr(body.descriptionBn, 4000) : cur.descriptionBn,
      type: body.type === 'important' ? 'important' : body.type === 'normal' ? 'normal' : cur.type,
      date: body.date !== undefined ? cleanStr(body.date, 40) : cur.date,
      posterUrl: body.posterUrl !== undefined ? cleanStr(body.posterUrl, 3_000_000) : cur.posterUrl,
      officialLink: body.officialLink !== undefined ? cleanStr(body.officialLink, 1000) : cur.officialLink,
      published: body.published !== undefined ? Boolean(body.published) : cur.published,
      updatedAt: new Date().toISOString(),
    };
    saveStore();
    res.json(db.notifications[idx]);
  });

  app.delete('/api/admin/notifications/:id', requireAdmin, (req, res) => {
    db.notifications = db.notifications.filter((n) => n.id !== req.params.id);
    saveStore();
    res.json({ ok: true });
  });

  // Main Services CRUD
  app.post('/api/admin/main-services', requireAdmin, (req, res) => {
    const body = req.body || {};
    const nameEn = cleanStr(body.nameEn, 160);
    const nameBn = cleanStr(body.nameBn, 160);
    if (!nameEn && !nameBn) {
      res.status(400).json({ error: 'Main Service name is required' });
      return;
    }
    const nowIso = new Date().toISOString();
    const maxOrder = db.mainServices.reduce((m, item) => Math.max(m, item.displayOrder), 0);
    const item: MainService = {
      id: `main-${crypto.randomUUID().slice(0, 8)}`,
      nameEn: nameEn || nameBn,
      nameBn: nameBn || nameEn,
      iconName: cleanStr(body.iconName, 60) || 'LayoutGrid',
      accent: ['blue', 'saffron', 'green'].includes(String(body.accent))
        ? (body.accent as MainService['accent'])
        : 'blue',
      descriptionEn: cleanStr(body.descriptionEn, 1000),
      descriptionBn: cleanStr(body.descriptionBn, 1000),
      displayOrder:
        typeof body.displayOrder === 'number' && Number.isFinite(body.displayOrder)
          ? body.displayOrder
          : maxOrder + 1,
      active: body.active !== undefined ? Boolean(body.active) : true,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    db.mainServices.push(item);
    saveStore();
    res.status(201).json(item);
  });

  app.put('/api/admin/main-services/:id', requireAdmin, (req, res) => {
    const idx = db.mainServices.findIndex((m) => m.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Main Service not found' });
      return;
    }
    const body = req.body || {};
    const cur = db.mainServices[idx];
    db.mainServices[idx] = {
      ...cur,
      nameEn: body.nameEn !== undefined ? cleanStr(body.nameEn, 160) : cur.nameEn,
      nameBn: body.nameBn !== undefined ? cleanStr(body.nameBn, 160) : cur.nameBn,
      iconName: body.iconName !== undefined ? cleanStr(body.iconName, 60) : cur.iconName,
      accent: ['blue', 'saffron', 'green'].includes(String(body.accent))
        ? (body.accent as MainService['accent'])
        : cur.accent,
      descriptionEn:
        body.descriptionEn !== undefined
          ? cleanStr(body.descriptionEn, 1000)
          : cur.descriptionEn,
      descriptionBn:
        body.descriptionBn !== undefined
          ? cleanStr(body.descriptionBn, 1000)
          : cur.descriptionBn,
      displayOrder:
        typeof body.displayOrder === 'number' && Number.isFinite(body.displayOrder)
          ? body.displayOrder
          : cur.displayOrder,
      active: body.active !== undefined ? Boolean(body.active) : cur.active,
      updatedAt: new Date().toISOString(),
    };
    saveStore();
    res.json(db.mainServices[idx]);
  });

  app.delete('/api/admin/main-services/:id', requireAdmin, (req, res) => {
    const id = req.params.id;
    db.mainServices = db.mainServices.filter((m) => m.id !== id);
    db.services = db.services.filter((s) => s.categoryId !== id);
    saveStore();
    res.json({ ok: true });
  });

  // Sub-Services CRUD
  app.post('/api/admin/services', requireAdmin, (req, res) => {
    const body = req.body || {};
    const nameEn = cleanStr(body.nameEn, 240);
    const nameBn = cleanStr(body.nameBn, 240);
    if (!nameEn && !nameBn) {
      res.status(400).json({ error: 'Sub-Service name is required' });
      return;
    }
    if (!isValidHttpUrl(body.officialLink)) {
      res.status(400).json({ error: 'Invalid official link URL (must start with http:// or https://)' });
      return;
    }
    const nowIso = new Date().toISOString();
    const catId = cleanStr(body.categoryId, 80) || db.mainServices[0]?.id || 'other';
    const siblingCount = db.services.filter((s) => s.categoryId === catId).length;
    const cleanLink = cleanStr(body.officialLink, 1000);

    const item: GovService = {
      id: `srv-${crypto.randomUUID().slice(0, 8)}`,
      categoryId: catId,
      nameEn: nameEn || nameBn,
      nameBn: nameBn || nameEn,
      iconName: cleanStr(body.iconName, 60) || 'FileText',
      descriptionEn: cleanStr(body.descriptionEn, 3000),
      descriptionBn: cleanStr(body.descriptionBn, 3000),
      whoCanApplyEn: cleanStr(body.whoCanApplyEn, 1500),
      whoCanApplyBn: cleanStr(body.whoCanApplyBn, 1500),
      requiredDocuments: cleanStrArr(body.requiredDocuments),
      instructions: cleanStrArr(body.instructions),
      statusInfoEn: cleanStr(body.statusInfoEn, 1000),
      statusInfoBn: cleanStr(body.statusInfoBn, 1000),
      officialLink: cleanLink,
      linkActive:
        body.linkActive !== undefined ? Boolean(body.linkActive) : Boolean(cleanLink),
      buttonType: normalizeButtonType(body.buttonType),
      buttonLabelEn: cleanStr(body.buttonLabelEn, 80),
      buttonLabelBn: cleanStr(body.buttonLabelBn, 80),
      displayOrder:
        typeof body.displayOrder === 'number' && Number.isFinite(body.displayOrder)
          ? body.displayOrder
          : siblingCount + 1,
      active: body.active !== undefined ? Boolean(body.active) : true,
      published: body.published !== undefined ? Boolean(body.published) : true,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    db.services.push(item);
    saveStore();
    res.status(201).json(item);
  });

  app.put('/api/admin/services/:id', requireAdmin, (req, res) => {
    const idx = db.services.findIndex((s) => s.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Service not found' });
      return;
    }
    const body = req.body || {};
    if (body.officialLink !== undefined && !isValidHttpUrl(body.officialLink)) {
      res.status(400).json({ error: 'Invalid official link URL (must start with http:// or https://)' });
      return;
    }
    const cur = db.services[idx];
    const nextLink =
      body.officialLink !== undefined ? cleanStr(body.officialLink, 1000) : cur.officialLink;
    db.services[idx] = {
      ...cur,
      categoryId: body.categoryId ? cleanStr(body.categoryId, 80) : cur.categoryId,
      nameEn: body.nameEn !== undefined ? cleanStr(body.nameEn, 240) : cur.nameEn,
      nameBn: body.nameBn !== undefined ? cleanStr(body.nameBn, 240) : cur.nameBn,
      iconName: body.iconName !== undefined ? cleanStr(body.iconName, 60) : cur.iconName,
      descriptionEn: body.descriptionEn !== undefined ? cleanStr(body.descriptionEn, 3000) : cur.descriptionEn,
      descriptionBn: body.descriptionBn !== undefined ? cleanStr(body.descriptionBn, 3000) : cur.descriptionBn,
      whoCanApplyEn: body.whoCanApplyEn !== undefined ? cleanStr(body.whoCanApplyEn, 1500) : cur.whoCanApplyEn,
      whoCanApplyBn: body.whoCanApplyBn !== undefined ? cleanStr(body.whoCanApplyBn, 1500) : cur.whoCanApplyBn,
      requiredDocuments: body.requiredDocuments !== undefined ? cleanStrArr(body.requiredDocuments) : cur.requiredDocuments,
      instructions: body.instructions !== undefined ? cleanStrArr(body.instructions) : cur.instructions,
      statusInfoEn: body.statusInfoEn !== undefined ? cleanStr(body.statusInfoEn, 1000) : cur.statusInfoEn,
      statusInfoBn: body.statusInfoBn !== undefined ? cleanStr(body.statusInfoBn, 1000) : cur.statusInfoBn,
      officialLink: nextLink,
      linkActive:
        body.linkActive !== undefined
          ? Boolean(body.linkActive)
          : body.officialLink !== undefined
            ? Boolean(nextLink)
            : cur.linkActive,
      buttonType:
        body.buttonType !== undefined
          ? normalizeButtonType(body.buttonType)
          : cur.buttonType,
      buttonLabelEn:
        body.buttonLabelEn !== undefined
          ? cleanStr(body.buttonLabelEn, 80)
          : cur.buttonLabelEn,
      buttonLabelBn:
        body.buttonLabelBn !== undefined
          ? cleanStr(body.buttonLabelBn, 80)
          : cur.buttonLabelBn,
      displayOrder:
        typeof body.displayOrder === 'number' && Number.isFinite(body.displayOrder)
          ? body.displayOrder
          : cur.displayOrder,
      active: body.active !== undefined ? Boolean(body.active) : cur.active,
      published: body.published !== undefined ? Boolean(body.published) : cur.published,
      updatedAt: new Date().toISOString(),
    };
    saveStore();
    res.json(db.services[idx]);
  });

  app.delete('/api/admin/services/:id', requireAdmin, (req, res) => {
    db.services = db.services.filter((s) => s.id !== req.params.id);
    saveStore();
    res.json({ ok: true });
  });

  // Custom Screens CRUD
  app.post('/api/admin/screens', requireAdmin, (req, res) => {
    const body = req.body || {};
    const nameEn = cleanStr(body.nameEn, 240);
    const nameBn = cleanStr(body.nameBn, 240);
    if (!nameEn && !nameBn) {
      res.status(400).json({ error: 'Screen name is required' });
      return;
    }
    if (!isValidHttpUrl(body.officialLink)) {
      res.status(400).json({ error: 'Invalid official link URL' });
      return;
    }
    const nowIso = new Date().toISOString();
    const item: CustomScreen = {
      id: `scr-${crypto.randomUUID().slice(0, 8)}`,
      nameEn: nameEn || nameBn,
      nameBn: nameBn || nameEn,
      iconName: cleanStr(body.iconName, 60) || 'Layers',
      descriptionEn: cleanStr(body.descriptionEn, 3000),
      descriptionBn: cleanStr(body.descriptionBn, 3000),
      parentCategory: (cleanStr(body.parentCategory, 40) as CustomScreen['parentCategory']) || 'other',
      screenType: (['guide', 'form-info', 'portal', 'notice'].includes(body.screenType)
        ? body.screenType
        : 'guide') as CustomScreen['screenType'],
      requiredDocuments: cleanStrArr(body.requiredDocuments),
      instructions: cleanStrArr(body.instructions),
      officialLink: cleanStr(body.officialLink, 1000),
      visible: body.visible !== undefined ? Boolean(body.visible) : true,
      published: body.published !== undefined ? Boolean(body.published) : true,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    db.customScreens.unshift(item);
    saveStore();
    res.status(201).json(item);
  });

  app.put('/api/admin/screens/:id', requireAdmin, (req, res) => {
    const idx = db.customScreens.findIndex((c) => c.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Screen not found' });
      return;
    }
    const body = req.body || {};
    if (body.officialLink !== undefined && !isValidHttpUrl(body.officialLink)) {
      res.status(400).json({ error: 'Invalid official link URL' });
      return;
    }
    const cur = db.customScreens[idx];
    db.customScreens[idx] = {
      ...cur,
      nameEn: body.nameEn !== undefined ? cleanStr(body.nameEn, 240) : cur.nameEn,
      nameBn: body.nameBn !== undefined ? cleanStr(body.nameBn, 240) : cur.nameBn,
      iconName: body.iconName !== undefined ? cleanStr(body.iconName, 60) : cur.iconName,
      descriptionEn: body.descriptionEn !== undefined ? cleanStr(body.descriptionEn, 3000) : cur.descriptionEn,
      descriptionBn: body.descriptionBn !== undefined ? cleanStr(body.descriptionBn, 3000) : cur.descriptionBn,
      parentCategory: body.parentCategory
        ? (cleanStr(body.parentCategory, 40) as CustomScreen['parentCategory'])
        : cur.parentCategory,
      screenType: ['guide', 'form-info', 'portal', 'notice'].includes(body.screenType)
        ? body.screenType
        : cur.screenType,
      requiredDocuments: body.requiredDocuments !== undefined ? cleanStrArr(body.requiredDocuments) : cur.requiredDocuments,
      instructions: body.instructions !== undefined ? cleanStrArr(body.instructions) : cur.instructions,
      officialLink: body.officialLink !== undefined ? cleanStr(body.officialLink, 1000) : cur.officialLink,
      visible: body.visible !== undefined ? Boolean(body.visible) : cur.visible,
      published: body.published !== undefined ? Boolean(body.published) : cur.published,
      updatedAt: new Date().toISOString(),
    };
    saveStore();
    res.json(db.customScreens[idx]);
  });

  app.delete('/api/admin/screens/:id', requireAdmin, (req, res) => {
    db.customScreens = db.customScreens.filter((c) => c.id !== req.params.id);
    saveStore();
    res.json({ ok: true });
  });

  // Direct Links CRUD
  app.post('/api/admin/links', requireAdmin, (req, res) => {
    const body = req.body || {};
    const url = cleanStr(body.url, 1000);
    if (!url || !isValidHttpUrl(url)) {
      res.status(400).json({ error: 'Valid http:// or https:// URL is required' });
      return;
    }
    const nowIso = new Date().toISOString();
    const item: DirectLink = {
      id: `lnk-${crypto.randomUUID().slice(0, 8)}`,
      titleEn: cleanStr(body.titleEn, 200) || 'Official Portal',
      titleBn: cleanStr(body.titleBn, 200) || 'অফিসিয়াল পোর্টাল',
      description: cleanStr(body.description, 1000),
      url,
      targetType: ['service', 'screen', 'scheme', 'job', 'notification'].includes(body.targetType)
        ? body.targetType
        : 'service',
      targetId: cleanStr(body.targetId, 80),
      active: body.active !== undefined ? Boolean(body.active) : true,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    db.directLinks.unshift(item);
    saveStore();
    res.status(201).json(item);
  });

  app.put('/api/admin/links/:id', requireAdmin, (req, res) => {
    const idx = db.directLinks.findIndex((l) => l.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Link not found' });
      return;
    }
    const body = req.body || {};
    if (body.url !== undefined && (!body.url || !isValidHttpUrl(body.url))) {
      res.status(400).json({ error: 'Valid http:// or https:// URL is required' });
      return;
    }
    const cur = db.directLinks[idx];
    db.directLinks[idx] = {
      ...cur,
      titleEn: body.titleEn !== undefined ? cleanStr(body.titleEn, 200) : cur.titleEn,
      titleBn: body.titleBn !== undefined ? cleanStr(body.titleBn, 200) : cur.titleBn,
      description: body.description !== undefined ? cleanStr(body.description, 1000) : cur.description,
      url: body.url !== undefined ? cleanStr(body.url, 1000) : cur.url,
      targetType: ['service', 'screen', 'scheme', 'job', 'notification'].includes(body.targetType)
        ? body.targetType
        : cur.targetType,
      targetId: body.targetId !== undefined ? cleanStr(body.targetId, 80) : cur.targetId,
      active: body.active !== undefined ? Boolean(body.active) : cur.active,
      updatedAt: new Date().toISOString(),
    };
    saveStore();
    res.json(db.directLinks[idx]);
  });

  app.delete('/api/admin/links/:id', requireAdmin, (req, res) => {
    db.directLinks = db.directLinks.filter((l) => l.id !== req.params.id);
    saveStore();
    res.json({ ok: true });
  });

  // Government Schemes CRUD
  app.post('/api/admin/schemes', requireAdmin, (req, res) => {
    const body = req.body || {};
    const nameEn = cleanStr(body.nameEn, 240);
    const nameBn = cleanStr(body.nameBn, 240);
    if (!nameEn && !nameBn) {
      res.status(400).json({ error: 'Scheme name is required' });
      return;
    }
    if (!isValidHttpUrl(body.officialLink)) {
      res.status(400).json({ error: 'Invalid official link URL' });
      return;
    }
    const nowIso = new Date().toISOString();
    const item: GovScheme = {
      id: `sch-${crypto.randomUUID().slice(0, 8)}`,
      nameEn: nameEn || nameBn,
      nameBn: nameBn || nameEn,
      descriptionEn: cleanStr(body.descriptionEn, 3000),
      descriptionBn: cleanStr(body.descriptionBn, 3000),
      eligibilityEn: cleanStr(body.eligibilityEn, 2000),
      eligibilityBn: cleanStr(body.eligibilityBn, 2000),
      benefitsEn: cleanStr(body.benefitsEn, 2000),
      benefitsBn: cleanStr(body.benefitsBn, 2000),
      requiredDocuments: cleanStrArr(body.requiredDocuments),
      procedure: cleanStrArr(body.procedure),
      lastDate: cleanStr(body.lastDate, 100),
      officialLink: cleanStr(body.officialLink, 1000),
      published: body.published !== undefined ? Boolean(body.published) : true,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    db.schemes.unshift(item);
    saveStore();
    res.status(201).json(item);
  });

  app.put('/api/admin/schemes/:id', requireAdmin, (req, res) => {
    const idx = db.schemes.findIndex((s) => s.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Scheme not found' });
      return;
    }
    const body = req.body || {};
    if (body.officialLink !== undefined && !isValidHttpUrl(body.officialLink)) {
      res.status(400).json({ error: 'Invalid official link URL' });
      return;
    }
    const cur = db.schemes[idx];
    db.schemes[idx] = {
      ...cur,
      nameEn: body.nameEn !== undefined ? cleanStr(body.nameEn, 240) : cur.nameEn,
      nameBn: body.nameBn !== undefined ? cleanStr(body.nameBn, 240) : cur.nameBn,
      descriptionEn: body.descriptionEn !== undefined ? cleanStr(body.descriptionEn, 3000) : cur.descriptionEn,
      descriptionBn: body.descriptionBn !== undefined ? cleanStr(body.descriptionBn, 3000) : cur.descriptionBn,
      eligibilityEn: body.eligibilityEn !== undefined ? cleanStr(body.eligibilityEn, 2000) : cur.eligibilityEn,
      eligibilityBn: body.eligibilityBn !== undefined ? cleanStr(body.eligibilityBn, 2000) : cur.eligibilityBn,
      benefitsEn: body.benefitsEn !== undefined ? cleanStr(body.benefitsEn, 2000) : cur.benefitsEn,
      benefitsBn: body.benefitsBn !== undefined ? cleanStr(body.benefitsBn, 2000) : cur.benefitsBn,
      requiredDocuments: body.requiredDocuments !== undefined ? cleanStrArr(body.requiredDocuments) : cur.requiredDocuments,
      procedure: body.procedure !== undefined ? cleanStrArr(body.procedure) : cur.procedure,
      lastDate: body.lastDate !== undefined ? cleanStr(body.lastDate, 100) : cur.lastDate,
      officialLink: body.officialLink !== undefined ? cleanStr(body.officialLink, 1000) : cur.officialLink,
      published: body.published !== undefined ? Boolean(body.published) : cur.published,
      updatedAt: new Date().toISOString(),
    };
    saveStore();
    res.json(db.schemes[idx]);
  });

  app.delete('/api/admin/schemes/:id', requireAdmin, (req, res) => {
    db.schemes = db.schemes.filter((s) => s.id !== req.params.id);
    saveStore();
    res.json({ ok: true });
  });

  // Job Alerts CRUD
  app.post('/api/admin/jobs', requireAdmin, (req, res) => {
    const body = req.body || {};
    const titleEn = cleanStr(body.titleEn, 240);
    const titleBn = cleanStr(body.titleBn, 240);
    if (!titleEn && !titleBn) {
      res.status(400).json({ error: 'Job title is required' });
      return;
    }
    if (!isValidHttpUrl(body.officialLink)) {
      res.status(400).json({ error: 'Invalid official link URL' });
      return;
    }
    const nowIso = new Date().toISOString();
    const item: JobAlert = {
      id: `job-${crypto.randomUUID().slice(0, 8)}`,
      titleEn: titleEn || titleBn,
      titleBn: titleBn || titleEn,
      department: cleanStr(body.department, 240),
      vacancies: cleanStr(body.vacancies, 500),
      eligibility: cleanStr(body.eligibility, 1500),
      ageLimit: cleanStr(body.ageLimit, 200),
      qualification: cleanStr(body.qualification, 500),
      startDate: cleanStr(body.startDate, 80),
      lastDate: cleanStr(body.lastDate, 80),
      examDate: cleanStr(body.examDate, 80),
      requiredDocuments: cleanStrArr(body.requiredDocuments),
      applicationFee: cleanStr(body.applicationFee, 300),
      detailsEn: cleanStr(body.detailsEn, 3000),
      detailsBn: cleanStr(body.detailsBn, 3000),
      importantNotice: cleanStr(body.importantNotice, 1500),
      officialLink: cleanStr(body.officialLink, 1000),
      published: body.published !== undefined ? Boolean(body.published) : true,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    db.jobs.unshift(item);
    saveStore();
    res.status(201).json(item);
  });

  app.put('/api/admin/jobs/:id', requireAdmin, (req, res) => {
    const idx = db.jobs.findIndex((j) => j.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Job alert not found' });
      return;
    }
    const body = req.body || {};
    if (body.officialLink !== undefined && !isValidHttpUrl(body.officialLink)) {
      res.status(400).json({ error: 'Invalid official link URL' });
      return;
    }
    const cur = db.jobs[idx];
    db.jobs[idx] = {
      ...cur,
      titleEn: body.titleEn !== undefined ? cleanStr(body.titleEn, 240) : cur.titleEn,
      titleBn: body.titleBn !== undefined ? cleanStr(body.titleBn, 240) : cur.titleBn,
      department: body.department !== undefined ? cleanStr(body.department, 240) : cur.department,
      vacancies: body.vacancies !== undefined ? cleanStr(body.vacancies, 500) : cur.vacancies,
      eligibility: body.eligibility !== undefined ? cleanStr(body.eligibility, 1500) : cur.eligibility,
      ageLimit: body.ageLimit !== undefined ? cleanStr(body.ageLimit, 200) : cur.ageLimit,
      qualification: body.qualification !== undefined ? cleanStr(body.qualification, 500) : cur.qualification,
      startDate: body.startDate !== undefined ? cleanStr(body.startDate, 80) : cur.startDate,
      lastDate: body.lastDate !== undefined ? cleanStr(body.lastDate, 80) : cur.lastDate,
      examDate: body.examDate !== undefined ? cleanStr(body.examDate, 80) : cur.examDate,
      requiredDocuments: body.requiredDocuments !== undefined ? cleanStrArr(body.requiredDocuments) : cur.requiredDocuments,
      applicationFee: body.applicationFee !== undefined ? cleanStr(body.applicationFee, 300) : cur.applicationFee,
      detailsEn: body.detailsEn !== undefined ? cleanStr(body.detailsEn, 3000) : cur.detailsEn,
      detailsBn: body.detailsBn !== undefined ? cleanStr(body.detailsBn, 3000) : cur.detailsBn,
      importantNotice: body.importantNotice !== undefined ? cleanStr(body.importantNotice, 1500) : cur.importantNotice,
      officialLink: body.officialLink !== undefined ? cleanStr(body.officialLink, 1000) : cur.officialLink,
      published: body.published !== undefined ? Boolean(body.published) : cur.published,
      updatedAt: new Date().toISOString(),
    };
    saveStore();
    res.json(db.jobs[idx]);
  });

  app.delete('/api/admin/jobs/:id', requireAdmin, (req, res) => {
    db.jobs = db.jobs.filter((j) => j.id !== req.params.id);
    saveStore();
    res.json({ ok: true });
  });

  // App Settings Admin
  app.put('/api/admin/settings', requireAdmin, (req, res) => {
    const body = (req.body || {}) as Partial<AppSettings>;
    if (body.gasWebAppUrl && !isAllowedGasUrl(body.gasWebAppUrl)) {
      res.status(400).json({
        error: 'Google Apps Script URL must start with https://script.google.com/ or https://script.googleusercontent.com/',
      });
      return;
    }

    db.settings = {
      ...db.settings,
      appName: body.appName !== undefined ? cleanStr(body.appName, 80) || 'Digital Sathi' : db.settings.appName,
      taglineEn: body.taglineEn !== undefined ? cleanStr(body.taglineEn, 120) : db.settings.taglineEn,
      taglineBn: body.taglineBn !== undefined ? cleanStr(body.taglineBn, 120) : db.settings.taglineBn,
      logoVariant: body.logoVariant === 'emblem' ? 'emblem' : body.logoVariant === 'shield' ? 'shield' : db.settings.logoVariant,
      defaultLanguage: body.defaultLanguage === 'en' ? 'en' : body.defaultLanguage === 'bn' ? 'bn' : db.settings.defaultLanguage,
      themeAccent: ['royal', 'civic', 'saffron'].includes(String(body.themeAccent))
        ? (body.themeAccent as AppSettings['themeAccent'])
        : db.settings.themeAccent,
      pushNotificationsEnabled:
        body.pushNotificationsEnabled !== undefined
          ? Boolean(body.pushNotificationsEnabled)
          : db.settings.pushNotificationsEnabled,
      defaultNotificationSound:
        body.defaultNotificationSound !== undefined
          ? Boolean(body.defaultNotificationSound)
          : db.settings.defaultNotificationSound,
      requireLockerPinDefault:
        body.requireLockerPinDefault !== undefined
          ? Boolean(body.requireLockerPinDefault)
          : db.settings.requireLockerPinDefault,
      aboutEn: body.aboutEn !== undefined ? cleanStr(body.aboutEn, 3000) : db.settings.aboutEn,
      aboutBn: body.aboutBn !== undefined ? cleanStr(body.aboutBn, 3000) : db.settings.aboutBn,
      contactEmail: body.contactEmail !== undefined ? cleanStr(body.contactEmail, 160) : db.settings.contactEmail,
      contactPhone: body.contactPhone !== undefined ? cleanStr(body.contactPhone, 80) : db.settings.contactPhone,
      helplineHours: body.helplineHours !== undefined ? cleanStr(body.helplineHours, 160) : db.settings.helplineHours,
      maintenanceMode: body.maintenanceMode !== undefined ? Boolean(body.maintenanceMode) : db.settings.maintenanceMode,
      maintenanceMessageEn:
        body.maintenanceMessageEn !== undefined
          ? cleanStr(body.maintenanceMessageEn, 500)
          : db.settings.maintenanceMessageEn,
      maintenanceMessageBn:
        body.maintenanceMessageBn !== undefined
          ? cleanStr(body.maintenanceMessageBn, 500)
          : db.settings.maintenanceMessageBn,
      appVersion: body.appVersion !== undefined ? cleanStr(body.appVersion, 40) : db.settings.appVersion,
      gasWebAppUrl: body.gasWebAppUrl !== undefined ? cleanStr(body.gasWebAppUrl, 500) : db.settings.gasWebAppUrl,
    };
    saveStore();
    res.json(db.settings);
  });

  // Delete problem report
  app.delete('/api/admin/reports/:id', requireAdmin, (req, res) => {
    db.reports = db.reports.filter((r) => r.id !== req.params.id);
    saveStore();
    res.json({ ok: true });
  });

  // Google Apps Script + Google Sheets Sync (free serverless backend integration)
  app.post('/api/admin/gas-sync', requireAdmin, async (req, res) => {
    const mode = req.body?.mode === 'pull' ? 'pull' : 'push';
    const url = cleanStr(req.body?.gasWebAppUrl || db.settings.gasWebAppUrl, 500);
    if (!url || !isAllowedGasUrl(url)) {
      res.status(400).json({
        error: 'Configure a valid https://script.google.com/... Web App URL first.',
      });
      return;
    }

    try {
      if (mode === 'push') {
        const resp = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'syncPush',
            payload: {
              notifications: db.notifications,
              mainServices: db.mainServices,
              services: db.services,
              customScreens: db.customScreens,
              directLinks: db.directLinks,
              schemes: db.schemes,
              jobs: db.jobs,
              settings: { ...db.settings, gasWebAppUrl: '' },
            },
          }),
        });
        if (!resp.ok) {
          res.status(502).json({ error: `Google Apps Script returned HTTP ${resp.status}` });
          return;
        }
        db.settings.lastSyncedAt = new Date().toISOString();
        saveStore();
        res.json({ ok: true, syncedAt: db.settings.lastSyncedAt, mode: 'push' });
      } else {
        const resp = await fetch(`${url}${url.includes('?') ? '&' : '?'}action=syncPull`);
        if (!resp.ok) {
          res.status(502).json({ error: `Google Apps Script returned HTTP ${resp.status}` });
          return;
        }
        const remote = (await resp.json()) as Partial<AppDatabase>;
        if (Array.isArray(remote.notifications)) db.notifications = remote.notifications;
        if (Array.isArray(remote.mainServices)) db.mainServices = remote.mainServices;
        if (Array.isArray(remote.services)) db.services = remote.services;
        if (Array.isArray(remote.customScreens)) db.customScreens = remote.customScreens;
        if (Array.isArray(remote.directLinks)) db.directLinks = remote.directLinks;
        if (Array.isArray(remote.schemes)) db.schemes = remote.schemes;
        if (Array.isArray(remote.jobs)) db.jobs = remote.jobs;
        db.settings.lastSyncedAt = new Date().toISOString();
        saveStore();
        res.json({ ok: true, syncedAt: db.settings.lastSyncedAt, mode: 'pull', db });
      }
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Failed to connect to Google Apps Script',
      });
    }
  });

  // Customer Authentication, Recovery, Profile, Documents & Application History
  app.post('/api/customer/register', (req, res) => {
    const body = req.body || {};
    const fullName = cleanStr(body.fullName, 120);
    const mobile = normalizeMobile(body.mobile);
    const password = typeof body.password === 'string' ? body.password : '';
    const confirmPassword = typeof body.confirmPassword === 'string' ? body.confirmPassword : '';
    const recoveryPin = typeof body.recoveryPin === 'string' ? body.recoveryPin.trim() : '';

    if (!fullName) {
      res.status(400).json({ error: 'Full Name is required' });
      return;
    }
    if (!mobile) {
      res.status(400).json({ error: 'Please enter a valid 10-digit mobile number' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters' });
      return;
    }
    if (password !== confirmPassword) {
      res.status(400).json({ error: 'Passwords do not match' });
      return;
    }
    if (!/^\d{4,6}$/.test(recoveryPin)) {
      res.status(400).json({ error: 'Recovery PIN must be 4 to 6 digits' });
      return;
    }

    const existing = customers.find((c) => c.mobile === mobile);
    if (existing) {
      res.status(409).json({
        error: 'An account with this mobile number already exists. Please login instead.',
      });
      return;
    }

    const nowIso = new Date().toISOString();
    const customerId = `DS-${Date.now().toString(36).toUpperCase().slice(-4)}${crypto
      .randomBytes(2)
      .toString('hex')
      .toUpperCase()}`;

    const record: CustomerAccountRecord = {
      id: customerId,
      fullName,
      mobile,
      district: cleanStr(body.district, 120),
      email: cleanStr(body.email, 160),
      address: cleanStr(body.address, 400),
      passwordHash: hashSecret(password),
      recoveryPinHash: hashSecret(recoveryPin),
      lockerPinHash: null,
      mustChangePassword: false,
      active: true,
      createdAt: nowIso,
      lastLoginAt: nowIso,
      applications: [],
      savedForms: [],
      documents: [],
    };

    customers.unshift(record);
    saveCustomers();

    const token = signSessionToken({
      role: 'customer',
      sub: record.id,
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    });
    setNamedCookie(req, res, CUSTOMER_COOKIE_NAME, token, 60 * 60 * 24 * 7);
    res.status(201).json({
      ok: true,
      token,
      customer: toPublicCustomer(record),
    });
  });

  app.post('/api/customer/login', (req, res) => {
    const body = req.body || {};
    const mobile = normalizeMobile(body.mobile);
    const password = typeof body.password === 'string' ? body.password : '';

    if (!mobile || !password) {
      res.status(400).json({ error: 'Mobile number and password are required' });
      return;
    }

    const rlKey = getRateLimitKey(req, 'cust-login', mobile);
    const rl = checkRateLimit(rlKey, 5);
    if (!rl.allowed) {
      res.status(429).json({
        error: `Too many failed login attempts. Try again in ${Math.ceil(rl.retryAfterSec / 60)} minute(s).`,
      });
      return;
    }

    const customer = customers.find((c) => c.mobile === mobile);
    if (!customer || !verifySecret(password, customer.passwordHash)) {
      recordFailedAttempt(rlKey);
      res.status(401).json({ error: 'Invalid mobile number or password' });
      return;
    }

    if (!customer.active) {
      res.status(403).json({
        error: 'This account has been deactivated by Admin. Please contact support.',
      });
      return;
    }

    clearRateLimit(rlKey);
    customer.lastLoginAt = new Date().toISOString();
    saveCustomers();

    const token = signSessionToken({
      role: 'customer',
      sub: customer.id,
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    });
    setNamedCookie(req, res, CUSTOMER_COOKIE_NAME, token, 60 * 60 * 24 * 7);
    res.json({
      ok: true,
      token,
      customer: toPublicCustomer(customer),
    });
  });

  app.get('/api/customer/session', (req, res) => {
    const authHeader = req.headers.authorization;
    const cookies = parseCookies(req.headers.cookie);
    const token =
      authHeader && authHeader.startsWith('Bearer ')
        ? authHeader.slice(7).trim()
        : cookies[CUSTOMER_COOKIE_NAME];
    const session = verifySessionToken(token, 'customer');
    if (!session) {
      res.json({ authenticated: false });
      return;
    }
    const customer = customers.find((c) => c.id === session.sub);
    if (!customer || !customer.active) {
      res.json({ authenticated: false });
      return;
    }
    res.json({
      authenticated: true,
      customer: toPublicCustomer(customer),
    });
  });

  app.post('/api/customer/logout', (req, res) => {
    clearNamedCookie(req, res, CUSTOMER_COOKIE_NAME);
    res.json({ ok: true });
  });

  // Forgot Password (No OTP — Mobile Number + Recovery PIN)
  app.post('/api/customer/recover/verify', (req, res) => {
    const body = req.body || {};
    const mobile = normalizeMobile(body.mobile);
    const recoveryPin = typeof body.recoveryPin === 'string' ? body.recoveryPin.trim() : '';

    if (!mobile || !/^\d{4,6}$/.test(recoveryPin)) {
      res.status(400).json({ error: 'Enter registered mobile number and 4-6 digit Recovery PIN' });
      return;
    }

    const rlKey = getRateLimitKey(req, 'cust-recover', mobile);
    const rl = checkRateLimit(rlKey, 5);
    if (!rl.allowed) {
      res.status(429).json({
        error: `Too many failed recovery attempts. Try again in ${Math.ceil(rl.retryAfterSec / 60)} minute(s).`,
      });
      return;
    }

    const customer = customers.find((c) => c.mobile === mobile);
    if (!customer || !verifySecret(recoveryPin, customer.recoveryPinHash)) {
      recordFailedAttempt(rlKey);
      res.status(401).json({ error: 'Mobile number or Recovery PIN did not match' });
      return;
    }

    if (!customer.active) {
      res.status(403).json({ error: 'Account is deactivated. Contact Admin.' });
      return;
    }

    clearRateLimit(rlKey);
    const resetToken = signSessionToken({
      role: 'password-reset',
      sub: customer.id,
      exp: Date.now() + 5 * 60 * 1000,
    });
    res.json({ ok: true, resetToken, fullName: customer.fullName });
  });

  app.post('/api/customer/recover/reset', (req, res) => {
    const body = req.body || {};
    const resetToken = typeof body.resetToken === 'string' ? body.resetToken : '';
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';
    const confirmPassword = typeof body.confirmPassword === 'string' ? body.confirmPassword : '';

    const ipKey = getRateLimitKey(req, 'cust-reset', 'token');
    const rl = checkRateLimit(ipKey, 10);
    if (!rl.allowed) {
      res.status(429).json({ error: 'Too many reset attempts. Please wait and try again.' });
      return;
    }

    const verified = verifySessionToken(resetToken, 'password-reset');
    if (!verified) {
      recordFailedAttempt(ipKey);
      res.status(401).json({ error: 'Recovery verification expired. Please verify mobile & Recovery PIN again.' });
      return;
    }

    if (newPassword.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters' });
      return;
    }
    if (newPassword !== confirmPassword) {
      res.status(400).json({ error: 'Passwords do not match' });
      return;
    }

    const customer = customers.find((c) => c.id === verified.sub);
    if (!customer || !customer.active) {
      res.status(404).json({ error: 'Customer account not found or deactivated' });
      return;
    }

    customer.passwordHash = hashSecret(newPassword);
    customer.mustChangePassword = false;
    saveCustomers();
    clearRateLimit(ipKey);
    res.json({ ok: true });
  });

  // Customer Profile & Security Updates
  app.put('/api/customer/profile', requireCustomer, (req, res) => {
    const customer = (req as Request & { customer: CustomerAccountRecord }).customer;
    const body = req.body || {};
    const fullName = cleanStr(body.fullName, 120);
    if (!fullName) {
      res.status(400).json({ error: 'Full Name is required' });
      return;
    }
    customer.fullName = fullName;
    if (body.district !== undefined) customer.district = cleanStr(body.district, 120);
    if (body.email !== undefined) customer.email = cleanStr(body.email, 160);
    if (body.address !== undefined) customer.address = cleanStr(body.address, 400);
    saveCustomers();
    res.json({ ok: true, customer: toPublicCustomer(customer) });
  });

  app.put('/api/customer/password', requireCustomer, (req, res) => {
    const customer = (req as Request & { customer: CustomerAccountRecord }).customer;
    const body = req.body || {};
    const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';
    const confirmPassword = typeof body.confirmPassword === 'string' ? body.confirmPassword : '';

    if (!verifySecret(currentPassword, customer.passwordHash)) {
      res.status(401).json({ error: 'Current password is incorrect' });
      return;
    }
    if (newPassword.length < 8) {
      res.status(400).json({ error: 'New password must be at least 8 characters' });
      return;
    }
    if (newPassword !== confirmPassword) {
      res.status(400).json({ error: 'Passwords do not match' });
      return;
    }
    customer.passwordHash = hashSecret(newPassword);
    customer.mustChangePassword = false;
    saveCustomers();
    res.json({ ok: true, customer: toPublicCustomer(customer) });
  });

  app.put('/api/customer/recovery-pin', requireCustomer, (req, res) => {
    const customer = (req as Request & { customer: CustomerAccountRecord }).customer;
    const body = req.body || {};
    const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
    const newRecoveryPin = typeof body.newRecoveryPin === 'string' ? body.newRecoveryPin.trim() : '';

    if (!verifySecret(currentPassword, customer.passwordHash)) {
      res.status(401).json({ error: 'Current account password is incorrect' });
      return;
    }
    if (!/^\d{4,6}$/.test(newRecoveryPin)) {
      res.status(400).json({ error: 'Recovery PIN must be 4 to 6 digits' });
      return;
    }
    customer.recoveryPinHash = hashSecret(newRecoveryPin);
    saveCustomers();
    res.json({ ok: true });
  });

  app.put('/api/customer/locker-pin', requireCustomer, (req, res) => {
    const customer = (req as Request & { customer: CustomerAccountRecord }).customer;
    const body = req.body || {};
    const lockerPinHash =
      body.lockerPinHash === null
        ? null
        : typeof body.lockerPinHash === 'string' && /^[a-f0-9]{64}$/i.test(body.lockerPinHash)
          ? body.lockerPinHash
          : undefined;
    if (lockerPinHash === undefined) {
      res.status(400).json({ error: 'Invalid locker PIN hash' });
      return;
    }
    customer.lockerPinHash = lockerPinHash;
    saveCustomers();
    res.json({ ok: true, customer: toPublicCustomer(customer) });
  });

  // Customer Application History & IDs
  app.post('/api/customer/applications', requireCustomer, (req, res) => {
    const customer = (req as Request & { customer: CustomerAccountRecord }).customer;
    const body = req.body || {};
    const titleEn = cleanStr(body.titleEn, 240);
    const titleBn = cleanStr(body.titleBn, 240);
    if (!titleEn && !titleBn) {
      res.status(400).json({ error: 'Application title is required' });
      return;
    }
    if (body.officialUrl && !isValidHttpUrl(body.officialUrl)) {
      res.status(400).json({ error: 'Invalid official URL' });
      return;
    }
    const nowIso = new Date().toISOString();
    const record: CustomerApplicationRecord = {
      id: `app-${crypto.randomUUID().slice(0, 8)}`,
      serviceId: cleanStr(body.serviceId, 80),
      sourceType: ['service', 'screen', 'scheme', 'job', 'notification', 'manual'].includes(
        String(body.sourceType)
      )
        ? (body.sourceType as CustomerApplicationRecord['sourceType'])
        : 'manual',
      titleEn: titleEn || titleBn,
      titleBn: titleBn || titleEn,
      applicationNumber:
        cleanStr(body.applicationNumber, 120) ||
        `DS-${nowIso.slice(0, 10).replace(/-/g, '')}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
      status: ['opened', 'submitted', 'in-progress', 'completed'].includes(String(body.status))
        ? (body.status as CustomerApplicationRecord['status'])
        : 'submitted',
      notes: cleanStr(body.notes, 1000),
      officialUrl: cleanStr(body.officialUrl, 1000),
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    customer.applications.unshift(record);
    if (customer.applications.length > 200) {
      customer.applications = customer.applications.slice(0, 200);
    }
    saveCustomers();
    res.status(201).json({ ok: true, application: record, customer: toPublicCustomer(customer) });
  });

  app.put('/api/customer/applications/:id', requireCustomer, (req, res) => {
    const customer = (req as Request & { customer: CustomerAccountRecord }).customer;
    const idx = customer.applications.findIndex((a) => a.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Application record not found' });
      return;
    }
    const body = req.body || {};
    const cur = customer.applications[idx];
    customer.applications[idx] = {
      ...cur,
      titleEn: body.titleEn !== undefined ? cleanStr(body.titleEn, 240) || cur.titleEn : cur.titleEn,
      titleBn: body.titleBn !== undefined ? cleanStr(body.titleBn, 240) || cur.titleBn : cur.titleBn,
      applicationNumber:
        body.applicationNumber !== undefined
          ? cleanStr(body.applicationNumber, 120)
          : cur.applicationNumber,
      status: ['opened', 'submitted', 'in-progress', 'completed'].includes(String(body.status))
        ? (body.status as CustomerApplicationRecord['status'])
        : cur.status,
      notes: body.notes !== undefined ? cleanStr(body.notes, 1000) : cur.notes,
      updatedAt: new Date().toISOString(),
    };
    saveCustomers();
    res.json({ ok: true, application: customer.applications[idx], customer: toPublicCustomer(customer) });
  });

  app.delete('/api/customer/applications/:id', requireCustomer, (req, res) => {
    const customer = (req as Request & { customer: CustomerAccountRecord }).customer;
    customer.applications = customer.applications.filter((a) => a.id !== req.params.id);
    saveCustomers();
    res.json({ ok: true, customer: toPublicCustomer(customer) });
  });

  // Customer Saved Forms & Info
  app.post('/api/customer/saved-forms', requireCustomer, (req, res) => {
    const customer = (req as Request & { customer: CustomerAccountRecord }).customer;
    const body = req.body || {};
    const formName = cleanStr(body.formName, 160);
    if (!formName) {
      res.status(400).json({ error: 'Form name is required' });
      return;
    }
    const rawFields = body.fields && typeof body.fields === 'object' ? body.fields : {};
    const fields: Record<string, string> = {};
    for (const [k, v] of Object.entries(rawFields).slice(0, 30)) {
      const ck = cleanStr(k, 80);
      const cv = cleanStr(v, 500);
      if (ck && cv) fields[ck] = cv;
    }
    const item: CustomerSavedForm = {
      id: `frm-${crypto.randomUUID().slice(0, 8)}`,
      formName,
      serviceName: cleanStr(body.serviceName, 160),
      fields,
      updatedAt: new Date().toISOString(),
    };
    customer.savedForms.unshift(item);
    saveCustomers();
    res.status(201).json({ ok: true, form: item, customer: toPublicCustomer(customer) });
  });

  app.put('/api/customer/saved-forms/:id', requireCustomer, (req, res) => {
    const customer = (req as Request & { customer: CustomerAccountRecord }).customer;
    const idx = customer.savedForms.findIndex((f) => f.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Saved form not found' });
      return;
    }
    const body = req.body || {};
    const cur = customer.savedForms[idx];
    let fields = cur.fields;
    if (body.fields && typeof body.fields === 'object') {
      fields = {};
      for (const [k, v] of Object.entries(body.fields).slice(0, 30)) {
        const ck = cleanStr(k, 80);
        const cv = cleanStr(v, 500);
        if (ck && cv) fields[ck] = cv;
      }
    }
    customer.savedForms[idx] = {
      ...cur,
      formName: body.formName !== undefined ? cleanStr(body.formName, 160) || cur.formName : cur.formName,
      serviceName: body.serviceName !== undefined ? cleanStr(body.serviceName, 160) : cur.serviceName,
      fields,
      updatedAt: new Date().toISOString(),
    };
    saveCustomers();
    res.json({ ok: true, form: customer.savedForms[idx], customer: toPublicCustomer(customer) });
  });

  app.delete('/api/customer/saved-forms/:id', requireCustomer, (req, res) => {
    const customer = (req as Request & { customer: CustomerAccountRecord }).customer;
    customer.savedForms = customer.savedForms.filter((f) => f.id !== req.params.id);
    saveCustomers();
    res.json({ ok: true, customer: toPublicCustomer(customer) });
  });

  // Customer Backend Document Storage (strictly isolated per customer account)
  const ALLOWED_LOCKER_CATEGORIES = new Set<LockerCategoryId>([
    'aadhaar',
    'pan',
    'voter',
    'bank',
    'certificates',
    'education',
    'land',
    'other',
  ]);
  const ALLOWED_DOC_MIMES: Record<string, string> = {
    'application/pdf': 'pdf',
    'image/jpeg': 'jpg',
    'image/jpg': 'jpg',
    'image/png': 'png',
  };

  app.post(
    '/api/customer/documents',
    express.json({ limit: '22mb' }),
    requireCustomer,
    (req, res) => {
      const customer = (req as Request & { customer: CustomerAccountRecord }).customer;
      const body = req.body || {};
      const name = cleanStr(body.name, 160);
      const category = ALLOWED_LOCKER_CATEGORIES.has(body.category)
        ? (body.category as LockerCategoryId)
        : 'other';
      const mimeType = typeof body.mimeType === 'string' ? body.mimeType.toLowerCase().trim() : '';
      const ext = ALLOWED_DOC_MIMES[mimeType];
      const dataUrl = typeof body.dataUrl === 'string' ? body.dataUrl : '';

      if (!name) {
        res.status(400).json({ error: 'Document title is required' });
        return;
      }
      if (!ext) {
        res.status(400).json({ error: 'Only PDF, JPG, JPEG, and PNG files are supported' });
        return;
      }
      const match = dataUrl.match(/^data:[a-z0-9.+-]+\/[a-z0-9.+-]+;base64,([A-Za-z0-9+/=]+)$/i);
      if (!match) {
        res.status(400).json({ error: 'Invalid file encoding' });
        return;
      }
      const buffer = Buffer.from(match[1], 'base64');
      if (buffer.length === 0 || buffer.length > 15 * 1024 * 1024) {
        res.status(400).json({ error: 'File size must be between 1 byte and 15 MB' });
        return;
      }

      const docId = `doc-${crypto.randomUUID().slice(0, 12)}`;
      const fileName = `${docId}.${ext}`;
      const customerDir = path.resolve(UPLOADS_DIR, customer.id);
      if (!customerDir.startsWith(UPLOADS_DIR + path.sep)) {
        res.status(400).json({ error: 'Invalid upload directory' });
        return;
      }
      if (!fs.existsSync(customerDir)) {
        fs.mkdirSync(customerDir, { recursive: true });
      }
      const filePath = path.resolve(customerDir, fileName);
      if (!filePath.startsWith(customerDir + path.sep)) {
        res.status(400).json({ error: 'Invalid file path' });
        return;
      }
      fs.writeFileSync(filePath, buffer);

      const nowIso = new Date().toISOString();
      const storedDoc: StoredCustomerDocument = {
        id: docId,
        name,
        category,
        mimeType,
        size: buffer.length,
        fileName,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      customer.documents.unshift(storedDoc);
      saveCustomers();
      res.status(201).json({
        ok: true,
        document: toPublicDocument(storedDoc),
        customer: toPublicCustomer(customer),
      });
    }
  );

  app.get('/api/customer/documents/:id/file', requireCustomer, (req, res) => {
    const customer = (req as Request & { customer: CustomerAccountRecord }).customer;
    const doc = customer.documents.find((d) => d.id === req.params.id);
    if (!doc) {
      res.status(404).json({ error: 'Document not found' });
      return;
    }
    const customerDir = path.resolve(UPLOADS_DIR, customer.id);
    const filePath = path.resolve(customerDir, doc.fileName);
    if (
      !customerDir.startsWith(UPLOADS_DIR + path.sep) ||
      !filePath.startsWith(customerDir + path.sep) ||
      !fs.existsSync(filePath)
    ) {
      res.status(404).json({ error: 'Stored file not found' });
      return;
    }
    const ext = ALLOWED_DOC_MIMES[doc.mimeType] || 'bin';
    const safeDownloadName = doc.name.replace(/[^\w\s.-]/g, '_').slice(0, 120) || doc.id;
    const downloadName = safeDownloadName.toLowerCase().endsWith(`.${ext}`)
      ? safeDownloadName
      : `${safeDownloadName}.${ext}`;
    const disposition = req.query.download === '1' ? 'attachment' : 'inline';

    res.setHeader('Content-Type', doc.mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('Content-Disposition', `${disposition}; filename="${downloadName}"`);
    res.sendFile(filePath);
  });

  app.put('/api/customer/documents/:id', requireCustomer, (req, res) => {
    const customer = (req as Request & { customer: CustomerAccountRecord }).customer;
    const idx = customer.documents.findIndex((d) => d.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Document not found' });
      return;
    }
    const body = req.body || {};
    const cur = customer.documents[idx];
    const nextName = body.name !== undefined ? cleanStr(body.name, 160) : cur.name;
    if (!nextName) {
      res.status(400).json({ error: 'Document name cannot be empty' });
      return;
    }
    const nextCategory =
      body.category !== undefined && ALLOWED_LOCKER_CATEGORIES.has(body.category)
        ? (body.category as LockerCategoryId)
        : cur.category;
    customer.documents[idx] = {
      ...cur,
      name: nextName,
      category: nextCategory,
      updatedAt: new Date().toISOString(),
    };
    saveCustomers();
    res.json({
      ok: true,
      document: toPublicDocument(customer.documents[idx]),
      customer: toPublicCustomer(customer),
    });
  });

  app.delete('/api/customer/documents/:id', requireCustomer, (req, res) => {
    const customer = (req as Request & { customer: CustomerAccountRecord }).customer;
    const doc = customer.documents.find((d) => d.id === req.params.id);
    if (!doc) {
      res.status(404).json({ error: 'Document not found' });
      return;
    }
    const customerDir = path.resolve(UPLOADS_DIR, customer.id);
    const filePath = path.resolve(customerDir, doc.fileName);
    if (
      customerDir.startsWith(UPLOADS_DIR + path.sep) &&
      filePath.startsWith(customerDir + path.sep) &&
      fs.existsSync(filePath)
    ) {
      try {
        fs.unlinkSync(filePath);
      } catch {
        // ignore missing file cleanup error
      }
    }
    customer.documents = customer.documents.filter((d) => d.id !== req.params.id);
    saveCustomers();
    res.json({ ok: true, customer: toPublicCustomer(customer) });
  });

  app.delete('/api/customer/documents', requireCustomer, (req, res) => {
    const customer = (req as Request & { customer: CustomerAccountRecord }).customer;
    const customerDir = path.resolve(UPLOADS_DIR, customer.id);
    if (customerDir.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(customerDir)) {
      for (const doc of customer.documents) {
        const filePath = path.resolve(customerDir, doc.fileName);
        if (filePath.startsWith(customerDir + path.sep) && fs.existsSync(filePath)) {
          try {
            fs.unlinkSync(filePath);
          } catch {
            // ignore
          }
        }
      }
    }
    customer.documents = [];
    saveCustomers();
    res.json({ ok: true, customer: toPublicCustomer(customer) });
  });

  // Admin Panel — Customer ID Management (Admin-only, never returns password/PIN hashes)
  app.get('/api/admin/customers', requireAdmin, (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const list = customers
      .filter((c) => {
        if (!q) return true;
        return (
          c.id.toLowerCase().includes(q) ||
          c.fullName.toLowerCase().includes(q) ||
          c.mobile.toLowerCase().includes(q) ||
          c.district.toLowerCase().includes(q)
        );
      })
      .map(toAdminCustomerSummary);
    res.json({ customers: list });
  });

  app.get('/api/admin/customers/:id', requireAdmin, (req, res) => {
    const customer = customers.find((c) => c.id === req.params.id);
    if (!customer) {
      res.status(404).json({ error: 'Customer not found' });
      return;
    }
    res.json({ customer: toAdminCustomerDetail(customer) });
  });

  app.put('/api/admin/customers/:id/status', requireAdmin, (req, res) => {
    const customer = customers.find((c) => c.id === req.params.id);
    if (!customer) {
      res.status(404).json({ error: 'Customer not found' });
      return;
    }
    customer.active = Boolean(req.body?.active);
    saveCustomers();
    res.json({ ok: true, customer: toAdminCustomerDetail(customer) });
  });

  app.post('/api/admin/customers/:id/reset-password', requireAdmin, (req, res) => {
    const customer = customers.find((c) => c.id === req.params.id);
    if (!customer) {
      res.status(404).json({ error: 'Customer not found' });
      return;
    }
    const tempPassword = typeof req.body?.temporaryPassword === 'string' ? req.body.temporaryPassword : '';
    if (tempPassword.length < 8) {
      res.status(400).json({ error: 'Temporary password must be at least 8 characters' });
      return;
    }
    customer.passwordHash = hashSecret(tempPassword);
    customer.mustChangePassword = true;
    saveCustomers();
    res.json({ ok: true, customer: toAdminCustomerDetail(customer) });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Digital Sathi server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Digital Sathi server:', err);
  process.exit(1);
});
