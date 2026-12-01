import {
  Check,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  Link2,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import { useState, type ChangeEvent, type FormEvent } from 'react';
import { OfficialLinkAction } from '../components/SharedUI.tsx';
import type {
  AppDatabase,
  AppNotification,
  AppSettings,
  CustomScreen,
  DirectLink,
  GovScheme,
  GovService,
  JobAlert,
  MainService,
  ServiceButtonType,
  ServiceCategoryId,
} from '../types.ts';
import {
  getButtonPreset,
  SERVICE_BUTTON_PRESETS,
} from '../utils/actionButtons.ts';
import * as api from '../utils/api.ts';
import { DynamicIcon, ICON_CHOICES } from '../utils/icons.tsx';

function linesToArray(text: string): string[] {
  return text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
}

const GAS_CODE_TEMPLATE = `// Paste into Google Apps Script (script.google.com) connected to a Google Sheet
function getSheet(name) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  return ss.getSheetByName(name) || ss.insertSheet(name);
}

function doPost(e) {
  var body = JSON.parse(e.postData.contents || '{}');
  if (body.action === 'syncPush') {
    var sheet = getSheet('DigitalSathiStore');
    sheet.clear();
    sheet.getRange(1, 1).setValue(JSON.stringify(body.payload));
    return ContentService.createTextOutput(JSON.stringify({ ok: true }))
      .setMimeType(ContentService.MimeType.JSON);
  }
  return ContentService.createTextOutput(JSON.stringify({ error: 'Unknown action' }))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  var sheet = getSheet('DigitalSathiStore');
  var raw = sheet.getRange(1, 1).getValue() || '{}';
  return ContentService.createTextOutput(raw)
    .setMimeType(ContentService.MimeType.JSON);
}`;

export function NotificationFormView({
  editing,
  onSaved,
  onCancel,
}: {
  editing: AppNotification | null;
  onSaved: (saved: AppNotification, wasPublishedNow: boolean) => void;
  onCancel: () => void;
}) {
  const [titleEn, setTitleEn] = useState(editing?.titleEn || '');
  const [titleBn, setTitleBn] = useState(editing?.titleBn || '');
  const [descriptionEn, setDescriptionEn] = useState(editing?.descriptionEn || '');
  const [descriptionBn, setDescriptionBn] = useState(editing?.descriptionBn || '');
  const [type, setType] = useState<'normal' | 'important'>(editing?.type || 'normal');
  const [date, setDate] = useState(
    editing?.date || new Date().toISOString().slice(0, 10)
  );
  const [posterUrl, setPosterUrl] = useState(editing?.posterUrl || '');
  const [officialLink, setOfficialLink] = useState(editing?.officialLink || '');
  const [published, setPublished] = useState(editing?.published ?? true);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handlePosterFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Poster must be an image file (JPG/PNG).');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Poster image must be smaller than 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setPosterUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!titleEn.trim() && !titleBn.trim()) {
      setError('Please enter at least one title.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const payload = {
        titleEn: titleEn.trim(),
        titleBn: titleBn.trim(),
        descriptionEn: descriptionEn.trim(),
        descriptionBn: descriptionBn.trim(),
        type,
        date,
        posterUrl: posterUrl.trim(),
        officialLink: officialLink.trim(),
        published,
      };
      const saved = editing
        ? await api.updateNotification(editing.id, payload)
        : await api.createNotification(payload);
      onSaved(saved, saved.published);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save notification');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 space-y-4"
    >
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            {editing ? 'Edit Notification' : 'Add Notification'}
          </h2>
          <p className="text-xs text-slate-500">বিজ্ঞপ্তি তৈরি ও প্রকাশ করুন</p>
        </div>
        <button
          type="button"
          onClick={() => setPreviewOpen(true)}
          className="min-h-[40px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-800 flex items-center gap-1.5"
        >
          <Eye className="w-4 h-4" />
          <span>Preview</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Notification Title (English)
          </label>
          <input
            type="text"
            value={titleEn}
            onChange={(e) => setTitleEn(e.target.value)}
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Bengali Title / বাংলা শিরোনাম
          </label>
          <input
            type="text"
            value={titleBn}
            onChange={(e) => setTitleBn(e.target.value)}
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Description (English)
          </label>
          <textarea
            rows={4}
            value={descriptionEn}
            onChange={(e) => setDescriptionEn(e.target.value)}
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Bengali Description / বাংলা বিবরণ
          </label>
          <textarea
            rows={4}
            value={descriptionBn}
            onChange={(e) => setDescriptionBn(e.target.value)}
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Notification Type
          </label>
          <select
            value={type}
            onChange={(e) =>
              setType(e.target.value === 'important' ? 'important' : 'normal')
            }
            className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          >
            <option value="normal">Normal / সাধারণ</option>
            <option value="important">Important / গুরুত্বপূর্ণ</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Date / তারিখ
          </label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm tabular-nums"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Status / অবস্থা
          </label>
          <select
            value={published ? 'publish' : 'draft'}
            onChange={(e) => setPublished(e.target.value === 'publish')}
            className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          >
            <option value="publish">Publish (Show on Home)</option>
            <option value="draft">Draft (Hidden)</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Optional Poster Image
          </label>
          <div className="flex items-center gap-2">
            <label className="min-h-[44px] px-3.5 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold flex items-center gap-2 cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>Upload Image</span>
              <input
                type="file"
                accept="image/*"
                onChange={handlePosterFile}
                className="sr-only"
              />
            </label>
            {posterUrl && (
              <button
                type="button"
                onClick={() => setPosterUrl('')}
                className="text-xs font-semibold text-red-600"
              >
                Remove
              </button>
            )}
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Optional Official Link (leave empty if none)
          </label>
          <input
            type="url"
            value={officialLink}
            onChange={(e) => setOfficialLink(e.target.value)}
            placeholder="https://..."
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
      </div>

      {error && <p className="text-xs font-semibold text-red-600">{error}</p>}

      <div className="flex items-center justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="min-h-[44px] px-4 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="min-h-[44px] px-5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold flex items-center gap-2 cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Saving...' : 'Save Notification'}</span>
        </button>
      </div>

      {previewOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 space-y-3 shadow-xl">
            <p className="text-xs font-semibold text-blue-700">
              Preview · {type === 'important' ? 'Important' : 'Normal'} · {date}
            </p>
            <h3 className="text-base font-bold text-slate-900">
              {titleEn || 'Untitled'}
            </h3>
            <p className="text-sm font-semibold text-blue-800">{titleBn}</p>
            {posterUrl && (
              <img
                src={posterUrl}
                alt="Poster preview"
                className="w-full max-h-48 object-contain rounded-xl border"
              />
            )}
            <p className="text-xs text-slate-700 whitespace-pre-line">
              {descriptionEn}
            </p>
            <p className="text-xs text-slate-700 whitespace-pre-line">
              {descriptionBn}
            </p>
            <button
              type="button"
              onClick={() => setPreviewOpen(false)}
              className="w-full min-h-[42px] rounded-xl bg-blue-700 text-white text-xs font-semibold"
            >
              Close Preview
            </button>
          </div>
        </div>
      )}
    </form>
  );
}

export function MainServiceFormView({
  editing,
  nextOrder,
  onSaved,
  onCancel,
}: {
  editing: MainService | null;
  nextOrder: number;
  onSaved: (saved: MainService) => void;
  onCancel: () => void;
}) {
  const [nameEn, setNameEn] = useState(editing?.nameEn || '');
  const [nameBn, setNameBn] = useState(editing?.nameBn || '');
  const [iconName, setIconName] = useState(editing?.iconName || 'LayoutGrid');
  const [accent, setAccent] = useState<MainService['accent']>(
    editing?.accent || 'blue'
  );
  const [descriptionEn, setDescriptionEn] = useState(editing?.descriptionEn || '');
  const [descriptionBn, setDescriptionBn] = useState(editing?.descriptionBn || '');
  const [displayOrder, setDisplayOrder] = useState<number>(
    editing?.displayOrder ?? nextOrder
  );
  const [active, setActive] = useState(editing?.active ?? true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!nameEn.trim() && !nameBn.trim()) {
      setError('Main Service name in English or Bengali is required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const payload = {
        nameEn: nameEn.trim(),
        nameBn: nameBn.trim(),
        iconName,
        accent,
        descriptionEn: descriptionEn.trim(),
        descriptionBn: descriptionBn.trim(),
        displayOrder: Number(displayOrder) || 1,
        active,
      };
      const saved = editing
        ? await api.updateMainService(editing.id, payload)
        : await api.createMainService(payload);
      onSaved(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save Main Service');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 space-y-4"
    >
      <div className="pb-3 border-b border-slate-100">
        <h2 className="text-base font-bold text-slate-900">
          {editing ? 'Edit Main Service' : 'Add New Main Service'}
        </h2>
        <p className="text-xs text-slate-500">
          মূল পরিষেবা যোগ বা সম্পাদনা করুন (এর অধীনে অসীম সাব-পরিষেবা যোগ করা যাবে)
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Main Service Name (English)
          </label>
          <input
            type="text"
            value={nameEn}
            onChange={(e) => setNameEn(e.target.value)}
            placeholder="e.g. Passport Services"
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Main Service Name (Bengali) / বাংলা নাম
          </label>
          <input
            type="text"
            value={nameBn}
            onChange={(e) => setNameBn(e.target.value)}
            placeholder="যেমন: পাসপোর্ট পরিষেবা"
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Icon
          </label>
          <div className="flex items-center gap-2">
            <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
              <DynamicIcon name={iconName} className="w-5 h-5" />
            </div>
            <select
              value={iconName}
              onChange={(e) => setIconName(e.target.value)}
              className="flex-1 min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              {ICON_CHOICES.map((ic) => (
                <option key={ic} value={ic}>
                  {ic}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Card Accent
          </label>
          <select
            value={accent}
            onChange={(e) => setAccent(e.target.value as MainService['accent'])}
            className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          >
            <option value="blue">Royal Blue</option>
            <option value="saffron">Saffron</option>
            <option value="green">Civic Green</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Display Order
          </label>
          <input
            type="number"
            min={1}
            value={displayOrder}
            onChange={(e) => setDisplayOrder(Number(e.target.value) || 1)}
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm tabular-nums"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Description (English)
          </label>
          <textarea
            rows={3}
            value={descriptionEn}
            onChange={(e) => setDescriptionEn(e.target.value)}
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Description (Bengali)
          </label>
          <textarea
            rows={3}
            value={descriptionBn}
            onChange={(e) => setDescriptionBn(e.target.value)}
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
      </div>

      <div className="max-w-xs">
        <label className="block text-xs font-semibold text-slate-700 mb-1">
          Status / সক্রিয় অবস্থা
        </label>
        <select
          value={active ? 'active' : 'inactive'}
          onChange={(e) => setActive(e.target.value === 'active')}
          className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
        >
          <option value="active">Active (Visible to Users)</option>
          <option value="inactive">Inactive (Hidden)</option>
        </select>
      </div>

      {error && <p className="text-xs font-semibold text-red-600">{error}</p>}

      <div className="flex items-center justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="min-h-[44px] px-4 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="min-h-[44px] px-5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold flex items-center gap-2 cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Saving...' : 'Save Main Service'}</span>
        </button>
      </div>
    </form>
  );
}

export function ServiceFormView({
  editing,
  mainServices,
  defaultCategoryId,
  onSaved,
  onCancel,
}: {
  editing: GovService | null;
  mainServices: MainService[];
  defaultCategoryId?: string;
  onSaved: (saved: GovService) => void;
  onCancel: () => void;
}) {
  const sortedMains = [...mainServices].sort(
    (a, b) => a.displayOrder - b.displayOrder
  );
  const [categoryId, setCategoryId] = useState<ServiceCategoryId>(
    editing?.categoryId || defaultCategoryId || sortedMains[0]?.id || 'aadhaar'
  );
  const [nameEn, setNameEn] = useState(editing?.nameEn || '');
  const [nameBn, setNameBn] = useState(editing?.nameBn || '');
  const [iconName, setIconName] = useState(editing?.iconName || 'FileText');
  const [descriptionEn, setDescriptionEn] = useState(editing?.descriptionEn || '');
  const [descriptionBn, setDescriptionBn] = useState(editing?.descriptionBn || '');
  const [whoCanApplyEn, setWhoCanApplyEn] = useState(editing?.whoCanApplyEn || '');
  const [whoCanApplyBn, setWhoCanApplyBn] = useState(editing?.whoCanApplyBn || '');
  const [docsText, setDocsText] = useState(
    (editing?.requiredDocuments || []).join('\n')
  );
  const [stepsText, setStepsText] = useState(
    (editing?.instructions || []).join('\n')
  );
  const [statusInfoEn, setStatusInfoEn] = useState(editing?.statusInfoEn || '');
  const [statusInfoBn, setStatusInfoBn] = useState(editing?.statusInfoBn || '');
  const initialBtnType: ServiceButtonType = editing?.buttonType || 'apply';
  const initialBtnPreset = getButtonPreset(initialBtnType);
  const [buttonType, setButtonType] = useState<ServiceButtonType>(initialBtnType);
  const [buttonLabelEn, setButtonLabelEn] = useState(
    editing?.buttonLabelEn || initialBtnPreset.defaultEn
  );
  const [buttonLabelBn, setButtonLabelBn] = useState(
    editing?.buttonLabelBn || initialBtnPreset.defaultBn
  );
  const [officialLink, setOfficialLink] = useState(editing?.officialLink || '');
  const [linkActive, setLinkActive] = useState(
    editing?.linkActive ?? Boolean(editing?.officialLink)
  );
  const [displayOrder, setDisplayOrder] = useState<number>(
    editing?.displayOrder ?? 1
  );
  const [active, setActive] = useState(editing?.active ?? true);
  const [published, setPublished] = useState(editing?.published ?? true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleButtonTypeChange = (nextType: ServiceButtonType) => {
    const prevPreset = getButtonPreset(buttonType);
    const nextPreset = getButtonPreset(nextType);
    setButtonType(nextType);
    const isEnDefault =
      !buttonLabelEn.trim() ||
      buttonLabelEn.trim() === prevPreset.defaultEn ||
      SERVICE_BUTTON_PRESETS.some((p) => p.defaultEn === buttonLabelEn.trim());
    const isBnDefault =
      !buttonLabelBn.trim() ||
      buttonLabelBn.trim() === prevPreset.defaultBn ||
      SERVICE_BUTTON_PRESETS.some((p) => p.defaultBn === buttonLabelBn.trim());
    if (isEnDefault) {
      setButtonLabelEn(nextPreset.defaultEn);
    }
    if (isBnDefault) {
      setButtonLabelBn(nextPreset.defaultBn);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!nameEn.trim() && !nameBn.trim()) {
      setError('Sub-Service name is required.');
      return;
    }
    const trimmedLink = officialLink.trim();
    if (trimmedLink) {
      try {
        const u = new URL(trimmedLink);
        if (u.protocol !== 'http:' && u.protocol !== 'https:') {
          setError('Official Direct Link must start with http:// or https://');
          return;
        }
      } catch {
        setError('Please enter a valid Official Direct Link URL (http:// or https://).');
        return;
      }
    }

    setSaving(true);
    setError('');
    try {
      const payload = {
        categoryId,
        nameEn: nameEn.trim(),
        nameBn: nameBn.trim(),
        iconName,
        descriptionEn: descriptionEn.trim(),
        descriptionBn: descriptionBn.trim(),
        whoCanApplyEn: whoCanApplyEn.trim(),
        whoCanApplyBn: whoCanApplyBn.trim(),
        requiredDocuments: linesToArray(docsText),
        instructions: linesToArray(stepsText),
        statusInfoEn: statusInfoEn.trim(),
        statusInfoBn: statusInfoBn.trim(),
        officialLink: trimmedLink,
        linkActive: trimmedLink ? linkActive : false,
        buttonType,
        buttonLabelEn: buttonLabelEn.trim(),
        buttonLabelBn: buttonLabelBn.trim(),
        displayOrder: Number(displayOrder) || 1,
        active,
        published,
      };
      const saved = editing
        ? await api.updateService(editing.id, payload)
        : await api.createService(payload);
      onSaved(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save sub-service');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 space-y-4"
    >
      <div className="pb-3 border-b border-slate-100">
        <h2 className="text-base font-bold text-slate-900">
          {editing ? 'Edit Sub-Service' : 'Add Sub-Service'}
        </h2>
        <p className="text-xs text-slate-500">
          সাব-পরিষেবা যোগ বা সম্পাদনা করুন
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Parent Main Service / মূল পরিষেবা
          </label>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          >
            {sortedMains.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nameEn} ({c.nameBn})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Icon
          </label>
          <div className="flex items-center gap-2">
            <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
              <DynamicIcon name={iconName} className="w-5 h-5" />
            </div>
            <select
              value={iconName}
              onChange={(e) => setIconName(e.target.value)}
              className="flex-1 min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              {ICON_CHOICES.map((ic) => (
                <option key={ic} value={ic}>
                  {ic}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Sub-Service Name (English)
          </label>
          <input
            type="text"
            value={nameEn}
            onChange={(e) => setNameEn(e.target.value)}
            placeholder="e.g. Download e-Aadhaar"
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Sub-Service Name (Bengali) / বাংলা নাম
          </label>
          <input
            type="text"
            value={nameBn}
            onChange={(e) => setNameBn(e.target.value)}
            placeholder="যেমন: ই-আধার ডাউনলোড"
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Description (English)
          </label>
          <textarea
            rows={3}
            value={descriptionEn}
            onChange={(e) => setDescriptionEn(e.target.value)}
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Description (Bengali)
          </label>
          <textarea
            rows={3}
            value={descriptionBn}
            onChange={(e) => setDescriptionBn(e.target.value)}
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Who Can Apply (English)
          </label>
          <input
            type="text"
            value={whoCanApplyEn}
            onChange={(e) => setWhoCanApplyEn(e.target.value)}
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Who Can Apply (Bengali)
          </label>
          <input
            type="text"
            value={whoCanApplyBn}
            onChange={(e) => setWhoCanApplyBn(e.target.value)}
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Required Documents (one per line)
          </label>
          <textarea
            rows={4}
            value={docsText}
            onChange={(e) => setDocsText(e.target.value)}
            placeholder="Aadhaar Card&#10;Address Proof"
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Application Instructions (one step per line)
          </label>
          <textarea
            rows={4}
            value={stepsText}
            onChange={(e) => setStepsText(e.target.value)}
            placeholder="Step 1...&#10;Step 2..."
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Status Info (English)
          </label>
          <input
            type="text"
            value={statusInfoEn}
            onChange={(e) => setStatusInfoEn(e.target.value)}
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Status Info (Bengali)
          </label>
          <input
            type="text"
            value={statusInfoBn}
            onChange={(e) => setStatusInfoBn(e.target.value)}
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
      </div>

      <div className="rounded-2xl border border-blue-200 bg-blue-50/40 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-blue-100">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Action Button & Official Link · অ্যাকশন বোতাম ও অফিসিয়াল লিংক
            </h3>
            <p className="text-[11px] text-slate-600">
              কাস্টমার স্ক্রিনে কোন অ্যাকশন বোতাম দেখাবে তা নির্বাচন ও কাস্টমাইজ করুন
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              const preset = getButtonPreset(buttonType);
              setButtonLabelEn(preset.defaultEn);
              setButtonLabelBn(preset.defaultBn);
            }}
            className="min-h-[34px] px-3 rounded-lg bg-white border border-blue-200 hover:bg-blue-50 text-[11px] font-semibold text-blue-700 cursor-pointer"
          >
            Reset to Preset Text
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Button Type / Action Type
            </label>
            <select
              value={buttonType}
              onChange={(e) =>
                handleButtonTypeChange(e.target.value as ServiceButtonType)
              }
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              {SERVICE_BUTTON_PRESETS.map((preset) => (
                <option key={preset.type} value={preset.type}>
                  {preset.optionLabel}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Button Text (English)
            </label>
            <input
              type="text"
              value={buttonLabelEn}
              onChange={(e) => setButtonLabelEn(e.target.value)}
              placeholder={getButtonPreset(buttonType).defaultEn}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Button Text (Bengali) / বাংলা টেক্সট
            </label>
            <input
              type="text"
              value={buttonLabelBn}
              onChange={(e) => setButtonLabelBn(e.target.value)}
              placeholder={getButtonPreset(buttonType).defaultBn}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Official Direct Link (HTTP/HTTPS only — leave empty if unavailable)
            </label>
            <input
              type="url"
              value={officialLink}
              onChange={(e) => {
                const val = e.target.value;
                setOfficialLink(val);
                if (val.trim() && !officialLink.trim()) {
                  setLinkActive(true);
                }
              }}
              placeholder="https://..."
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Enable / Disable Button
            </label>
            <select
              value={linkActive ? 'active' : 'inactive'}
              onChange={(e) => setLinkActive(e.target.value === 'active')}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="active">Enabled (Active for Users)</option>
              <option value="inactive">Disabled (Button Disabled)</option>
            </select>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5 text-blue-700" />
              <span>Customer Button Preview · কাস্টমার বাটন প্রিভিউ</span>
            </p>
            <span className="text-[11px] text-slate-500">
              {officialLink.trim() && linkActive
                ? 'Active in Customer View'
                : 'Disabled State in Customer View'}
            </span>
          </div>
          <OfficialLinkAction
            directUrl={officialLink.trim()}
            directLinkActive={linkActive}
            language="bn"
            buttonType={buttonType}
            buttonLabelEn={buttonLabelEn}
            buttonLabelBn={buttonLabelBn}
            previewOnly
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Display Order
          </label>
          <input
            type="number"
            min={1}
            value={displayOrder}
            onChange={(e) => setDisplayOrder(Number(e.target.value) || 1)}
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm tabular-nums"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Active / Inactive
          </label>
          <select
            value={active ? 'active' : 'inactive'}
            onChange={(e) => setActive(e.target.value === 'active')}
            className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          >
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Publish / Unpublish
          </label>
          <select
            value={published ? 'publish' : 'draft'}
            onChange={(e) => setPublished(e.target.value === 'publish')}
            className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          >
            <option value="publish">Published</option>
            <option value="draft">Unpublished (Draft)</option>
          </select>
        </div>
      </div>

      {error && <p className="text-xs font-semibold text-red-600">{error}</p>}

      <div className="flex items-center justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="min-h-[44px] px-4 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="min-h-[44px] px-5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold flex items-center gap-2 cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Saving...' : 'Save Sub-Service'}</span>
        </button>
      </div>
    </form>
  );
}

export function CustomScreenFormView({
  editing,
  mainServices,
  onSaved,
  onCancel,
}: {
  editing: CustomScreen | null;
  mainServices: MainService[];
  onSaved: (saved: CustomScreen) => void;
  onCancel: () => void;
}) {
  const [nameEn, setNameEn] = useState(editing?.nameEn || '');
  const [nameBn, setNameBn] = useState(editing?.nameBn || '');
  const [iconName, setIconName] = useState(editing?.iconName || 'Layers');
  const [descriptionEn, setDescriptionEn] = useState(editing?.descriptionEn || '');
  const [descriptionBn, setDescriptionBn] = useState(editing?.descriptionBn || '');
  const [parentCategory, setParentCategory] = useState<ServiceCategoryId>(
    editing?.parentCategory || 'other'
  );
  const [screenType, setScreenType] = useState<CustomScreen['screenType']>(
    editing?.screenType || 'guide'
  );
  const [docsText, setDocsText] = useState(
    (editing?.requiredDocuments || []).join('\n')
  );
  const [stepsText, setStepsText] = useState(
    (editing?.instructions || []).join('\n')
  );
  const [officialLink, setOfficialLink] = useState(editing?.officialLink || '');
  const [visible, setVisible] = useState(editing?.visible ?? true);
  const [published, setPublished] = useState(editing?.published ?? true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!nameEn.trim() && !nameBn.trim()) {
      setError('Screen name is required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const payload = {
        nameEn: nameEn.trim(),
        nameBn: nameBn.trim(),
        iconName,
        descriptionEn: descriptionEn.trim(),
        descriptionBn: descriptionBn.trim(),
        parentCategory,
        screenType,
        requiredDocuments: linesToArray(docsText),
        instructions: linesToArray(stepsText),
        officialLink: officialLink.trim(),
        visible,
        published,
      };
      const saved = editing
        ? await api.updateCustomScreen(editing.id, payload)
        : await api.createCustomScreen(payload);
      onSaved(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save screen');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 space-y-4"
    >
      <div className="pb-3 border-b border-slate-100">
        <h2 className="text-base font-bold text-slate-900">
          {editing ? 'Edit Custom Screen' : 'Add New Screen'}
        </h2>
        <p className="text-xs text-slate-500">
          অ্যাপ আপডেট ছাড়াই নতুন স্ক্রিন তৈরি ও প্রকাশ করুন
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Screen Name (English)
          </label>
          <input
            type="text"
            value={nameEn}
            onChange={(e) => setNameEn(e.target.value)}
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Screen Name (Bengali)
          </label>
          <input
            type="text"
            value={nameBn}
            onChange={(e) => setNameBn(e.target.value)}
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Parent Category
          </label>
          <select
            value={parentCategory}
            onChange={(e) => setParentCategory(e.target.value as ServiceCategoryId)}
            className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          >
            {mainServices.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nameEn}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Screen Type
          </label>
          <select
            value={screenType}
            onChange={(e) =>
              setScreenType(e.target.value as CustomScreen['screenType'])
            }
            className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          >
            <option value="guide">Service Guide</option>
            <option value="form-info">Form Information</option>
            <option value="portal">Official Portal Info</option>
            <option value="notice">Special Notice</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Screen Icon
          </label>
          <select
            value={iconName}
            onChange={(e) => setIconName(e.target.value)}
            className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          >
            {ICON_CHOICES.map((ic) => (
              <option key={ic} value={ic}>
                {ic}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Description (English)
          </label>
          <textarea
            rows={3}
            value={descriptionEn}
            onChange={(e) => setDescriptionEn(e.target.value)}
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Description (Bengali)
          </label>
          <textarea
            rows={3}
            value={descriptionBn}
            onChange={(e) => setDescriptionBn(e.target.value)}
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Required Documents (one per line)
          </label>
          <textarea
            rows={3}
            value={docsText}
            onChange={(e) => setDocsText(e.target.value)}
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Instructions (one per line)
          </label>
          <textarea
            rows={3}
            value={stepsText}
            onChange={(e) => setStepsText(e.target.value)}
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Optional Official Link
          </label>
          <input
            type="url"
            value={officialLink}
            onChange={(e) => setOfficialLink(e.target.value)}
            placeholder="https://..."
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Visibility
          </label>
          <select
            value={visible ? 'visible' : 'hidden'}
            onChange={(e) => setVisible(e.target.value === 'visible')}
            className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          >
            <option value="visible">Visible</option>
            <option value="hidden">Hidden</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Publish State
          </label>
          <select
            value={published ? 'publish' : 'draft'}
            onChange={(e) => setPublished(e.target.value === 'publish')}
            className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          >
            <option value="publish">Published</option>
            <option value="draft">Unpublished</option>
          </select>
        </div>
      </div>

      {error && <p className="text-xs font-semibold text-red-600">{error}</p>}

      <div className="flex items-center justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="min-h-[44px] px-4 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="min-h-[44px] px-5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold flex items-center gap-2 cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Saving...' : 'Save Screen'}</span>
        </button>
      </div>
    </form>
  );
}

export function DirectLinkManagementView({
  db,
  onReload,
}: {
  db: AppDatabase;
  onReload: () => Promise<void>;
}) {
  const [editing, setEditing] = useState<DirectLink | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [titleEn, setTitleEn] = useState('');
  const [titleBn, setTitleBn] = useState('');
  const [description, setDescription] = useState('');
  const [url, setUrl] = useState('');
  const [targetType, setTargetType] =
    useState<DirectLink['targetType']>('service');
  const [targetId, setTargetId] = useState('');
  const [active, setActive] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const targets =
    targetType === 'service'
      ? db.services.map((s) => ({ id: s.id, label: `${s.nameEn} (${s.nameBn})` }))
      : targetType === 'screen'
        ? db.customScreens.map((c) => ({ id: c.id, label: c.nameEn }))
        : targetType === 'scheme'
          ? db.schemes.map((s) => ({ id: s.id, label: s.nameEn }))
          : targetType === 'job'
            ? db.jobs.map((j) => ({ id: j.id, label: j.titleEn }))
            : db.notifications.map((n) => ({ id: n.id, label: n.titleEn }));

  const openNew = () => {
    setEditing(null);
    setTitleEn('');
    setTitleBn('');
    setDescription('');
    setUrl('');
    setTargetType('service');
    setTargetId(db.services[0]?.id || '');
    setActive(true);
    setError('');
    setShowForm(true);
  };

  const openEdit = (l: DirectLink) => {
    setEditing(l);
    setTitleEn(l.titleEn);
    setTitleBn(l.titleBn);
    setDescription(l.description);
    setUrl(l.url);
    setTargetType(l.targetType);
    setTargetId(l.targetId);
    setActive(l.active);
    setError('');
    setShowForm(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!url.trim()) {
      setError('Official URL is required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const payload = {
        titleEn: titleEn.trim() || 'Official Link',
        titleBn: titleBn.trim() || 'অফিসিয়াল লিংক',
        description: description.trim(),
        url: url.trim(),
        targetType,
        targetId,
        active,
      };
      if (editing) {
        await api.updateDirectLink(editing.id, payload);
      } else {
        await api.createDirectLink(payload);
      }
      await onReload();
      setShowForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save link');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-3xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Direct Link Management
          </h2>
          <p className="text-xs text-slate-500">
            সরাসরি অফিসিয়াল লিংক যোগ, সম্পাদনা ও পরিষেবায় যুক্ত করুন
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="min-h-[42px] px-4 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Link</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-3xl border border-blue-200 p-5 space-y-4"
        >
          <h3 className="text-sm font-bold text-slate-900">
            {editing ? 'Edit Official Link' : 'Add Official Link'}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={titleEn}
              onChange={(e) => setTitleEn(e.target.value)}
              placeholder="Link Title (English)"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <input
              type="text"
              value={titleBn}
              onChange={(e) => setTitleBn(e.target.value)}
              placeholder="Link Title (Bengali)"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://official-government-portal.gov.in"
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Official website description"
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              value={targetType}
              onChange={(e) => {
                const nextType = e.target.value as DirectLink['targetType'];
                setTargetType(nextType);
                setTargetId('');
              }}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="service">Assign to Service</option>
              <option value="screen">Assign to Custom Screen</option>
              <option value="scheme">Assign to Scheme</option>
              <option value="job">Assign to Job Alert</option>
              <option value="notification">Assign to Notification</option>
            </select>
            <select
              value={targetId}
              onChange={(e) => setTargetId(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="">-- Select Target --</option>
              {targets.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
            <select
              value={active ? 'active' : 'inactive'}
              onChange={(e) => setActive(e.target.value === 'active')}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
          {(() => {
            const matchedService =
              targetType === 'service'
                ? db.services.find((s) => s.id === targetId)
                : undefined;
            const previewUrl = url.trim();
            return (
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-slate-800">
                    Button &amp; Destination URL Preview · বোতাম ও লিংক প্রিভিউ
                  </p>
                  <span className="text-[11px] text-slate-500">
                    {active ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 break-all">
                  Destination URL:{' '}
                  <strong className="text-blue-700">
                    {previewUrl || 'No URL entered yet'}
                  </strong>
                </p>
                <OfficialLinkAction
                  directUrl={previewUrl}
                  directLinkActive={active}
                  language="bn"
                  buttonType={matchedService?.buttonType}
                  buttonLabelEn={
                    matchedService?.buttonLabelEn || titleEn.trim() || undefined
                  }
                  buttonLabelBn={
                    matchedService?.buttonLabelBn || titleBn.trim() || undefined
                  }
                  labelEn={titleEn.trim() || undefined}
                  labelBn={titleBn.trim() || undefined}
                  previewOnly
                />
              </div>
            );
          })()}
          {error && <p className="text-xs font-semibold text-red-600">{error}</p>}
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
              {saving ? 'Saving...' : 'Save Link'}
            </button>
          </div>
        </form>
      )}

      {db.directLinks.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center">
          <Link2 className="w-8 h-8 text-slate-400 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-800">
            No direct links configured yet
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Add real government portal links here when ready and assign them to any
            service or screen.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {db.directLinks.map((lnk) => {
            const matchedService =
              lnk.targetType === 'service'
                ? db.services.find((s) => s.id === lnk.targetId)
                : undefined;
            const targetLabel =
              lnk.targetType === 'service'
                ? matchedService?.nameEn || lnk.targetId
                : lnk.targetType === 'screen'
                  ? db.customScreens.find((c) => c.id === lnk.targetId)?.nameEn ||
                    lnk.targetId
                  : lnk.targetType === 'scheme'
                    ? db.schemes.find((s) => s.id === lnk.targetId)?.nameEn ||
                      lnk.targetId
                    : lnk.targetType === 'job'
                      ? db.jobs.find((j) => j.id === lnk.targetId)?.titleEn ||
                        lnk.targetId
                      : db.notifications.find((n) => n.id === lnk.targetId)?.titleEn ||
                        lnk.targetId;
            return (
              <div
                key={lnk.id}
                className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900">
                      {lnk.titleEn} · {lnk.titleBn}
                    </p>
                    <p className="text-xs text-blue-700 break-all mt-0.5">{lnk.url}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Assigned Button: {lnk.targetType} ({targetLabel || 'Unassigned'}) ·{' '}
                      <span
                        className={
                          lnk.active ? 'text-emerald-700 font-semibold' : 'text-slate-400'
                        }
                      >
                        {lnk.active ? 'Active' : 'Inactive'}
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={async () => {
                        await api.updateDirectLink(lnk.id, { active: !lnk.active });
                        await onReload();
                      }}
                      className="min-h-[38px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold"
                    >
                      {lnk.active ? 'Deactivate' : 'Activate'}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(lnk)}
                      className="min-h-[38px] min-w-[38px] rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    {deletingId === lnk.id ? (
                      <button
                        type="button"
                        onClick={async () => {
                          await api.deleteDirectLink(lnk.id);
                          setDeletingId(null);
                          await onReload();
                        }}
                        className="min-h-[38px] px-3 rounded-xl bg-red-600 text-white text-xs font-semibold"
                      >
                        Confirm
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setDeletingId(lnk.id)}
                        className="min-h-[38px] min-w-[38px] rounded-xl bg-red-50 text-red-600 flex items-center justify-center"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
                <OfficialLinkAction
                  directUrl={lnk.url}
                  directLinkActive={lnk.active}
                  language="bn"
                  buttonType={matchedService?.buttonType}
                  buttonLabelEn={matchedService?.buttonLabelEn || lnk.titleEn}
                  buttonLabelBn={matchedService?.buttonLabelBn || lnk.titleBn}
                  labelEn={lnk.titleEn}
                  labelBn={lnk.titleBn}
                  previewOnly
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function SchemeFormView({
  editing,
  onSaved,
  onCancel,
}: {
  editing: GovScheme | null;
  onSaved: (saved: GovScheme) => void;
  onCancel: () => void;
}) {
  const [nameEn, setNameEn] = useState(editing?.nameEn || '');
  const [nameBn, setNameBn] = useState(editing?.nameBn || '');
  const [descriptionEn, setDescriptionEn] = useState(editing?.descriptionEn || '');
  const [descriptionBn, setDescriptionBn] = useState(editing?.descriptionBn || '');
  const [eligibilityEn, setEligibilityEn] = useState(editing?.eligibilityEn || '');
  const [eligibilityBn, setEligibilityBn] = useState(editing?.eligibilityBn || '');
  const [benefitsEn, setBenefitsEn] = useState(editing?.benefitsEn || '');
  const [benefitsBn, setBenefitsBn] = useState(editing?.benefitsBn || '');
  const [docsText, setDocsText] = useState(
    (editing?.requiredDocuments || []).join('\n')
  );
  const [procText, setProcText] = useState((editing?.procedure || []).join('\n'));
  const [lastDate, setLastDate] = useState(editing?.lastDate || '');
  const [officialLink, setOfficialLink] = useState(editing?.officialLink || '');
  const [published, setPublished] = useState(editing?.published ?? true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!nameEn.trim() && !nameBn.trim()) {
      setError('Scheme name is required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const payload = {
        nameEn: nameEn.trim(),
        nameBn: nameBn.trim(),
        descriptionEn: descriptionEn.trim(),
        descriptionBn: descriptionBn.trim(),
        eligibilityEn: eligibilityEn.trim(),
        eligibilityBn: eligibilityBn.trim(),
        benefitsEn: benefitsEn.trim(),
        benefitsBn: benefitsBn.trim(),
        requiredDocuments: linesToArray(docsText),
        procedure: linesToArray(procText),
        lastDate: lastDate.trim(),
        officialLink: officialLink.trim(),
        published,
      };
      const saved = editing
        ? await api.updateScheme(editing.id, payload)
        : await api.createScheme(payload);
      onSaved(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save scheme');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 space-y-4"
    >
      <div className="pb-3 border-b border-slate-100">
        <h2 className="text-base font-bold text-slate-900">
          {editing ? 'Edit Government Scheme' : 'Add Government Scheme'}
        </h2>
        <p className="text-xs text-slate-500">সরকারি প্রকল্প যোগ বা আপডেট করুন</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <input
          type="text"
          value={nameEn}
          onChange={(e) => setNameEn(e.target.value)}
          placeholder="Scheme Name (English)"
          className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
        />
        <input
          type="text"
          value={nameBn}
          onChange={(e) => setNameBn(e.target.value)}
          placeholder="Scheme Name (Bengali)"
          className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <textarea
          rows={3}
          value={descriptionEn}
          onChange={(e) => setDescriptionEn(e.target.value)}
          placeholder="Description (English)"
          className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
        />
        <textarea
          rows={3}
          value={descriptionBn}
          onChange={(e) => setDescriptionBn(e.target.value)}
          placeholder="Description (Bengali)"
          className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <input
          type="text"
          value={eligibilityEn}
          onChange={(e) => setEligibilityEn(e.target.value)}
          placeholder="Eligibility (English)"
          className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
        />
        <input
          type="text"
          value={eligibilityBn}
          onChange={(e) => setEligibilityBn(e.target.value)}
          placeholder="Eligibility (Bengali)"
          className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <input
          type="text"
          value={benefitsEn}
          onChange={(e) => setBenefitsEn(e.target.value)}
          placeholder="Benefits (English)"
          className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
        />
        <input
          type="text"
          value={benefitsBn}
          onChange={(e) => setBenefitsBn(e.target.value)}
          placeholder="Benefits (Bengali)"
          className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <textarea
          rows={3}
          value={docsText}
          onChange={(e) => setDocsText(e.target.value)}
          placeholder="Required Documents (one per line)"
          className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
        />
        <textarea
          rows={3}
          value={procText}
          onChange={(e) => setProcText(e.target.value)}
          placeholder="Application Procedure (one step per line)"
          className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <input
          type="text"
          value={lastDate}
          onChange={(e) => setLastDate(e.target.value)}
          placeholder="Last Date (if applicable)"
          className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
        />
        <input
          type="url"
          value={officialLink}
          onChange={(e) => setOfficialLink(e.target.value)}
          placeholder="Official Link (empty by default)"
          className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
        />
        <select
          value={published ? 'publish' : 'draft'}
          onChange={(e) => setPublished(e.target.value === 'publish')}
          className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
        >
          <option value="publish">Published</option>
          <option value="draft">Draft</option>
        </select>
      </div>

      {error && <p className="text-xs font-semibold text-red-600">{error}</p>}

      <div className="flex justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="min-h-[44px] px-4 rounded-xl border border-slate-200 text-xs font-semibold"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="min-h-[44px] px-5 rounded-xl bg-blue-700 text-white text-xs font-semibold flex items-center gap-2"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Saving...' : 'Save Scheme'}</span>
        </button>
      </div>
    </form>
  );
}

export function JobFormView({
  editing,
  onSaved,
  onCancel,
}: {
  editing: JobAlert | null;
  onSaved: (saved: JobAlert) => void;
  onCancel: () => void;
}) {
  const [titleEn, setTitleEn] = useState(editing?.titleEn || '');
  const [titleBn, setTitleBn] = useState(editing?.titleBn || '');
  const [department, setDepartment] = useState(editing?.department || '');
  const [vacancies, setVacancies] = useState(editing?.vacancies || '');
  const [eligibility, setEligibility] = useState(editing?.eligibility || '');
  const [ageLimit, setAgeLimit] = useState(editing?.ageLimit || '');
  const [qualification, setQualification] = useState(editing?.qualification || '');
  const [startDate, setStartDate] = useState(editing?.startDate || '');
  const [lastDate, setLastDate] = useState(editing?.lastDate || '');
  const [examDate, setExamDate] = useState(editing?.examDate || '');
  const [applicationFee, setApplicationFee] = useState(editing?.applicationFee || '');
  const [docsText, setDocsText] = useState(
    (editing?.requiredDocuments || []).join('\n')
  );
  const [detailsEn, setDetailsEn] = useState(editing?.detailsEn || '');
  const [detailsBn, setDetailsBn] = useState(editing?.detailsBn || '');
  const [importantNotice, setImportantNotice] = useState(
    editing?.importantNotice || ''
  );
  const [officialLink, setOfficialLink] = useState(editing?.officialLink || '');
  const [published, setPublished] = useState(editing?.published ?? true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!titleEn.trim() && !titleBn.trim()) {
      setError('Job title is required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const payload = {
        titleEn: titleEn.trim(),
        titleBn: titleBn.trim(),
        department: department.trim(),
        vacancies: vacancies.trim(),
        eligibility: eligibility.trim(),
        ageLimit: ageLimit.trim(),
        qualification: qualification.trim(),
        startDate: startDate.trim(),
        lastDate: lastDate.trim(),
        examDate: examDate.trim(),
        applicationFee: applicationFee.trim(),
        requiredDocuments: linesToArray(docsText),
        detailsEn: detailsEn.trim(),
        detailsBn: detailsBn.trim(),
        importantNotice: importantNotice.trim(),
        officialLink: officialLink.trim(),
        published,
      };
      const saved = editing
        ? await api.updateJob(editing.id, payload)
        : await api.createJob(payload);
      onSaved(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save job alert');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 space-y-4"
    >
      <div className="pb-3 border-b border-slate-100">
        <h2 className="text-base font-bold text-slate-900">
          {editing ? 'Edit Job Alert' : 'Add Job Alert'}
        </h2>
        <p className="text-xs text-slate-500">চাকরির বিজ্ঞপ্তি যোগ বা আপডেট করুন</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <input
          type="text"
          value={titleEn}
          onChange={(e) => setTitleEn(e.target.value)}
          placeholder="Job Name (English)"
          className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
        />
        <input
          type="text"
          value={titleBn}
          onChange={(e) => setTitleBn(e.target.value)}
          placeholder="Job Name (Bengali)"
          className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <input
          type="text"
          value={department}
          onChange={(e) => setDepartment(e.target.value)}
          placeholder="Department"
          className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
        />
        <input
          type="text"
          value={vacancies}
          onChange={(e) => setVacancies(e.target.value)}
          placeholder="Vacancy Details"
          className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <input
          type="text"
          value={qualification}
          onChange={(e) => setQualification(e.target.value)}
          placeholder="Qualification"
          className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
        />
        <input
          type="text"
          value={ageLimit}
          onChange={(e) => setAgeLimit(e.target.value)}
          placeholder="Age Limit"
          className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
        />
        <input
          type="text"
          value={applicationFee}
          onChange={(e) => setApplicationFee(e.target.value)}
          placeholder="Application Fee"
          className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <input
          type="text"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          placeholder="Application Start Date"
          className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
        />
        <input
          type="text"
          value={lastDate}
          onChange={(e) => setLastDate(e.target.value)}
          placeholder="Last Date"
          className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
        />
        <input
          type="text"
          value={examDate}
          onChange={(e) => setExamDate(e.target.value)}
          placeholder="Exam Date"
          className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
        />
      </div>

      <input
        type="text"
        value={eligibility}
        onChange={(e) => setEligibility(e.target.value)}
        placeholder="Eligibility"
        className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <textarea
          rows={3}
          value={detailsEn}
          onChange={(e) => setDetailsEn(e.target.value)}
          placeholder="Notification Details (English)"
          className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
        />
        <textarea
          rows={3}
          value={detailsBn}
          onChange={(e) => setDetailsBn(e.target.value)}
          placeholder="Notification Details (Bengali)"
          className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
        />
      </div>

      <textarea
        rows={3}
        value={docsText}
        onChange={(e) => setDocsText(e.target.value)}
        placeholder="Required Documents (one per line)"
        className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
      />

      <input
        type="text"
        value={importantNotice}
        onChange={(e) => setImportantNotice(e.target.value)}
        placeholder="Important Notice"
        className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <input
          type="url"
          value={officialLink}
          onChange={(e) => setOfficialLink(e.target.value)}
          placeholder="Official Link (empty by default)"
          className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
        />
        <select
          value={published ? 'publish' : 'draft'}
          onChange={(e) => setPublished(e.target.value === 'publish')}
          className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
        >
          <option value="publish">Published</option>
          <option value="draft">Draft</option>
        </select>
      </div>

      {error && <p className="text-xs font-semibold text-red-600">{error}</p>}

      <div className="flex justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="min-h-[44px] px-4 rounded-xl border border-slate-200 text-xs font-semibold"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="min-h-[44px] px-5 rounded-xl bg-blue-700 text-white text-xs font-semibold flex items-center gap-2"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Saving...' : 'Save Job Alert'}</span>
        </button>
      </div>
    </form>
  );
}

export function AdminSettingsView({
  settings,
  onSaved,
  onSynced,
}: {
  settings: AppSettings;
  onSaved: (s: AppSettings) => void;
  onSynced: () => Promise<void>;
}) {
  const [form, setForm] = useState<AppSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [copiedGas, setCopiedGas] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    setError('');
    try {
      const updated = await api.updateAppSettings(form);
      onSaved(updated);
      setMsg('App settings saved successfully.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleSync = async (mode: 'push' | 'pull') => {
    setSyncing(true);
    setMsg('');
    setError('');
    try {
      const res = await api.syncWithGoogleSheets(mode, form.gasWebAppUrl);
      await onSynced();
      setMsg(`Google Sheets ${mode} sync completed at ${res.syncedAt}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google Sheets sync failed');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="space-y-4">
      <form
        onSubmit={handleSave}
        className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 space-y-4"
      >
        <div className="pb-3 border-b border-slate-100">
          <h2 className="text-base font-bold text-slate-900">
            App Settings · অ্যাপ সেটিংস
          </h2>
          <p className="text-xs text-slate-500">
            Configure branding, language, maintenance mode, contact info, and backend sync
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              App Name
            </label>
            <input
              type="text"
              value={form.appName}
              onChange={(e) => setForm({ ...form, appName: e.target.value })}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Tagline (English)
            </label>
            <input
              type="text"
              value={form.taglineEn}
              onChange={(e) => setForm({ ...form, taglineEn: e.target.value })}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Tagline (Bengali)
            </label>
            <input
              type="text"
              value={form.taglineBn}
              onChange={(e) => setForm({ ...form, taglineBn: e.target.value })}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Default Language
            </label>
            <select
              value={form.defaultLanguage}
              onChange={(e) =>
                setForm({
                  ...form,
                  defaultLanguage: e.target.value === 'en' ? 'en' : 'bn',
                })
              }
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="bn">Bengali (Primary)</option>
              <option value="en">English (Secondary)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              App Version
            </label>
            <input
              type="text"
              value={form.appVersion}
              onChange={(e) => setForm({ ...form, appVersion: e.target.value })}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Maintenance Mode
            </label>
            <select
              value={form.maintenanceMode ? 'on' : 'off'}
              onChange={(e) =>
                setForm({ ...form, maintenanceMode: e.target.value === 'on' })
              }
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="off">Off (Live for Users)</option>
              <option value="on">On (Maintenance Screen)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Contact Email
            </label>
            <input
              type="email"
              value={form.contactEmail}
              onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Contact Phone
            </label>
            <input
              type="text"
              value={form.contactPhone}
              onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Helpline Hours
            </label>
            <input
              type="text"
              value={form.helplineHours}
              onChange={(e) => setForm({ ...form, helplineHours: e.target.value })}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              About App (English)
            </label>
            <textarea
              rows={3}
              value={form.aboutEn}
              onChange={(e) => setForm({ ...form, aboutEn: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              About App (Bengali)
            </label>
            <textarea
              rows={3}
              value={form.aboutBn}
              onChange={(e) => setForm({ ...form, aboutBn: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100 space-y-2">
          <label className="block text-xs font-semibold text-slate-700">
            Free Google Apps Script + Google Sheets Web App URL (Optional Dynamic Sync)
          </label>
          <input
            type="url"
            value={form.gasWebAppUrl}
            onChange={(e) => setForm({ ...form, gasWebAppUrl: e.target.value })}
            placeholder="https://script.google.com/macros/s/.../exec"
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
          {form.lastSyncedAt && (
            <p className="text-[11px] text-slate-500 tabular-nums">
              Last synced: {form.lastSyncedAt}
            </p>
          )}
        </div>

        {error && <p className="text-xs font-semibold text-red-600">{error}</p>}
        {msg && <p className="text-xs font-semibold text-emerald-700">{msg}</p>}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={syncing || !form.gasWebAppUrl}
              onClick={() => handleSync('push')}
              className="min-h-[42px] px-3.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 disabled:opacity-50 text-emerald-800 text-xs font-semibold flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Push to Sheets</span>
            </button>
            <button
              type="button"
              disabled={syncing || !form.gasWebAppUrl}
              onClick={() => handleSync('pull')}
              className="min-h-[42px] px-3.5 rounded-xl bg-blue-50 hover:bg-blue-100 disabled:opacity-50 text-blue-800 text-xs font-semibold flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Pull from Sheets</span>
            </button>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="min-h-[44px] px-5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold flex items-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save App Settings'}</span>
          </button>
        </div>
      </form>

      {/* Free Google Apps Script Code Template */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Google Sheets + Apps Script Free Backend Template
            </h3>
            <p className="text-xs text-slate-500">
              Deploy as a Web App on script.google.com and paste the /exec URL above
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(GAS_CODE_TEMPLATE);
              setCopiedGas(true);
              setTimeout(() => setCopiedGas(false), 2000);
            }}
            className="min-h-[38px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold flex items-center gap-1.5"
          >
            {copiedGas ? (
              <Check className="w-3.5 h-3.5 text-emerald-700" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>{copiedGas ? 'Copied' : 'Copy Code.gs'}</span>
          </button>
        </div>
        <pre className="p-3.5 rounded-2xl bg-slate-900 text-slate-100 text-[11px] overflow-x-auto leading-relaxed">
          {GAS_CODE_TEMPLATE}
        </pre>
      </div>
    </div>
  );
}

export function AdminNotificationSettingsView({
  settings,
  onSaved,
}: {
  settings: AppSettings;
  onSaved: (s: AppSettings) => void;
}) {
  const [pushEnabled, setPushEnabled] = useState(settings.pushNotificationsEnabled);
  const [soundEnabled, setSoundEnabled] = useState(settings.defaultNotificationSound);
  const [status, setStatus] = useState('');
  const supported = typeof window !== 'undefined' && 'Notification' in window;
  const [perm, setPerm] = useState(
    supported ? Notification.permission : 'unsupported'
  );

  const handleSave = async () => {
    const updated = await api.updateAppSettings({
      pushNotificationsEnabled: pushEnabled,
      defaultNotificationSound: soundEnabled,
    });
    onSaved(updated);
    setStatus('Notification settings saved.');
  };

  const handleTestBrowserPush = async () => {
    if (!supported) {
      setStatus('Web Notifications are not supported in this browser.');
      return;
    }
    const res = await Notification.requestPermission();
    setPerm(res);
    if (res === 'granted') {
      new Notification('Digital Sathi Test Alert', {
        body: 'Browser push alerts are active for this session.',
      });
      setStatus('Test notification dispatched to this browser.');
    } else {
      setStatus('Notification permission is not granted in this browser.');
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 space-y-5">
      <div className="pb-3 border-b border-slate-100">
        <h2 className="text-base font-bold text-slate-900">
          Notification Settings · নোটিফিকেশন সেটিংস
        </h2>
        <p className="text-xs text-slate-500">
          Configure push readiness and alert preferences
        </p>
      </div>

      <div className="space-y-3">
        <label className="flex items-center justify-between gap-3 p-3.5 rounded-2xl border border-slate-200 cursor-pointer">
          <div>
            <p className="text-sm font-semibold text-slate-900">
              Trigger Browser Push on Publish (when user grants permission)
            </p>
            <p className="text-xs text-slate-500">
              Current browser permission: {perm}
            </p>
          </div>
          <input
            type="checkbox"
            checked={pushEnabled}
            onChange={(e) => setPushEnabled(e.target.checked)}
            className="w-5 h-5 accent-blue-700"
          />
        </label>

        <label className="flex items-center justify-between gap-3 p-3.5 rounded-2xl border border-slate-200 cursor-pointer">
          <div>
            <p className="text-sm font-semibold text-slate-900">
              Default Notification Sound Preference
            </p>
            <p className="text-xs text-slate-500">ডিফল্ট নোটিফিকেশন সাউন্ড</p>
          </div>
          <input
            type="checkbox"
            checked={soundEnabled}
            onChange={(e) => setSoundEnabled(e.target.checked)}
            className="w-5 h-5 accent-blue-700"
          />
        </label>
      </div>

      <div className="rounded-2xl bg-blue-50 border border-blue-100 p-4 text-xs text-blue-950 space-y-1.5 leading-relaxed">
        <p className="font-bold">Push Notification Setup Notes</p>
        <p>
          Active-session browser alerts use the standard Web Notifications API when
          users grant permission in Settings. For background push delivery when the
          app is closed on Android/Web, connect a free Firebase Cloud Messaging (FCM)
          or Web Push VAPID service worker key.
        </p>
      </div>

      {status && (
        <p className="text-xs font-semibold text-emerald-700">{status}</p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleTestBrowserPush}
          className="min-h-[42px] px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-800"
        >
          Test Browser Notification
        </button>
        <button
          type="button"
          onClick={handleSave}
          className="min-h-[44px] px-5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
        >
          Save Notification Settings
        </button>
      </div>
    </div>
  );
}
