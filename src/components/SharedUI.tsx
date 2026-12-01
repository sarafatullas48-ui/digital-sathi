import {
  ArrowLeft,
  Bell,
  CreditCard,
  Download,
  Edit3,
  ExternalLink,
  FolderLock,
  Globe,
  Home as HomeIcon,
  Layers,
  Lock,
  LogIn,
  Search,
  Send,
  ShieldCheck,
  Upload,
  User,
  UserPlus,
} from 'lucide-react';
import { useRef, useState, type ReactNode } from 'react';
import type {
  DirectLink,
  Language,
  MainTab,
  ServiceButtonType,
} from '../types.ts';
import { resolveActionButtonDisplay } from '../utils/actionButtons.ts';
import { trackCustomerLinkLaunch } from '../utils/api.ts';
import { isValidSafeHttpUrl } from './InAppBrowserScreen.tsx';

export const LOGO_URL = '/src/assets/images/digital_sathi_logo_1796135065470.jpg';
export const HOME_ILLUST_URL = '/src/assets/images/home_center_illustration_1796135066837.jpg';
export const LOCKER_ILLUST_URL = '/src/assets/images/digital_locker_illustration_1796135067001.jpg';
export const SERVICES_ILLUST_URL = '/src/assets/images/services_illustration_1796135066818.jpg';

export function AppLogo({
  size = 'md',
  className = '',
}: {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}) {
  const dim =
    size === 'sm'
      ? 'w-9 h-9'
      : size === 'md'
        ? 'w-12 h-12'
        : size === 'lg'
          ? 'w-20 h-20'
          : 'w-24 h-24';

  return (
    <div
      className={`${dim} rounded-2xl bg-white border border-blue-100 shadow-sm overflow-hidden flex items-center justify-center shrink-0 ${className}`}
    >
      <img
        src={LOGO_URL}
        alt="Digital Sathi Logo"
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover"
        onError={(e) => {
          (e.currentTarget as HTMLImageElement).style.display = 'none';
        }}
      />
    </div>
  );
}

export function ScreenHeader({
  titleEn,
  titleBn,
  onBack,
  rightAction,
  showBell = false,
  unreadCount = 0,
  onBellClick,
}: {
  titleEn: string;
  titleBn: string;
  onBack?: () => void;
  rightAction?: ReactNode;
  showBell?: boolean;
  unreadCount?: number;
  onBellClick?: () => void;
}) {
  return (
    <header className="sticky top-0 z-30 bg-blue-700 text-white shadow-sm">
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              aria-label="Back"
              className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center rounded-xl hover:bg-blue-600 active:bg-blue-800 transition-colors focus-visible:outline-2 focus-visible:outline-white"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          ) : (
            <AppLogo size="sm" className="border-blue-500" />
          )}
          <div className="min-w-0 leading-tight">
            <h1 className="text-[15px] font-semibold tracking-tight truncate">
              {titleEn}
            </h1>
            <p className="text-[11px] text-blue-100 truncate">{titleBn}</p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {rightAction}
          {showBell && onBellClick && (
            <button
              type="button"
              onClick={onBellClick}
              aria-label="Notifications"
              className="relative min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-blue-600 active:bg-blue-800 transition-colors focus-visible:outline-2 focus-visible:outline-white"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-2 right-2 min-w-[18px] h-[18px] px-1 rounded-full bg-orange-500 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

export function BottomNav({
  activeTab,
  onSelect,
}: {
  activeTab: MainTab;
  onSelect: (tab: MainTab) => void;
}) {
  const items: {
    id: MainTab;
    en: string;
    bn: string;
    Icon: typeof HomeIcon;
  }[] = [
    { id: 'home', en: 'Home', bn: 'বাড়ি', Icon: HomeIcon },
    { id: 'services', en: 'Service', bn: 'পরিষেবা', Icon: Layers },
    { id: 'locker', en: 'Documents', bn: 'নথিপত্র', Icon: FolderLock },
    { id: 'profile', en: 'Me', bn: 'আমার অ্যাকাউন্ট', Icon: User },
  ];

  return (
    <nav
      aria-label="Primary Navigation"
      className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
    >
      <div className="max-w-5xl mx-auto grid grid-cols-4 h-16">
        {items.map(({ id, en, bn, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelect(id)}
              className={`flex flex-col items-center justify-center gap-0.5 px-1 transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 ${
                active ? 'text-blue-700' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <div
                className={`px-3 py-1 rounded-xl transition-colors ${
                  active ? 'bg-blue-50 text-blue-700' : ''
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.9} />
              </div>
              <span className="text-[10px] font-semibold leading-none whitespace-nowrap">
                {en} <span className="font-normal">· {bn}</span>
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

export function sanitizeExternalUrl(url: string | undefined): string {
  return isValidSafeHttpUrl(url);
}

export function ActionButtonIcon({
  buttonType = 'apply',
  className = 'w-4 h-4',
}: {
  buttonType?: ServiceButtonType;
  className?: string;
}) {
  switch (buttonType) {
    case 'download':
      return <Download className={className} aria-hidden="true" />;
    case 'correction':
      return <Edit3 className={className} aria-hidden="true" />;
    case 'view_status':
      return <Search className={className} aria-hidden="true" />;
    case 'official_link':
      return <Globe className={className} aria-hidden="true" />;
    case 'registration':
      return <UserPlus className={className} aria-hidden="true" />;
    case 'login':
      return <LogIn className={className} aria-hidden="true" />;
    case 'pay_fee':
      return <CreditCard className={className} aria-hidden="true" />;
    case 'upload_document':
      return <Upload className={className} aria-hidden="true" />;
    case 'apply':
      return <Send className={className} aria-hidden="true" />;
    case 'custom':
    default:
      return <ExternalLink className={className} aria-hidden="true" />;
  }
}

function getDisplayHostname(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

export function OfficialLinkAction({
  directUrl,
  directLinkActive = true,
  directUpdatedAt,
  assignedLinks = [],
  language,
  buttonType,
  buttonLabelEn,
  buttonLabelBn,
  labelEn,
  labelBn,
  sourceType,
  sourceId,
  sourceTitleEn,
  sourceTitleBn,
  previewOnly = false,
}: {
  directUrl?: string;
  directLinkActive?: boolean;
  directUpdatedAt?: string;
  assignedLinks?: DirectLink[];
  language: Language;
  buttonType?: ServiceButtonType;
  buttonLabelEn?: string;
  buttonLabelBn?: string;
  labelEn?: string;
  labelBn?: string;
  sourceType?: DirectLink['targetType'];
  sourceId?: string;
  sourceTitleEn?: string;
  sourceTitleBn?: string;
  useInAppBrowser?: boolean;
  previewOnly?: boolean;
}) {
  const clickLockRef = useRef(false);

  const activeAssigned = [...assignedLinks]
    .filter((l) => l.active && sanitizeExternalUrl(l.url))
    .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''))[0];

  const rawDirectValid = sanitizeExternalUrl(directUrl);
  const directValid = directLinkActive ? rawDirectValid : '';
  const assignedValid = sanitizeExternalUrl(activeAssigned?.url);

  // Prefer whichever URL was updated more recently (Service/Item vs Direct Link Management)
  let validUrl = '';
  let resolvedByAssigned = false;
  if (directValid && assignedValid) {
    if (
      activeAssigned?.updatedAt &&
      (!directUpdatedAt || activeAssigned.updatedAt > directUpdatedAt)
    ) {
      validUrl = assignedValid;
      resolvedByAssigned = true;
    } else {
      validUrl = directValid;
    }
  } else if (
    assignedValid &&
    (!rawDirectValid ||
      (activeAssigned?.updatedAt &&
        directUpdatedAt &&
        activeAssigned.updatedAt > directUpdatedAt))
  ) {
    validUrl = assignedValid;
    resolvedByAssigned = true;
  } else {
    validUrl = directValid;
  }

  const resolved = buttonType
    ? resolveActionButtonDisplay({
        buttonType,
        buttonLabelEn: buttonLabelEn || labelEn,
        buttonLabelBn: buttonLabelBn || labelBn,
      })
    : null;

  const fallbackEn = labelEn || 'Apply Now';
  const fallbackBn = labelBn || 'এখনই আবেদন করুন';
  const displayLabel = resolved
    ? resolved.combined
    : resolvedByAssigned && activeAssigned
      ? language === 'bn'
        ? activeAssigned.titleBn || fallbackBn
        : activeAssigned.titleEn || fallbackEn
      : fallbackEn === fallbackBn
        ? fallbackEn
        : `${fallbackEn} / ${fallbackBn}`;

  const isDisabledByAdmin = Boolean(rawDirectValid) && !directLinkActive && !validUrl;

  if (!validUrl) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
        <div className="flex items-start gap-2.5 text-slate-600">
          <Lock className="w-4 h-4 mt-0.5 text-slate-400 shrink-0" />
          <div className="text-xs leading-relaxed">
            <p className="font-semibold text-slate-700">
              {isDisabledByAdmin
                ? 'Official Link Not Available (Disabled by Admin)'
                : 'Official Link Not Available'}
            </p>
            <p className="text-slate-500">
              {isDisabledByAdmin
                ? 'অ্যাডমিন দ্বারা এই বোতামটি বর্তমানে নিষ্ক্রিয় করা হয়েছে'
                : 'অফিসিয়াল লিংক উপলব্ধ নয়'}
            </p>
          </div>
        </div>
        <button
          type="button"
          disabled
          className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-200 text-slate-500 font-semibold text-sm flex items-center justify-center gap-2 cursor-not-allowed"
        >
          <ActionButtonIcon buttonType={buttonType} className="w-4 h-4" />
          <span>Official Link Not Available</span>
        </button>
      </div>
    );
  }

  const host = getDisplayHostname(validUrl);
  const isHttps = validUrl.startsWith('https://');

  const handleDirectRedirect = () => {
    if (previewOnly || clickLockRef.current) return;
    clickLockRef.current = true;
    setTimeout(() => {
      clickLockRef.current = false;
    }, 800);

    trackCustomerLinkLaunch({
      serviceId: sourceId,
      sourceType: sourceType || 'service',
      titleEn:
        sourceTitleEn ||
        (resolvedByAssigned ? activeAssigned?.titleEn : '') ||
        fallbackEn,
      titleBn:
        sourceTitleBn ||
        (resolvedByAssigned ? activeAssigned?.titleBn : '') ||
        fallbackBn,
      officialUrl: validUrl,
    });

    window.location.assign(validUrl);
  };

  return (
    <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4 space-y-2.5">
      {resolvedByAssigned && activeAssigned && (
        <div>
          <p className="text-sm font-semibold text-blue-950">
            {activeAssigned.titleEn} · {activeAssigned.titleBn}
          </p>
          {activeAssigned.description && (
            <p className="text-xs text-blue-800 mt-0.5">{activeAssigned.description}</p>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={handleDirectRedirect}
        className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 active:scale-[0.99] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
      >
        <ActionButtonIcon buttonType={buttonType} className="w-4 h-4 shrink-0" />
        <span>{displayLabel}</span>
      </button>

      <div className="flex items-center gap-1.5 text-[11px] text-slate-600 px-0.5 truncate">
        {isHttps ? (
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
        ) : (
          <Globe className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        )}
        <span className="truncate">
          Official Website:{' '}
          <strong className="text-slate-800">{host}</strong>
        </span>
      </div>
    </div>
  );
}

export function ToastBanner({
  message,
  type = 'success',
  onClose,
}: {
  message: string;
  type?: 'success' | 'error';
  onClose: () => void;
}) {
  if (!message) return null;
  return (
    <div
      role="status"
      className={`fixed top-16 left-4 right-4 max-w-md mx-auto z-50 rounded-2xl px-4 py-3 shadow-lg border text-sm font-medium flex items-center justify-between gap-3 ${
        type === 'error'
          ? 'bg-red-50 border-red-200 text-red-900'
          : 'bg-emerald-50 border-emerald-200 text-emerald-900'
      }`}
    >
      <span>{message}</span>
      <button
        type="button"
        onClick={onClose}
        className="text-xs font-semibold px-2 py-1 rounded-lg hover:bg-black/5"
      >
        OK
      </button>
    </div>
  );
}
