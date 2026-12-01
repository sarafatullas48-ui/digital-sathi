import {
  Camera,
  Download,
  Edit3,
  Eye,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  Lock,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Unlock,
  Upload,
} from 'lucide-react';
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { LOCKER_ILLUST_URL, ScreenHeader } from '../components/SharedUI.tsx';
import { LOCKER_CATEGORIES } from '../data/seedData.ts';
import type { Language, LockerCategoryId, LockerDocument } from '../types.ts';
import { fetchCustomerDocumentBlob } from '../utils/api.ts';
import { hashPin } from '../utils/lockerDb.ts';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export async function triggerDocDownload(doc: LockerDocument) {
  let href = doc.dataUrl || '';
  let revokeAfter = false;
  if (!href) {
    const blob = await fetchCustomerDocumentBlob(doc.id);
    href = URL.createObjectURL(blob);
    revokeAfter = true;
  }
  const link = document.createElement('a');
  link.href = href;
  const ext = doc.mimeType === 'application/pdf' ? '.pdf' : doc.mimeType.includes('png') ? '.png' : '.jpg';
  const cleanName = doc.name.replace(/[^\w\s.-]/g, '_');
  link.download = cleanName.toLowerCase().endsWith(ext) ? cleanName : `${cleanName}${ext}`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  if (revokeAfter) {
    setTimeout(() => URL.revokeObjectURL(href), 2000);
  }
}

export function DigitalLockerScreen({
  docs,
  pinHash,
  isUnlocked,
  language,
  unreadCount,
  onBellClick,
  onUnlock,
  onLockNow,
  onOpenUpload,
  onViewDoc,
  onRenameDoc,
  onDeleteDoc,
  onOpenPrivacySettings,
}: {
  docs: LockerDocument[];
  pinHash: string | null;
  isUnlocked: boolean;
  language: Language;
  unreadCount: number;
  onBellClick: () => void;
  onUnlock: () => void;
  onLockNow: () => void;
  onOpenUpload: (defaultCategory?: LockerCategoryId) => void;
  onViewDoc: (doc: LockerDocument) => void;
  onRenameDoc: (id: string, newName: string) => Promise<void>;
  onDeleteDoc: (id: string) => Promise<void>;
  onOpenPrivacySettings: () => void;
}) {
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | LockerCategoryId>('all');
  const [renamingDoc, setRenamingDoc] = useState<LockerDocument | null>(null);
  const [renameText, setRenameText] = useState('');
  const [deletingDoc, setDeletingDoc] = useState<LockerDocument | null>(null);

  const handlePinSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!pinHash) return;
    const h = await hashPin(pinInput.trim());
    if (h === pinHash) {
      setPinError('');
      setPinInput('');
      onUnlock();
    } else {
      setPinError(
        language === 'bn'
          ? 'ভুল পিন। অনুগ্রহ করে আবার চেষ্টা করুন।'
          : 'Incorrect PIN. Please try again.'
      );
    }
  };

  if (pinHash && !isUnlocked) {
    return (
      <div className="min-h-screen bg-slate-50 pb-24">
        <ScreenHeader
          titleEn="My Documents"
          titleBn="আমার নথিপত্র"
          showBell
          unreadCount={unreadCount}
          onBellClick={onBellClick}
        />

        <main className="max-w-md mx-auto px-4 py-10">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 text-center space-y-5 shadow-xs">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center">
              <Lock className="w-8 h-8" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Digital Locker Locked
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                নথিপত্র দেখতে আপনার ৪ সংখ্যার গোপন পিন দিন
              </p>
            </div>

            <form onSubmit={handlePinSubmit} className="space-y-4">
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={pinInput}
                onChange={(e) => {
                  setPinInput(e.target.value.replace(/\D/g, ''));
                  setPinError('');
                }}
                placeholder="Enter PIN / পিন লিখুন"
                className="w-full min-h-[48px] px-4 py-3 text-center tracking-[0.4em] text-lg font-bold rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              {pinError && (
                <p className="text-xs font-semibold text-red-600">{pinError}</p>
              )}
              <button
                type="submit"
                className="w-full min-h-[48px] rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Unlock className="w-4 h-4" />
                <span>Unlock Locker / লকার খুলুন</span>
              </button>
            </form>
          </div>
        </main>
      </div>
    );
  }

  const q = query.trim().toLowerCase();
  const filteredDocs = docs.filter((d) => {
    const matchesCat = selectedCategory === 'all' || d.category === selectedCategory;
    const matchesQ = !q || d.name.toLowerCase().includes(q);
    return matchesCat && matchesQ;
  });

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      <ScreenHeader
        titleEn="My Documents"
        titleBn="আমার নথিপত্র"
        showBell
        unreadCount={unreadCount}
        onBellClick={onBellClick}
        rightAction={
          pinHash ? (
            <button
              type="button"
              onClick={onLockNow}
              aria-label="Lock Locker"
              className="min-h-[40px] px-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-semibold flex items-center gap-1.5"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Lock</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenPrivacySettings}
              aria-label="Set PIN Lock"
              className="min-h-[40px] px-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-semibold flex items-center gap-1.5"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>PIN</span>
            </button>
          )
        }
      />

      <main className="max-w-4xl mx-auto px-4 py-4 space-y-4">
        {/* Local Storage Security Banner */}
        <div className="bg-white rounded-3xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-12 rounded-2xl overflow-hidden bg-blue-50 border border-blue-100 shrink-0 hidden sm:flex items-center justify-center">
              <img
                src={LOCKER_ILLUST_URL}
                alt="Digital Locker"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Account-Synced Secure Locker</span>
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                আপনার নথি আপনার অ্যাকাউন্টে নিরাপদে সংরক্ষিত থাকে — অন্য ডিভাইস থেকেও পাওয়া যাবে।
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              onOpenUpload(selectedCategory === 'all' ? 'aadhaar' : selectedCategory)
            }
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-semibold text-xs flex items-center justify-center gap-2 shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Upload Document · আপলোড</span>
          </button>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search saved documents / নথি খুঁজুন..."
            className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-2xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        {/* Folder Filter */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              selectedCategory === 'all'
                ? 'bg-blue-700 text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            All ({docs.length})
          </button>
          {LOCKER_CATEGORIES.map((cat) => {
            const count = docs.filter((d) => d.category === cat.id).length;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  selectedCategory === cat.id
                    ? 'bg-blue-700 text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {language === 'bn' ? cat.nameBn : cat.nameEn} ({count})
              </button>
            );
          })}
        </div>

        {/* Documents List */}
        {filteredDocs.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-3">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <FolderOpen className="w-7 h-7" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                No documents in this folder
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                PDF, JPG বা PNG ফাইল বা ক্যামেরা দিয়ে ছবি তুলে এখানে নিরাপদে সংরক্ষণ করুন।
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                onOpenUpload(selectedCategory === 'all' ? 'aadhaar' : selectedCategory)
              }
              className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>Add First Document</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredDocs.map((doc) => {
              const catInfo = LOCKER_CATEGORIES.find((c) => c.id === doc.category);
              const isPdf = doc.mimeType === 'application/pdf';
              return (
                <div
                  key={doc.id}
                  className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                        isPdf
                          ? 'bg-orange-50 text-orange-600'
                          : 'bg-blue-50 text-blue-700'
                      }`}
                    >
                      {isPdf ? (
                        <FileText className="w-5 h-5" />
                      ) : (
                        <ImageIcon className="w-5 h-5" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {doc.name}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                        {catInfo ? `${catInfo.nameEn} · ${catInfo.nameBn}` : doc.category}{' '}
                        · {formatBytes(doc.size)}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                        {doc.createdAt.slice(0, 10)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => onViewDoc(doc)}
                      className="flex-1 min-h-[40px] px-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>View</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void triggerDocDownload(doc)}
                      className="flex-1 min-h-[40px] px-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRenamingDoc(doc);
                        setRenameText(doc.name);
                      }}
                      aria-label="Rename document"
                      className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingDoc(doc)}
                      aria-label="Delete document"
                      className="min-h-[40px] min-w-[40px] rounded-xl bg-red-50 hover:bg-red-100 text-red-600 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Rename Modal */}
      {renamingDoc && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white rounded-3xl p-6 space-y-4 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">
              Rename Document · নাম পরিবর্তন
            </h3>
            <input
              type="text"
              value={renameText}
              onChange={(e) => setRenameText(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setRenamingDoc(null)}
                className="min-h-[42px] px-4 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (renameText.trim()) {
                    await onRenameDoc(renamingDoc.id, renameText.trim());
                  }
                  setRenamingDoc(null);
                }}
                className="min-h-[42px] px-4 rounded-xl bg-blue-700 text-white text-xs font-semibold"
              >
                Save Name
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingDoc && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white rounded-3xl p-6 space-y-4 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">
              Delete Document? · নথি মুছবেন?
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              &ldquo;{deletingDoc.name}&rdquo; will be permanently deleted from your
              account storage.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingDoc(null)}
                className="min-h-[42px] px-4 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await onDeleteDoc(deletingDoc.id);
                  setDeletingDoc(null);
                }}
                className="min-h-[42px] px-4 rounded-xl bg-red-600 text-white text-xs font-semibold"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function DocumentUploadScreen({
  defaultCategory = 'aadhaar',
  onBack,
  onSaveDocument,
}: {
  defaultCategory?: LockerCategoryId;
  onBack: () => void;
  onSaveDocument: (doc: LockerDocument) => Promise<void>;
}) {
  const [category, setCategory] = useState<LockerCategoryId>(defaultCategory);
  const [docName, setDocName] = useState('');
  const [fileData, setFileData] = useState<{
    mimeType: string;
    size: number;
    dataUrl: string;
    originalName: string;
  } | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
    if (!allowedTypes.includes(file.type)) {
      setError('Only PDF, JPG, JPEG, and PNG files are supported.');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setError('File size must be under 15 MB.');
      return;
    }

    setError('');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFileData({
          mimeType: file.type,
          size: file.size,
          dataUrl: reader.result,
          originalName: file.name,
        });
        if (!docName.trim()) {
          setDocName(file.name.replace(/\.[^/.]+$/, ''));
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!fileData) {
      setError('Please select a file or capture a photo first.');
      return;
    }
    if (!docName.trim()) {
      setError('Please enter a document title.');
      return;
    }
    setSaving(true);
    try {
      const nowIso = new Date().toISOString();
      await onSaveDocument({
        id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: docName.trim(),
        category,
        mimeType: fileData.mimeType,
        size: fileData.size,
        dataUrl: fileData.dataUrl,
        createdAt: nowIso,
        updatedAt: nowIso,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save document.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      <ScreenHeader
        titleEn="Upload Document"
        titleBn="নথি আপলোড করুন"
        onBack={onBack}
      />

      <main className="max-w-2xl mx-auto px-4 py-5">
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 space-y-5"
        >
          <div>
            <label
              htmlFor="doc-folder"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Document Folder / নথির বিভাগ
            </label>
            <select
              id="doc-folder"
              value={category}
              onChange={(e) => setCategory(e.target.value as LockerCategoryId)}
              className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {LOCKER_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nameEn} — {c.nameBn}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="doc-name"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Document Name / নথির নাম
            </label>
            <input
              id="doc-name"
              type="text"
              value={docName}
              onChange={(e) => setDocName(e.target.value)}
              placeholder="e.g. My Aadhaar Card / আমার আধার কার্ড"
              className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="min-h-[96px] rounded-2xl border-2 border-dashed border-blue-200 bg-blue-50/40 hover:bg-blue-50 p-4 flex flex-col items-center justify-center text-center gap-1.5 cursor-pointer transition-colors">
              <Upload className="w-6 h-6 text-blue-700" />
              <span className="text-xs font-bold text-blue-900">
                Select PDF / Image
              </span>
              <span className="text-[11px] text-slate-500">
                PDF, JPG, JPEG, PNG
              </span>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>

            <label className="min-h-[96px] rounded-2xl border-2 border-dashed border-emerald-200 bg-emerald-50/40 hover:bg-emerald-50 p-4 flex flex-col items-center justify-center text-center gap-1.5 cursor-pointer transition-colors">
              <Camera className="w-6 h-6 text-emerald-700" />
              <span className="text-xs font-bold text-emerald-900">
                Capture Photo
              </span>
              <span className="text-[11px] text-slate-500">
                ক্যামেরা দিয়ে ছবি তুলুন
              </span>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
          </div>

          {fileData && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-bold text-emerald-950 truncate">
                  Ready: {fileData.originalName}
                </p>
                <p className="text-[11px] text-emerald-700 tabular-nums">
                  {fileData.mimeType} · {formatBytes(fileData.size)}
                </p>
              </div>
              {fileData.mimeType.startsWith('image/') && (
                <img
                  src={fileData.dataUrl}
                  alt="Preview"
                  className="w-12 h-12 rounded-xl object-cover border border-emerald-200 shrink-0"
                />
              )}
            </div>
          )}

          {error && (
            <p className="text-xs font-semibold text-red-600" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full min-h-[48px] rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>
              {saving
                ? 'Uploading securely...'
                : 'Save Securely to Account / অ্যাকাউন্টে সংরক্ষণ করুন'}
            </span>
          </button>
        </form>
      </main>
    </div>
  );
}

export function DocumentViewerScreen({
  doc,
  onBack,
  onRenameDoc,
  onDeleteDoc,
}: {
  doc: LockerDocument;
  onBack: () => void;
  onRenameDoc: (id: string, newName: string) => Promise<void>;
  onDeleteDoc: (id: string) => Promise<void>;
}) {
  const [renaming, setRenaming] = useState(false);
  const [nameInput, setNameInput] = useState(doc.name);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [fileUrl, setFileUrl] = useState<string>(doc.dataUrl || '');
  const [loadingFile, setLoadingFile] = useState<boolean>(!doc.dataUrl);
  const [fileError, setFileError] = useState<string>('');
  const isPdf = doc.mimeType === 'application/pdf';
  const catInfo = LOCKER_CATEGORIES.find((c) => c.id === doc.category);

  useEffect(() => {
    if (doc.dataUrl) {
      setFileUrl(doc.dataUrl);
      setLoadingFile(false);
      return;
    }
    let active = true;
    let createdObjectUrl = '';
    setLoadingFile(true);
    setFileError('');
    fetchCustomerDocumentBlob(doc.id)
      .then((blob) => {
        if (!active) return;
        createdObjectUrl = URL.createObjectURL(blob);
        setFileUrl(createdObjectUrl);
      })
      .catch((err) => {
        if (!active) return;
        setFileError(err instanceof Error ? err.message : 'Failed to load document');
      })
      .finally(() => {
        if (active) setLoadingFile(false);
      });

    return () => {
      active = false;
      if (createdObjectUrl) {
        URL.revokeObjectURL(createdObjectUrl);
      }
    };
  }, [doc.id, doc.dataUrl]);

  return (
    <div className="min-h-screen bg-slate-900 text-white pb-24 flex flex-col">
      <ScreenHeader
        titleEn={doc.name}
        titleBn={catInfo ? catInfo.nameBn : 'নথি দর্শন'}
        onBack={onBack}
        rightAction={
          <button
            type="button"
            onClick={() => void triggerDocDownload(doc)}
            aria-label="Download Document"
            className="min-h-[40px] px-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-semibold flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            <span>Download</span>
          </button>
        }
      />

      <main className="flex-1 max-w-4xl w-full mx-auto p-4 flex flex-col gap-4">
        <div className="flex-1 bg-slate-800 rounded-3xl border border-slate-700 overflow-hidden flex items-center justify-center min-h-[380px] p-2">
          {loadingFile ? (
            <div className="text-center space-y-2">
              <div className="w-8 h-8 mx-auto rounded-full border-3 border-blue-400 border-t-transparent animate-spin" />
              <p className="text-xs text-slate-300">Loading document...</p>
            </div>
          ) : fileError ? (
            <p className="text-xs text-red-300 px-4 text-center">{fileError}</p>
          ) : isPdf ? (
            <iframe
              src={fileUrl}
              title={doc.name}
              className="w-full h-[65vh] rounded-2xl bg-white"
            />
          ) : (
            <img
              src={fileUrl}
              alt={doc.name}
              className="max-w-full max-h-[70vh] object-contain rounded-2xl"
            />
          )}
        </div>

        <div className="bg-slate-800 rounded-2xl border border-slate-700 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-300 tabular-nums">
            <p className="font-semibold text-white">{doc.name}</p>
            <p className="text-slate-400 mt-0.5">
              {catInfo ? `${catInfo.nameEn} · ${catInfo.nameBn}` : doc.category} ·{' '}
              {formatBytes(doc.size)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setNameInput(doc.name);
                setRenaming(true);
              }}
              className="min-h-[40px] px-3 rounded-xl bg-slate-700 hover:bg-slate-600 text-xs font-semibold flex items-center gap-1.5"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Rename</span>
            </button>
            <button
              type="button"
              onClick={() => void triggerDocDownload(doc)}
              className="min-h-[40px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download</span>
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="min-h-[40px] px-3 rounded-xl bg-red-600/90 hover:bg-red-600 text-xs font-semibold flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete</span>
            </button>
          </div>
        </div>
      </main>

      {renaming && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 text-slate-900">
          <div className="w-full max-w-sm bg-white rounded-3xl p-6 space-y-4">
            <h3 className="text-base font-bold">Rename Document</h3>
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRenaming(false)}
                className="min-h-[40px] px-4 rounded-xl border border-slate-200 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (nameInput.trim()) {
                    await onRenameDoc(doc.id, nameInput.trim());
                  }
                  setRenaming(false);
                }}
                className="min-h-[40px] px-4 rounded-xl bg-blue-700 text-white text-xs font-semibold"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmDelete && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 text-slate-900">
          <div className="w-full max-w-sm bg-white rounded-3xl p-6 space-y-4">
            <h3 className="text-base font-bold">Delete Document?</h3>
            <p className="text-xs text-slate-600">
              Remove &ldquo;{doc.name}&rdquo; permanently from your account?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="min-h-[40px] px-4 rounded-xl border border-slate-200 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await onDeleteDoc(doc.id);
                  setConfirmDelete(false);
                  onBack();
                }}
                className="min-h-[40px] px-4 rounded-xl bg-red-600 text-white text-xs font-semibold"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
