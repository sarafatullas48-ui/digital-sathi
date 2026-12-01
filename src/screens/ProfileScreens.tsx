import {
  AlertCircle,
  Bell,
  Check,
  ChevronRight,
  ClipboardList,
  Edit3,
  FileSpreadsheet,
  Globe,
  HelpCircle,
  Info,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  MessageSquareWarning,
  Phone,
  Plus,
  Settings as SettingsIcon,
  Shield,
  Trash2,
  User,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { AppLogo, ScreenHeader } from '../components/SharedUI.tsx';
import type {
  AppSettings,
  CustomerAccountPublic,
  CustomerApplicationRecord,
  CustomerSavedForm,
  Language,
  ScreenName,
} from '../types.ts';
import { submitProblemReport } from '../utils/api.ts';
import { hashPin } from '../utils/lockerDb.ts';

export function MyProfileScreen({
  customer,
  language,
  unreadCount,
  onBellClick,
  onNavigate,
  onLogout,
}: {
  customer: CustomerAccountPublic;
  language: Language;
  unreadCount: number;
  onBellClick: () => void;
  onNavigate: (screen: ScreenName) => void;
  onLogout: () => void;
}) {
  const menuItems: {
    id: ScreenName;
    en: string;
    bn: string;
    Icon: typeof User;
    accent: string;
  }[] = [
    {
      id: 'profile-info',
      en: 'Profile Information',
      bn: 'প্রোফাইল তথ্য',
      Icon: User,
      accent: 'bg-blue-50 text-blue-700',
    },
    {
      id: 'application-history',
      en: `Application History & IDs (${customer.applications.length})`,
      bn: 'আবেদনের ইতিহাস ও নম্বর',
      Icon: ClipboardList,
      accent: 'bg-emerald-50 text-emerald-700',
    },
    {
      id: 'saved-forms',
      en: `Saved Forms & Info (${customer.savedForms.length})`,
      bn: 'সংরক্ষিত ফর্ম ও তথ্য',
      Icon: FileSpreadsheet,
      accent: 'bg-orange-50 text-orange-600',
    },
    {
      id: 'settings',
      en: 'Settings',
      bn: 'সেটিংস',
      Icon: SettingsIcon,
      accent: 'bg-slate-100 text-slate-700',
    },
    {
      id: 'language',
      en: 'Language',
      bn: 'ভাষা',
      Icon: Globe,
      accent: 'bg-emerald-50 text-emerald-700',
    },
    {
      id: 'notification-settings',
      en: 'Notification Settings',
      bn: 'নোটিফিকেশন সেটিংস',
      Icon: Bell,
      accent: 'bg-orange-50 text-orange-600',
    },
    {
      id: 'privacy',
      en: 'Privacy & Security',
      bn: 'গোপনীয়তা ও নিরাপত্তা',
      Icon: Shield,
      accent: 'bg-blue-50 text-blue-700',
    },
    {
      id: 'help',
      en: 'Help & Support',
      bn: 'সাহায্য ও যোগাযোগ',
      Icon: HelpCircle,
      accent: 'bg-emerald-50 text-emerald-700',
    },
    {
      id: 'about',
      en: 'About App',
      bn: 'অ্যাপ সম্পর্কে',
      Icon: Info,
      accent: 'bg-blue-50 text-blue-700',
    },
    {
      id: 'report',
      en: 'Report a Problem',
      bn: 'সমস্যা জানান',
      Icon: MessageSquareWarning,
      accent: 'bg-orange-50 text-orange-600',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      <ScreenHeader
        titleEn="My Profile"
        titleBn="আমার অ্যাকাউন্ট"
        showBell
        unreadCount={unreadCount}
        onBellClick={onBellClick}
      />

      <main className="max-w-3xl mx-auto px-4 py-5 space-y-4">
        {/* User Identity Card */}
        <div className="bg-white rounded-3xl border border-slate-200 p-5 flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-blue-700 text-white flex items-center justify-center text-xl font-bold shrink-0">
            {customer.fullName.slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-bold text-slate-900 truncate">
              {customer.fullName}
            </h2>
            <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
              Mobile: {customer.mobile} · ID: {customer.id}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {customer.district
                ? `${customer.district} · Citizen Account`
                : 'Digital Sathi Citizen Account · নাগরিক অ্যাকাউন্ট'}
            </p>
            <p className="text-[11px] text-blue-700 font-medium mt-1">
              {language === 'bn' ? 'ভাষা: বাংলা (Bengali)' : 'Language: English'}
            </p>
          </div>
        </div>

        {customer.mustChangePassword && (
          <div className="bg-orange-50 border border-orange-200 rounded-2xl p-4 flex items-center justify-between gap-3">
            <p className="text-xs font-semibold text-orange-900">
              Your password was reset with a temporary password. Please set a new password in Privacy &amp; Security.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('privacy')}
              className="min-h-[36px] px-3 rounded-xl bg-orange-600 text-white text-xs font-semibold shrink-0"
            >
              Update
            </button>
          </div>
        )}

        {/* 9 Menu Options */}
        <div className="bg-white rounded-3xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
          {menuItems.map(({ id, en, bn, Icon, accent }) => (
            <button
              key={id}
              type="button"
              onClick={() => onNavigate(id)}
              className="w-full min-h-[60px] px-4 py-3 flex items-center justify-between gap-3 hover:bg-slate-50 active:bg-slate-100 transition-colors text-left cursor-pointer"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${accent}`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900">{en}</p>
                  <p className="text-xs text-slate-500">{bn}</p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>
          ))}

          <button
            type="button"
            onClick={onLogout}
            className="w-full min-h-[60px] px-4 py-3 flex items-center justify-between gap-3 hover:bg-red-50/70 transition-colors text-left cursor-pointer"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center shrink-0">
                <LogOut className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-red-700">Logout</p>
                <p className="text-xs text-red-500">লগআউট</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-red-400 shrink-0" />
          </button>
        </div>
      </main>
    </div>
  );
}

export function ProfileInfoScreen({
  customer,
  onBack,
  onSaveProfile,
}: {
  customer: CustomerAccountPublic;
  onBack: () => void;
  onSaveProfile: (payload: {
    fullName: string;
    district: string;
    email: string;
    address: string;
  }) => Promise<void>;
}) {
  const [name, setName] = useState(customer.fullName);
  const [district, setDistrict] = useState(customer.district);
  const [email, setEmail] = useState(customer.email);
  const [address, setAddress] = useState(customer.address);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    setError('');
    setSavedMsg('');
    try {
      await onSaveProfile({
        fullName: name.trim(),
        district: district.trim(),
        email: email.trim(),
        address: address.trim(),
      });
      setSavedMsg('Profile saved to your account / প্রোফাইল অ্যাকাউন্টে সংরক্ষিত হয়েছে');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      <ScreenHeader
        titleEn="Profile Information"
        titleBn="প্রোফাইল তথ্য"
        onBack={onBack}
      />
      <main className="max-w-2xl mx-auto px-4 py-5">
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl bg-slate-50 border border-slate-200 p-3.5 text-xs">
            <div>
              <p className="text-slate-500">Customer ID</p>
              <p className="font-bold text-slate-900 tabular-nums mt-0.5">{customer.id}</p>
            </div>
            <div>
              <p className="text-slate-500">Registered Mobile</p>
              <p className="font-bold text-slate-900 tabular-nums mt-0.5">{customer.mobile}</p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Full Name / আপনার নাম
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              District / Block / জেলা বা ব্লক
            </label>
            <input
              type="text"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              placeholder="e.g. Murshidabad"
              className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Email (Optional) / ইমেইল
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Optional"
              className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Address (Optional) / ঠিকানা
            </label>
            <textarea
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Village / Town / PIN Code"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          {error && <p className="text-xs font-semibold text-red-600">{error}</p>}
          {savedMsg && (
            <p className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5">
              {savedMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full min-h-[46px] rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white font-semibold text-sm cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save Profile / সংরক্ষণ করুন'}
          </button>
        </form>
      </main>
    </div>
  );
}

export function ApplicationHistoryScreen({
  applications,
  onBack,
  onCreate,
  onUpdate,
  onDelete,
}: {
  applications: CustomerApplicationRecord[];
  onBack: () => void;
  onCreate: (payload: {
    titleEn: string;
    applicationNumber: string;
    status: CustomerApplicationRecord['status'];
    notes: string;
  }) => Promise<void>;
  onUpdate: (
    id: string,
    payload: Partial<CustomerApplicationRecord>
  ) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<CustomerApplicationRecord | null>(null);
  const [titleEn, setTitleEn] = useState('');
  const [applicationNumber, setApplicationNumber] = useState('');
  const [status, setStatus] = useState<CustomerApplicationRecord['status']>('submitted');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const openNew = () => {
    setEditing(null);
    setTitleEn('');
    setApplicationNumber('');
    setStatus('submitted');
    setNotes('');
    setShowForm(true);
  };

  const openEdit = (item: CustomerApplicationRecord) => {
    setEditing(item);
    setTitleEn(item.titleEn);
    setApplicationNumber(item.applicationNumber);
    setStatus(item.status);
    setNotes(item.notes);
    setShowForm(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!titleEn.trim()) return;
    setSaving(true);
    try {
      if (editing) {
        await onUpdate(editing.id, {
          titleEn: titleEn.trim(),
          applicationNumber: applicationNumber.trim(),
          status,
          notes: notes.trim(),
        });
      } else {
        await onCreate({
          titleEn: titleEn.trim(),
          applicationNumber: applicationNumber.trim(),
          status,
          notes: notes.trim(),
        });
      }
      setShowForm(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      <ScreenHeader
        titleEn="Application History & IDs"
        titleBn="আবেদনের ইতিহাস ও নম্বর"
        onBack={onBack}
        rightAction={
          <button
            type="button"
            onClick={openNew}
            className="min-h-[38px] px-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-semibold flex items-center gap-1"
          >
            <Plus className="w-4 h-4" />
            <span>Add ID</span>
          </button>
        }
      />
      <main className="max-w-3xl mx-auto px-4 py-5 space-y-4">
        {showForm && (
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-3xl border border-blue-200 p-5 space-y-3"
          >
            <h2 className="text-sm font-bold text-slate-900">
              {editing ? 'Edit Application Record' : 'Save Application Number / ID'}
            </h2>
            <input
              type="text"
              value={titleEn}
              onChange={(e) => setTitleEn(e.target.value)}
              placeholder="Service / Scheme Name (e.g. Aadhaar Update)"
              required
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={applicationNumber}
                onChange={(e) => setApplicationNumber(e.target.value)}
                placeholder="Application / Acknowledgement No."
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm tabular-nums"
              />
              <select
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as CustomerApplicationRecord['status'])
                }
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="submitted">Submitted</option>
                <option value="in-progress">In Progress</option>
                <option value="completed">Completed</option>
                <option value="opened">Opened Portal</option>
              </select>
            </div>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Notes / Date / Office remark"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="min-h-[40px] px-4 rounded-xl border border-slate-200 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="min-h-[40px] px-4 rounded-xl bg-blue-700 text-white text-xs font-semibold"
              >
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </form>
        )}

        {applications.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center space-y-2">
            <ClipboardList className="w-8 h-8 text-blue-700 mx-auto" />
            <p className="text-sm font-bold text-slate-900">
              No application records yet
            </p>
            <p className="text-xs text-slate-500">
              Your official service clicks and saved application numbers/IDs are stored securely in your account.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {applications.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900">{item.titleEn}</p>
                    <p className="text-xs text-blue-700 font-semibold tabular-nums mt-0.5">
                      Ref / App No: {item.applicationNumber}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                      Status: {item.status} · {item.updatedAt.slice(0, 10)}
                    </p>
                    {item.notes && (
                      <p className="text-xs text-slate-600 mt-1">{item.notes}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      aria-label="Edit application"
                      className="min-h-[36px] min-w-[36px] rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDelete(item.id)}
                      aria-label="Delete application"
                      className="min-h-[36px] min-w-[36px] rounded-xl bg-red-50 text-red-600 flex items-center justify-center"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export function SavedFormsScreen({
  forms,
  onBack,
  onCreate,
  onUpdate,
  onDelete,
}: {
  forms: CustomerSavedForm[];
  onBack: () => void;
  onCreate: (payload: {
    formName: string;
    serviceName: string;
    fields: Record<string, string>;
  }) => Promise<void>;
  onUpdate: (id: string, payload: Partial<CustomerSavedForm>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<CustomerSavedForm | null>(null);
  const [formName, setFormName] = useState('');
  const [serviceName, setServiceName] = useState('');
  const [fieldsText, setFieldsText] = useState('');
  const [saving, setSaving] = useState(false);

  const openNew = () => {
    setEditing(null);
    setFormName('');
    setServiceName('');
    setFieldsText('Father Name: \nAadhaar / ID No: \nRation Card No: ');
    setShowForm(true);
  };

  const openEdit = (f: CustomerSavedForm) => {
    setEditing(f);
    setFormName(f.formName);
    setServiceName(f.serviceName);
    setFieldsText(
      Object.entries(f.fields)
        .map(([k, v]) => `${k}: ${v}`)
        .join('\n')
    );
    setShowForm(true);
  };

  const parseFields = (raw: string): Record<string, string> => {
    const out: Record<string, string> = {};
    for (const line of raw.split('\n')) {
      const idx = line.indexOf(':');
      if (idx === -1) continue;
      const k = line.slice(0, idx).trim();
      const v = line.slice(idx + 1).trim();
      if (k && v) out[k] = v;
    }
    return out;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) return;
    setSaving(true);
    try {
      const fields = parseFields(fieldsText);
      if (editing) {
        await onUpdate(editing.id, {
          formName: formName.trim(),
          serviceName: serviceName.trim(),
          fields,
        });
      } else {
        await onCreate({
          formName: formName.trim(),
          serviceName: serviceName.trim(),
          fields,
        });
      }
      setShowForm(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      <ScreenHeader
        titleEn="Saved Forms & Information"
        titleBn="সংরক্ষিত ফর্ম ও তথ্য"
        onBack={onBack}
        rightAction={
          <button
            type="button"
            onClick={openNew}
            className="min-h-[38px] px-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-semibold flex items-center gap-1"
          >
            <Plus className="w-4 h-4" />
            <span>Add Form</span>
          </button>
        }
      />
      <main className="max-w-3xl mx-auto px-4 py-5 space-y-4">
        {showForm && (
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-3xl border border-blue-200 p-5 space-y-3"
          >
            <h2 className="text-sm font-bold text-slate-900">
              {editing ? 'Edit Saved Form' : 'Save Form Details'}
            </h2>
            <input
              type="text"
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              placeholder="Form Title (e.g. Family Ration Card Data)"
              required
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <input
              type="text"
              value={serviceName}
              onChange={(e) => setServiceName(e.target.value)}
              placeholder="Related Service (Optional)"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Saved Fields (Format: Label: Value — one per line)
              </label>
              <textarea
                rows={4}
                value={fieldsText}
                onChange={(e) => setFieldsText(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="min-h-[40px] px-4 rounded-xl border border-slate-200 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="min-h-[40px] px-4 rounded-xl bg-blue-700 text-white text-xs font-semibold"
              >
                {saving ? 'Saving...' : 'Save Form'}
              </button>
            </div>
          </form>
        )}

        {forms.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center space-y-2">
            <FileSpreadsheet className="w-8 h-8 text-orange-600 mx-auto" />
            <p className="text-sm font-bold text-slate-900">No saved forms yet</p>
            <p className="text-xs text-slate-500">
              Save recurring details (EPIC, Ration ID, Bank IFSC, Guardian info) to your account for quick reference across devices.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {forms.map((f) => (
              <div
                key={f.id}
                className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-slate-900">{f.formName}</p>
                    {f.serviceName && (
                      <p className="text-xs text-blue-700">{f.serviceName}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(f)}
                      className="min-h-[34px] min-w-[34px] rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDelete(f.id)}
                      className="min-h-[34px] min-w-[34px] rounded-xl bg-red-50 text-red-600 flex items-center justify-center"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-xs">
                  {Object.entries(f.fields).map(([k, v]) => (
                    <div key={k} className="bg-slate-50 rounded-xl px-3 py-2">
                      <span className="text-slate-500">{k}: </span>
                      <span className="font-semibold text-slate-900">{v}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export function SettingsScreen({
  largeText,
  onToggleLargeText,
  onRefreshData,
  onNavigate,
  onBack,
}: {
  largeText: boolean;
  onToggleLargeText: () => void;
  onRefreshData: () => Promise<void>;
  onNavigate: (s: ScreenName) => void;
  onBack: () => void;
}) {
  const [refreshing, setRefreshing] = useState(false);
  const [status, setStatus] = useState('');

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      <ScreenHeader titleEn="Settings" titleBn="সেটিংস" onBack={onBack} />
      <main className="max-w-2xl mx-auto px-4 py-5 space-y-4">
        <div className="bg-white rounded-3xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
          <div className="p-4 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-slate-900">
                Readable Large Text
              </p>
              <p className="text-xs text-slate-500">
                সহজে পড়ার জন্য বড় ফন্ট মোড
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={largeText}
              onClick={onToggleLargeText}
              className={`w-12 h-7 rounded-full p-1 transition-colors cursor-pointer ${
                largeText ? 'bg-blue-700' : 'bg-slate-300'
              }`}
            >
              <span
                className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                  largeText ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('language')}
            className="w-full p-4 flex items-center justify-between text-left hover:bg-slate-50"
          >
            <div>
              <p className="text-sm font-semibold text-slate-900">
                App Language · ভাষা
              </p>
              <p className="text-xs text-slate-500">Bengali / English</p>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('notification-settings')}
            className="w-full p-4 flex items-center justify-between text-left hover:bg-slate-50"
          >
            <div>
              <p className="text-sm font-semibold text-slate-900">
                Notification Preferences · নোটিফিকেশন সেটিংস
              </p>
              <p className="text-xs text-slate-500">Push & alert preferences</p>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          <div className="p-4 space-y-2">
            <button
              type="button"
              disabled={refreshing}
              onClick={async () => {
                setRefreshing(true);
                await onRefreshData();
                setRefreshing(false);
                setStatus('Latest updates synced / সর্বশেষ তথ্য আপডেট হয়েছে');
              }}
              className="w-full min-h-[44px] rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-bold cursor-pointer"
            >
              {refreshing
                ? 'Refreshing...'
                : 'Refresh Dynamic Content / নতুন তথ্য সিঙ্ক করুন'}
            </button>
            {status && (
              <p className="text-xs text-emerald-700 font-medium text-center">
                {status}
              </p>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export function LanguageScreen({
  language,
  onSelectLanguage,
  onBack,
}: {
  language: Language;
  onSelectLanguage: (lang: Language) => void;
  onBack: () => void;
}) {
  const options: { id: Language; title: string; subtitle: string }[] = [
    { id: 'bn', title: 'বাংলা (Bengali)', subtitle: 'Primary Language · প্রধান ভাষা' },
    { id: 'en', title: 'English', subtitle: 'Secondary Language · দ্বিতীয় ভাষা' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      <ScreenHeader titleEn="Language" titleBn="ভাষা নির্বাচন" onBack={onBack} />
      <main className="max-w-2xl mx-auto px-4 py-5 space-y-3">
        {options.map((opt) => {
          const active = language === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onSelectLanguage(opt.id)}
              className={`w-full rounded-2xl border p-4 flex items-center justify-between text-left transition-all cursor-pointer ${
                active
                  ? 'bg-blue-50 border-blue-600'
                  : 'bg-white border-slate-200 hover:bg-slate-50'
              }`}
            >
              <div>
                <p className="text-sm font-bold text-slate-900">{opt.title}</p>
                <p className="text-xs text-slate-600 mt-0.5">{opt.subtitle}</p>
              </div>
              {active && (
                <div className="w-7 h-7 rounded-full bg-blue-700 text-white flex items-center justify-center">
                  <Check className="w-4 h-4" />
                </div>
              )}
            </button>
          );
        })}
      </main>
    </div>
  );
}

export function NotificationSettingsScreen({
  importantOnly,
  onToggleImportantOnly,
  onBack,
}: {
  importantOnly: boolean;
  onToggleImportantOnly: () => void;
  onBack: () => void;
}) {
  const supported = typeof window !== 'undefined' && 'Notification' in window;
  const [permState, setPermState] = useState<string>(
    supported ? Notification.permission : 'unsupported'
  );
  const [msg, setMsg] = useState('');

  const requestPermission = async () => {
    if (!supported) {
      setMsg('Browser notifications are not supported on this device.');
      return;
    }
    try {
      const res = await Notification.requestPermission();
      setPermState(res);
      if (res === 'granted') {
        setMsg('Browser notifications enabled for active sessions.');
      } else if (res === 'denied') {
        setMsg(
          'Notification permission is blocked in browser settings. Enable it in browser site permissions.'
        );
      }
    } catch {
      setMsg('Unable to request permission inside an embedded frame.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      <ScreenHeader
        titleEn="Notification Settings"
        titleBn="নোটিফিকেশন সেটিংস"
        onBack={onBack}
      />
      <main className="max-w-2xl mx-auto px-4 py-5 space-y-4">
        <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-slate-900">
                Browser Push Alerts
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Status:{' '}
                <span className="font-semibold text-slate-800">{permState}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={requestPermission}
              className="min-h-[42px] px-4 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
            >
              Enable Alerts
            </button>
          </div>
          {msg && (
            <p className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-xl p-3">
              {msg}
            </p>
          )}
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Note: Background push notifications when the browser is closed require a
            configured Web Push VAPID server or Firebase Cloud Messaging (FCM) key.
            While Digital Sathi is open, published admin alerts appear automatically
            on your Home Screen and Notification Center.
          </p>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 p-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-slate-900">
              Highlight Important Alerts First
            </p>
            <p className="text-xs text-slate-500">
              গুরুত্বপূর্ণ বিজ্ঞপ্তি আলাদাভাবে দেখান
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={importantOnly}
            onClick={onToggleImportantOnly}
            className={`w-12 h-7 rounded-full p-1 transition-colors cursor-pointer ${
              importantOnly ? 'bg-blue-700' : 'bg-slate-300'
            }`}
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                importantOnly ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </main>
    </div>
  );
}

export function PrivacySecurityScreen({
  hasPin,
  onSetPinHash,
  onChangePassword,
  onChangeRecoveryPin,
  onClearDocs,
  onBack,
}: {
  hasPin: boolean;
  onSetPinHash: (hash: string | null) => Promise<void>;
  onChangePassword: (payload: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }) => Promise<void>;
  onChangeRecoveryPin: (payload: {
    currentPassword: string;
    newRecoveryPin: string;
  }) => Promise<void>;
  onClearDocs: () => Promise<void>;
  onBack: () => void;
}) {
  const [pin1, setPin1] = useState('');
  const [pin2, setPin2] = useState('');
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  const [curPass, setCurPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confPass, setConfPass] = useState('');
  const [passMsg, setPassMsg] = useState('');
  const [passErr, setPassErr] = useState('');

  const [pinPass, setPinPass] = useState('');
  const [newRecPin, setNewRecPin] = useState('');
  const [recMsg, setRecMsg] = useState('');
  const [recErr, setRecErr] = useState('');

  const handleSavePin = async (e: FormEvent) => {
    e.preventDefault();
    if (pin1.length < 4 || pin1.length > 6 || !/^\d+$/.test(pin1)) {
      setError('PIN must be 4 to 6 digits.');
      return;
    }
    if (pin1 !== pin2) {
      setError('PINs do not match.');
      return;
    }
    setError('');
    const h = await hashPin(pin1);
    await onSetPinHash(h);
    setPin1('');
    setPin2('');
    setFeedback('Digital Locker PIN saved / লকার পিন সেট হয়েছে');
  };

  const handleUpdatePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (newPass.length < 8) {
      setPassErr('New password must be at least 8 characters');
      return;
    }
    if (newPass !== confPass) {
      setPassErr('Passwords do not match');
      return;
    }
    setPassErr('');
    setPassMsg('');
    try {
      await onChangePassword({
        currentPassword: curPass,
        newPassword: newPass,
        confirmPassword: confPass,
      });
      setCurPass('');
      setNewPass('');
      setConfPass('');
      setPassMsg('Account password updated securely.');
    } catch (err) {
      setPassErr(err instanceof Error ? err.message : 'Failed to update password');
    }
  };

  const handleUpdateRecoveryPin = async (e: FormEvent) => {
    e.preventDefault();
    if (!/^\d{4,6}$/.test(newRecPin.trim())) {
      setRecErr('Recovery PIN must be 4 to 6 digits.');
      return;
    }
    setRecErr('');
    setRecMsg('');
    try {
      await onChangeRecoveryPin({
        currentPassword: pinPass,
        newRecoveryPin: newRecPin.trim(),
      });
      setPinPass('');
      setNewRecPin('');
      setRecMsg('Recovery PIN updated securely.');
    } catch (err) {
      setRecErr(err instanceof Error ? err.message : 'Failed to update Recovery PIN');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      <ScreenHeader
        titleEn="Privacy & Security"
        titleBn="গোপনীয়তা ও নিরাপত্তা"
        onBack={onBack}
      />
      <main className="max-w-2xl mx-auto px-4 py-5 space-y-4">
        <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-2">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Shield className="w-4 h-4 text-emerald-600" />
            <span>Encrypted Account &amp; Document Isolation</span>
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Your password and Recovery PIN are securely hashed, and your uploaded documents, application history, and saved forms are strictly isolated to your account across devices.
          </p>
        </div>

        <form
          onSubmit={handleUpdatePassword}
          className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3"
        >
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Lock className="w-4 h-4 text-blue-700" />
            <span>Change Account Password · পাসওয়ার্ড পরিবর্তন</span>
          </h3>
          <input
            type="password"
            value={curPass}
            onChange={(e) => setCurPass(e.target.value)}
            placeholder="Current Password"
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="password"
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              placeholder="New Password (min 8 chars)"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <input
              type="password"
              value={confPass}
              onChange={(e) => setConfPass(e.target.value)}
              placeholder="Confirm New Password"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          {passErr && <p className="text-xs font-semibold text-red-600">{passErr}</p>}
          {passMsg && <p className="text-xs font-semibold text-emerald-700">{passMsg}</p>}
          <button
            type="submit"
            className="w-full min-h-[44px] rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
          >
            Update Password
          </button>
        </form>

        <form
          onSubmit={handleUpdateRecoveryPin}
          className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3"
        >
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-orange-600" />
            <span>Update Recovery PIN (No-OTP Reset) · রিকভারি পিন আপডেট</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="password"
              value={pinPass}
              onChange={(e) => setPinPass(e.target.value)}
              placeholder="Current Account Password"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={newRecPin}
              onChange={(e) => setNewRecPin(e.target.value.replace(/\D/g, ''))}
              placeholder="New 4-6 digit Recovery PIN"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          {recErr && <p className="text-xs font-semibold text-red-600">{recErr}</p>}
          {recMsg && <p className="text-xs font-semibold text-emerald-700">{recMsg}</p>}
          <button
            type="submit"
            className="w-full min-h-[44px] rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
          >
            Save New Recovery PIN
          </button>
        </form>

        <form
          onSubmit={handleSavePin}
          className="bg-white rounded-3xl border border-slate-200 p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-blue-700" />
              <span>
                {hasPin
                  ? 'Change Digital Locker PIN · পিন পরিবর্তন'
                  : 'Set Digital Locker PIN · পিন সেট করুন'}
              </span>
            </h3>
            {hasPin && (
              <button
                type="button"
                onClick={async () => {
                  await onSetPinHash(null);
                  setFeedback('Locker PIN removed');
                }}
                className="text-xs font-semibold text-red-600 hover:underline"
              >
                Remove PIN
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={pin1}
              onChange={(e) => setPin1(e.target.value.replace(/\D/g, ''))}
              placeholder="New 4-6 digit PIN"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={pin2}
              onChange={(e) => setPin2(e.target.value.replace(/\D/g, ''))}
              placeholder="Confirm PIN"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          {error && <p className="text-xs font-semibold text-red-600">{error}</p>}
          {feedback && (
            <p className="text-xs font-semibold text-emerald-700">{feedback}</p>
          )}
          <button
            type="submit"
            className="w-full min-h-[44px] rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
          >
            {hasPin ? 'Update PIN' : 'Enable PIN Lock'}
          </button>
        </form>

        <div className="bg-white rounded-3xl border border-red-200 p-5 space-y-3">
          <h3 className="text-sm font-bold text-red-800">
            Clear Account Locker Storage
          </h3>
          <p className="text-xs text-slate-600">
            Permanently remove all uploaded documents from your account.
          </p>
          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="min-h-[42px] px-4 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold flex items-center gap-2 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Delete All Saved Documents</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  await onClearDocs();
                  setConfirmClear(false);
                  setFeedback('All account documents cleared.');
                }}
                className="min-h-[40px] px-4 rounded-xl bg-red-600 text-white text-xs font-semibold"
              >
                Confirm Delete All
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="min-h-[40px] px-4 rounded-xl border border-slate-200 text-xs font-semibold"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export function HelpSupportScreen({
  settings,
  onBack,
  onOpenReport,
}: {
  settings: AppSettings;
  onBack: () => void;
  onOpenReport: () => void;
}) {
  const faqs = [
    {
      q: 'Where are my uploaded documents stored? / আমার নথি কোথায় সংরক্ষিত থাকে?',
      a: 'All files uploaded to My Documents are securely stored with your Digital Sathi account on the server so you can access them after logging in from any device.',
    },
    {
      q: 'Why is an Apply button disabled? / আবেদন বোতাম নিষ্ক্রিয় কেন?',
      a: 'Official portal links are added only after verification by the Administrator. Once added, the button activates automatically.',
    },
    {
      q: 'How do I receive new updates? / নতুন বিজ্ঞপ্তি কীভাবে পাব?',
      a: 'Published announcements appear directly on your Home Screen and inside Notification Center without needing an app update.',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      <ScreenHeader
        titleEn="Help & Support"
        titleBn="সাহায্য ও যোগাযোগ"
        onBack={onBack}
      />
      <main className="max-w-2xl mx-auto px-4 py-5 space-y-4">
        <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3">
          <h2 className="text-sm font-bold text-slate-900">
            Contact Support · যোগাযোগ
          </h2>
          <div className="space-y-2 text-xs text-slate-700">
            <p className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-blue-700 shrink-0" />
              <span>{settings.contactEmail}</span>
            </p>
            <p className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>{settings.contactPhone}</span>
            </p>
            <p className="text-slate-500">{settings.helplineHours}</p>
          </div>
          <button
            type="button"
            onClick={onOpenReport}
            className="w-full min-h-[44px] rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-bold cursor-pointer"
          >
            Report a Problem · সমস্যা জানান
          </button>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-4">
          <h2 className="text-sm font-bold text-slate-900">
            Frequently Asked Questions · সাধারণ প্রশ্নোত্তর
          </h2>
          <div className="space-y-3 divide-y divide-slate-100">
            {faqs.map((f, i) => (
              <div key={i} className={i > 0 ? 'pt-3' : ''}>
                <p className="text-xs font-bold text-slate-900">{f.q}</p>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{f.a}</p>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}

export function AboutAppScreen({
  settings,
  onBack,
}: {
  settings: AppSettings;
  onBack: () => void;
}) {
  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      <ScreenHeader titleEn="About App" titleBn="অ্যাপ সম্পর্কে" onBack={onBack} />
      <main className="max-w-2xl mx-auto px-4 py-5">
        <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-5 text-center">
          <AppLogo size="lg" className="mx-auto" />
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              {settings.appName}
            </h2>
            <p className="text-xs font-semibold text-blue-700 mt-1">
              {settings.taglineEn} | {settings.taglineBn}
            </p>
            <p className="text-xs text-slate-400 mt-1 tabular-nums">
              Version {settings.appVersion}
            </p>
          </div>
          <div className="text-left space-y-3 pt-4 border-t border-slate-100 text-sm text-slate-700 leading-relaxed">
            <p>{settings.aboutEn}</p>
            <p className="bg-blue-50/40 rounded-2xl p-4 border border-blue-100 text-slate-800">
              {settings.aboutBn}
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}

export function ReportProblemScreen({
  userName,
  onBack,
}: {
  userName: string;
  onBack: () => void;
}) {
  const [category, setCategory] = useState('Broken Link / Incorrect Info');
  const [description, setDescription] = useState('');
  const [contact, setContact] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!description.trim()) {
      setError('Please describe the problem.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await submitProblemReport({
        userName,
        category,
        description: description.trim(),
        contact: contact.trim(),
      });
      setSubmitted(true);
      setDescription('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit report');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      <ScreenHeader
        titleEn="Report a Problem"
        titleBn="সমস্যা জানান"
        onBack={onBack}
      />
      <main className="max-w-2xl mx-auto px-4 py-5">
        {submitted ? (
          <div className="bg-white rounded-3xl border border-emerald-200 p-8 text-center space-y-3">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <Check className="w-7 h-7" />
            </div>
            <h2 className="text-base font-bold text-slate-900">
              Report Submitted · আপনার অভিযোগ গৃহীত হয়েছে
            </h2>
            <p className="text-xs text-slate-600">
              Thank you for helping improve Digital Sathi.
            </p>
            <button
              type="button"
              onClick={onBack}
              className="min-h-[44px] px-5 rounded-xl bg-blue-700 text-white text-xs font-semibold"
            >
              Back to Profile
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 space-y-4"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Issue Category / সমস্যার ধরন
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-sm"
              >
                <option>Broken Link / Incorrect Info</option>
                <option>Document Locker Issue</option>
                <option>Notification Issue</option>
                <option>Service Request Suggestion</option>
                <option>Other</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Describe the Problem / সমস্যার বিবরণ
              </label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Write details here / বিস্তারিত লিখুন..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Contact Phone or Email (Optional) / যোগাযোগ (ঐচ্ছিক)
              </label>
              <input
                type="text"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="Optional"
                className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            {error && (
              <p className="text-xs font-semibold text-red-600 flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4" />
                <span>{error}</span>
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[46px] rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white font-semibold text-sm cursor-pointer"
            >
              {submitting ? 'Submitting...' : 'Submit Report / জমা দিন'}
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
