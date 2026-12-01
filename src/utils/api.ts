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
} from '../types.ts';

let memoryAdminToken: string | null = null;
let memoryCustomerToken: string | null = null;

export function setMemoryAdminToken(token: string | null) {
  memoryAdminToken = token;
}

export function setMemoryCustomerToken(token: string | null) {
  memoryCustomerToken = token;
}

async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  headers.set('X-Requested-With', 'DigitalSathi');

  if (!headers.has('Authorization')) {
    if (url.startsWith('/api/admin') && memoryAdminToken) {
      headers.set('Authorization', `Bearer ${memoryAdminToken}`);
    } else if (url.startsWith('/api/customer') && memoryCustomerToken) {
      headers.set('Authorization', `Bearer ${memoryCustomerToken}`);
    }
  }

  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const resp = await fetch(url, {
    ...options,
    credentials: 'include',
    headers,
  });

  const text = await resp.text();
  let json: Record<string, unknown> = {};
  if (text) {
    try {
      json = JSON.parse(text) as Record<string, unknown>;
    } catch {
      throw new Error('Unexpected server response');
    }
  }

  if (!resp.ok) {
    throw new Error(
      typeof json.error === 'string' ? json.error : `Request failed (${resp.status})`
    );
  }

  return json as T;
}

export async function fetchCustomerDocumentBlob(docId: string): Promise<Blob> {
  const headers = new Headers();
  headers.set('X-Requested-With', 'DigitalSathi');
  if (memoryCustomerToken) {
    headers.set('Authorization', `Bearer ${memoryCustomerToken}`);
  }
  const resp = await fetch(`/api/customer/documents/${encodeURIComponent(docId)}/file`, {
    credentials: 'include',
    headers,
  });
  if (!resp.ok) {
    throw new Error(`Unable to load document (${resp.status})`);
  }
  return resp.blob();
}

export function trackCustomerLinkLaunch(payload: {
  serviceId?: string;
  sourceType: CustomerApplicationRecord['sourceType'];
  titleEn: string;
  titleBn: string;
  officialUrl: string;
}) {
  if (!memoryCustomerToken) return;
  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-Requested-With': 'DigitalSathi',
      Authorization: `Bearer ${memoryCustomerToken}`,
    };
    void fetch('/api/customer/applications', {
      method: 'POST',
      credentials: 'include',
      keepalive: true,
      headers,
      body: JSON.stringify({
        ...payload,
        status: 'opened',
        notes: 'Opened official portal link',
      }),
    }).catch(() => {
      // Non-blocking audit log before browser redirect
    });
  } catch {
    // Ignore errors so redirect is never delayed
  }
}

export async function fetchPublicData(): Promise<Omit<AppDatabase, 'reports'>> {
  return apiFetch<Omit<AppDatabase, 'reports'>>('/api/public/data');
}

export async function submitProblemReport(payload: {
  userName: string;
  category: string;
  description: string;
  contact: string;
}): Promise<{ ok: boolean; id: string }> {
  return apiFetch('/api/reports', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

// Customer Auth, Recovery, Profile, Apps, Forms & Documents
export async function customerRegister(payload: {
  fullName: string;
  mobile: string;
  password: string;
  confirmPassword: string;
  recoveryPin: string;
}): Promise<{ ok: boolean; token: string; customer: CustomerAccountPublic }> {
  const res = await apiFetch<{ ok: boolean; token: string; customer: CustomerAccountPublic }>(
    '/api/customer/register',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  if (res.token) setMemoryCustomerToken(res.token);
  return res;
}

export async function customerLogin(
  mobile: string,
  password: string
): Promise<{ ok: boolean; token: string; customer: CustomerAccountPublic }> {
  const res = await apiFetch<{ ok: boolean; token: string; customer: CustomerAccountPublic }>(
    '/api/customer/login',
    {
      method: 'POST',
      body: JSON.stringify({ mobile, password }),
    }
  );
  if (res.token) setMemoryCustomerToken(res.token);
  return res;
}

export async function checkCustomerSession(): Promise<{
  authenticated: boolean;
  customer?: CustomerAccountPublic;
}> {
  return apiFetch('/api/customer/session');
}

export async function customerLogout(): Promise<void> {
  await apiFetch('/api/customer/logout', { method: 'POST' });
  setMemoryCustomerToken(null);
}

export async function verifyRecoveryPin(
  mobile: string,
  recoveryPin: string
): Promise<{ ok: boolean; resetToken: string; fullName: string }> {
  return apiFetch('/api/customer/recover/verify', {
    method: 'POST',
    body: JSON.stringify({ mobile, recoveryPin }),
  });
}

export async function resetPasswordWithRecoveryToken(payload: {
  resetToken: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<{ ok: boolean }> {
  return apiFetch('/api/customer/recover/reset', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateCustomerProfile(payload: {
  fullName: string;
  district?: string;
  email?: string;
  address?: string;
}): Promise<{ ok: boolean; customer: CustomerAccountPublic }> {
  return apiFetch('/api/customer/profile', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function updateCustomerPassword(payload: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<{ ok: boolean; customer: CustomerAccountPublic }> {
  return apiFetch('/api/customer/password', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function updateCustomerRecoveryPin(payload: {
  currentPassword: string;
  newRecoveryPin: string;
}): Promise<{ ok: boolean }> {
  return apiFetch('/api/customer/recovery-pin', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function updateCustomerLockerPin(
  lockerPinHash: string | null
): Promise<{ ok: boolean; customer: CustomerAccountPublic }> {
  return apiFetch('/api/customer/locker-pin', {
    method: 'PUT',
    body: JSON.stringify({ lockerPinHash }),
  });
}

export async function createCustomerApplication(payload: {
  serviceId?: string;
  sourceType?: CustomerApplicationRecord['sourceType'];
  titleEn: string;
  titleBn?: string;
  applicationNumber?: string;
  status?: CustomerApplicationRecord['status'];
  notes?: string;
  officialUrl?: string;
}): Promise<{
  ok: boolean;
  application: CustomerApplicationRecord;
  customer: CustomerAccountPublic;
}> {
  return apiFetch('/api/customer/applications', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateCustomerApplication(
  id: string,
  payload: Partial<CustomerApplicationRecord>
): Promise<{
  ok: boolean;
  application: CustomerApplicationRecord;
  customer: CustomerAccountPublic;
}> {
  return apiFetch(`/api/customer/applications/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function deleteCustomerApplication(
  id: string
): Promise<{ ok: boolean; customer: CustomerAccountPublic }> {
  return apiFetch(`/api/customer/applications/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function createCustomerSavedForm(payload: {
  formName: string;
  serviceName?: string;
  fields: Record<string, string>;
}): Promise<{ ok: boolean; form: CustomerSavedForm; customer: CustomerAccountPublic }> {
  return apiFetch('/api/customer/saved-forms', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateCustomerSavedForm(
  id: string,
  payload: Partial<CustomerSavedForm>
): Promise<{ ok: boolean; form: CustomerSavedForm; customer: CustomerAccountPublic }> {
  return apiFetch(`/api/customer/saved-forms/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function deleteCustomerSavedForm(
  id: string
): Promise<{ ok: boolean; customer: CustomerAccountPublic }> {
  return apiFetch(`/api/customer/saved-forms/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function uploadCustomerDocument(payload: {
  name: string;
  category: LockerCategoryId;
  mimeType: string;
  dataUrl: string;
}): Promise<{ ok: boolean; document: LockerDocument; customer: CustomerAccountPublic }> {
  return apiFetch('/api/customer/documents', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function renameCustomerDocument(
  id: string,
  name: string
): Promise<{ ok: boolean; document: LockerDocument; customer: CustomerAccountPublic }> {
  return apiFetch(`/api/customer/documents/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify({ name }),
  });
}

export async function deleteCustomerDocument(
  id: string
): Promise<{ ok: boolean; customer: CustomerAccountPublic }> {
  return apiFetch(`/api/customer/documents/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function deleteAllCustomerDocuments(): Promise<{
  ok: boolean;
  customer: CustomerAccountPublic;
}> {
  return apiFetch('/api/customer/documents', {
    method: 'DELETE',
  });
}

// Admin Auth & Content Management
export async function adminLogin(
  userId: string,
  password: string
): Promise<{ ok: boolean; adminId: string; token: string }> {
  const res = await apiFetch<{ ok: boolean; adminId: string; token: string }>(
    '/api/admin/login',
    {
      method: 'POST',
      body: JSON.stringify({ userId, password }),
    }
  );
  if (res.token) {
    setMemoryAdminToken(res.token);
  }
  return res;
}

export async function checkAdminSession(): Promise<{
  authenticated: boolean;
  adminId?: string;
}> {
  return apiFetch('/api/admin/session');
}

export async function adminLogout(): Promise<void> {
  await apiFetch('/api/admin/logout', { method: 'POST' });
  setMemoryAdminToken(null);
}

export async function fetchAdminData(): Promise<AppDatabase> {
  return apiFetch<AppDatabase>('/api/admin/data');
}

// Admin Customer ID Management
export async function fetchAdminCustomers(
  query = ''
): Promise<{ customers: AdminCustomerSummary[] }> {
  const suffix = query.trim() ? `?q=${encodeURIComponent(query.trim())}` : '';
  return apiFetch(`/api/admin/customers${suffix}`);
}

export async function fetchAdminCustomerDetail(
  id: string
): Promise<{ customer: AdminCustomerDetail }> {
  return apiFetch(`/api/admin/customers/${encodeURIComponent(id)}`);
}

export async function updateAdminCustomerStatus(
  id: string,
  active: boolean
): Promise<{ ok: boolean; customer: AdminCustomerDetail }> {
  return apiFetch(`/api/admin/customers/${encodeURIComponent(id)}/status`, {
    method: 'PUT',
    body: JSON.stringify({ active }),
  });
}

export async function resetAdminCustomerPassword(
  id: string,
  temporaryPassword: string
): Promise<{ ok: boolean; customer: AdminCustomerDetail }> {
  return apiFetch(`/api/admin/customers/${encodeURIComponent(id)}/reset-password`, {
    method: 'POST',
    body: JSON.stringify({ temporaryPassword }),
  });
}

// Notifications
export async function createNotification(
  data: Partial<AppNotification>
): Promise<AppNotification> {
  return apiFetch('/api/admin/notifications', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateNotification(
  id: string,
  data: Partial<AppNotification>
): Promise<AppNotification> {
  return apiFetch(`/api/admin/notifications/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteNotification(id: string): Promise<void> {
  await apiFetch(`/api/admin/notifications/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

// Main Services
export async function createMainService(
  data: Partial<MainService>
): Promise<MainService> {
  return apiFetch('/api/admin/main-services', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateMainService(
  id: string,
  data: Partial<MainService>
): Promise<MainService> {
  return apiFetch(`/api/admin/main-services/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteMainService(id: string): Promise<void> {
  await apiFetch(`/api/admin/main-services/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

// Sub-Services
export async function createService(data: Partial<GovService>): Promise<GovService> {
  return apiFetch('/api/admin/services', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateService(
  id: string,
  data: Partial<GovService>
): Promise<GovService> {
  return apiFetch(`/api/admin/services/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteService(id: string): Promise<void> {
  await apiFetch(`/api/admin/services/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

// Custom Screens
export async function createCustomScreen(
  data: Partial<CustomScreen>
): Promise<CustomScreen> {
  return apiFetch('/api/admin/screens', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateCustomScreen(
  id: string,
  data: Partial<CustomScreen>
): Promise<CustomScreen> {
  return apiFetch(`/api/admin/screens/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteCustomScreen(id: string): Promise<void> {
  await apiFetch(`/api/admin/screens/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

// Direct Links
export async function createDirectLink(data: Partial<DirectLink>): Promise<DirectLink> {
  return apiFetch('/api/admin/links', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateDirectLink(
  id: string,
  data: Partial<DirectLink>
): Promise<DirectLink> {
  return apiFetch(`/api/admin/links/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteDirectLink(id: string): Promise<void> {
  await apiFetch(`/api/admin/links/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

// Schemes
export async function createScheme(data: Partial<GovScheme>): Promise<GovScheme> {
  return apiFetch('/api/admin/schemes', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateScheme(
  id: string,
  data: Partial<GovScheme>
): Promise<GovScheme> {
  return apiFetch(`/api/admin/schemes/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteScheme(id: string): Promise<void> {
  await apiFetch(`/api/admin/schemes/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

// Jobs
export async function createJob(data: Partial<JobAlert>): Promise<JobAlert> {
  return apiFetch('/api/admin/jobs', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateJob(id: string, data: Partial<JobAlert>): Promise<JobAlert> {
  return apiFetch(`/api/admin/jobs/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteJob(id: string): Promise<void> {
  await apiFetch(`/api/admin/jobs/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

// Settings & GAS Sync
export async function updateAppSettings(
  data: Partial<AppSettings>
): Promise<AppSettings> {
  return apiFetch('/api/admin/settings', {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteReport(id: string): Promise<void> {
  await apiFetch(`/api/admin/reports/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function syncWithGoogleSheets(
  mode: 'push' | 'pull',
  gasWebAppUrl?: string
): Promise<{ ok: boolean; syncedAt: string; mode: string; db?: AppDatabase }> {
  return apiFetch('/api/admin/gas-sync', {
    method: 'POST',
    body: JSON.stringify({ mode, gasWebAppUrl }),
  });
}
