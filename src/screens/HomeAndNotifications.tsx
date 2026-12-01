import {
  AlertTriangle,
  Bell,
  Calendar,
  CheckCheck,
  ChevronRight,
  Megaphone,
} from 'lucide-react';
import { useState } from 'react';
import {
  AppLogo,
  HOME_ILLUST_URL,
  OfficialLinkAction,
  ScreenHeader,
} from '../components/SharedUI.tsx';
import type { AppNotification, AppSettings, DirectLink, Language } from '../types.ts';

export function HomeScreen({
  settings,
  notifications,
  readIds,
  language,
  onOpenNotificationCenter,
  onOpenNotification,
}: {
  settings: AppSettings;
  notifications: AppNotification[];
  readIds: string[];
  language: Language;
  onOpenNotificationCenter: () => void;
  onOpenNotification: (notification: AppNotification) => void;
}) {
  const unreadCount = notifications.filter((n) => !readIds.includes(n.id)).length;

  return (
    <div className="min-h-screen bg-white pb-24 flex flex-col">
      {/* Minimal Top Bar: App Name + Notification Bell Only */}
      <header className="sticky top-0 z-30 bg-blue-700 text-white shadow-sm">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <AppLogo size="sm" className="border-blue-500" />
            <div className="min-w-0 leading-tight">
              <h1 className="text-base font-bold tracking-tight truncate">
                {settings.appName || 'Digital Sathi'}
              </h1>
              <p className="text-[11px] text-blue-100 truncate">
                {settings.taglineBn}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenNotificationCenter}
            aria-label="Open Notification Center"
            className="relative min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-blue-600 active:bg-blue-800 transition-colors focus-visible:outline-2 focus-visible:outline-white"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-2 right-2 min-w-[18px] h-[18px] px-1 rounded-full bg-orange-500 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* Clean Minimal Center Canvas */}
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 pt-8 pb-6 flex flex-col items-center">
        <div className="w-full flex flex-col items-center text-center py-6">
          <div className="w-full max-w-[290px] sm:max-w-[340px] rounded-3xl overflow-hidden bg-blue-50/40 border border-blue-100/70 p-2">
            <img
              src={HOME_ILLUST_URL}
              alt="Digital Sathi Illustration"
              referrerPolicy="no-referrer"
              className="w-full h-auto rounded-2xl object-contain"
            />
          </div>
          <div className="mt-5 flex items-center gap-2.5">
            <AppLogo size="sm" />
            <div className="text-left">
              <p className="text-base font-bold text-slate-900">
                {settings.appName || 'Digital Sathi'}
              </p>
              <p className="text-xs text-slate-500">
                {settings.taglineEn} · {settings.taglineBn}
              </p>
            </div>
          </div>
        </div>

        {/* Notifications on Home: Only rendered when Admin publishes notifications */}
        {notifications.length > 0 && (
          <section
            aria-label="Published Notifications"
            className="w-full mt-4 space-y-2.5"
          >
            {notifications.map((item) => {
              const isRead = readIds.includes(item.id);
              const isImportant = item.type === 'important';
              const title =
                language === 'bn'
                  ? item.titleBn || item.titleEn
                  : item.titleEn || item.titleBn;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onOpenNotification(item)}
                  className={`w-full text-left rounded-2xl border p-4 transition-all flex items-center gap-3.5 cursor-pointer ${
                    isImportant
                      ? 'bg-orange-50/70 border-orange-200 hover:bg-orange-50'
                      : isRead
                        ? 'bg-white border-slate-200 hover:bg-slate-50'
                        : 'bg-blue-50/60 border-blue-200 hover:bg-blue-50'
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      isImportant
                        ? 'bg-orange-100 text-orange-600'
                        : 'bg-blue-100 text-blue-700'
                    }`}
                  >
                    {isImportant ? (
                      <AlertTriangle className="w-5 h-5" />
                    ) : (
                      <Megaphone className="w-5 h-5" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p
                        className={`text-sm truncate ${
                          isRead ? 'font-medium text-slate-800' : 'font-bold text-slate-900'
                        }`}
                      >
                        {title}
                      </p>
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-xs text-slate-500 tabular-nums">
                      <span>{item.date}</span>
                      {isImportant && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-orange-700">
                            Important / গুরুত্বপূর্ণ
                          </span>
                        </>
                      )}
                      {!isRead && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-blue-700">
                            New / নতুন
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
              );
            })}
          </section>
        )}
      </main>
    </div>
  );
}

export function NotificationCenterScreen({
  notifications,
  readIds,
  language,
  onBack,
  onSelectNotification,
  onMarkAllRead,
}: {
  notifications: AppNotification[];
  readIds: string[];
  language: Language;
  onBack: () => void;
  onSelectNotification: (n: AppNotification) => void;
  onMarkAllRead: () => void;
}) {
  const [filter, setFilter] = useState<'all' | 'unread' | 'important'>('all');

  const filtered = notifications.filter((n) => {
    if (filter === 'unread') return !readIds.includes(n.id);
    if (filter === 'important') return n.type === 'important';
    return true;
  });

  const unreadCount = notifications.filter((n) => !readIds.includes(n.id)).length;

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      <ScreenHeader
        titleEn="Notification Center"
        titleBn="বিজ্ঞপ্তি কেন্দ্র"
        onBack={onBack}
        rightAction={
          unreadCount > 0 ? (
            <button
              type="button"
              onClick={onMarkAllRead}
              className="min-h-[40px] px-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
            >
              <CheckCheck className="w-4 h-4" />
              <span>Mark read</span>
            </button>
          ) : undefined
        }
      />

      <main className="max-w-3xl mx-auto px-4 py-4 space-y-4">
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl">
          {(
            [
              { id: 'all', label: 'All / সব' },
              { id: 'unread', label: `Unread / অপঠিত (${unreadCount})` },
              { id: 'important', label: 'Important / গুরুত্বপূর্ণ' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`flex-1 min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-white text-blue-800 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-2">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Bell className="w-7 h-7" />
            </div>
            <h2 className="text-base font-semibold text-slate-900">
              No notifications found
            </h2>
            <p className="text-xs text-slate-500">
              কোনো বিজ্ঞপ্তি পাওয়া যায়নি। নতুন বিজ্ঞপ্তি প্রকাশিত হলে এখানে দেখা যাবে।
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filtered.map((item) => {
              const isRead = readIds.includes(item.id);
              const isImportant = item.type === 'important';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectNotification(item)}
                  className={`w-full text-left rounded-2xl border p-4 transition-all flex items-start gap-3.5 cursor-pointer ${
                    isImportant
                      ? 'bg-orange-50/70 border-orange-200 hover:bg-orange-50'
                      : isRead
                        ? 'bg-white border-slate-200 hover:bg-slate-50'
                        : 'bg-blue-50/70 border-blue-200 hover:bg-blue-50'
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                      isImportant
                        ? 'bg-orange-100 text-orange-600'
                        : 'bg-blue-100 text-blue-700'
                    }`}
                  >
                    {isImportant ? (
                      <AlertTriangle className="w-5 h-5" />
                    ) : (
                      <Megaphone className="w-5 h-5" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {language === 'bn'
                          ? item.titleBn || item.titleEn
                          : item.titleEn || item.titleBn}
                      </p>
                      {!isRead && (
                        <span className="text-[11px] font-bold text-blue-700 shrink-0">
                          New
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 line-clamp-2 mt-1">
                      {language === 'bn'
                        ? item.descriptionBn || item.descriptionEn
                        : item.descriptionEn || item.descriptionBn}
                    </p>
                    <div className="mt-2 flex items-center gap-2 text-xs text-slate-500 tabular-nums">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{item.date}</span>
                      {isImportant && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-orange-700">
                            Important / গুরুত্বপূর্ণ
                          </span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span>{isRead ? 'Read' : 'Unread'}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

export function NotificationDetailsScreen({
  notification,
  directLinks,
  isRead,
  language,
  onBack,
  onMarkRead,
}: {
  notification: AppNotification;
  directLinks: DirectLink[];
  isRead: boolean;
  language: Language;
  onBack: () => void;
  onMarkRead: (id: string) => void;
}) {
  const assignedLinks = directLinks.filter(
    (l) => l.targetType === 'notification' && l.targetId === notification.id
  );

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      <ScreenHeader
        titleEn="Notification Details"
        titleBn="বিজ্ঞপ্তির বিস্তারিত"
        onBack={onBack}
      />

      <main className="max-w-3xl mx-auto px-4 py-5 space-y-4">
        <article className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 text-xs text-slate-500 tabular-nums">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-blue-600" />
              <span>{notification.date}</span>
              <span aria-hidden="true">·</span>
              <span
                className={
                  notification.type === 'important'
                    ? 'font-semibold text-orange-700'
                    : 'font-medium text-blue-700'
                }
              >
                {notification.type === 'important'
                  ? 'Important / গুরুত্বপূর্ণ'
                  : 'General Notice / সাধারণ বিজ্ঞপ্তি'}
              </span>
            </div>

            {!isRead && (
              <button
                type="button"
                onClick={() => onMarkRead(notification.id)}
                className="text-xs font-semibold text-blue-700 hover:underline px-2 py-1"
              >
                Mark as read
              </button>
            )}
          </div>

          <div>
            <h2 className="text-lg font-bold text-slate-900 leading-snug">
              {notification.titleEn}
            </h2>
            {notification.titleBn && (
              <p className="text-base font-semibold text-blue-800 mt-1">
                {notification.titleBn}
              </p>
            )}
          </div>

          {notification.posterUrl && (
            <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
              <img
                src={notification.posterUrl}
                alt={notification.titleEn}
                referrerPolicy="no-referrer"
                className="w-full max-h-80 object-contain mx-auto"
              />
            </div>
          )}

          <div className="space-y-3 pt-2 border-t border-slate-100 text-sm text-slate-700 leading-relaxed whitespace-pre-line">
            {notification.descriptionEn && <p>{notification.descriptionEn}</p>}
            {notification.descriptionBn && (
              <p className="text-slate-800 bg-blue-50/40 rounded-2xl p-4 border border-blue-100">
                {notification.descriptionBn}
              </p>
            )}
          </div>

          <OfficialLinkAction
            directUrl={notification.officialLink}
            directUpdatedAt={notification.updatedAt}
            assignedLinks={assignedLinks}
            language={language}
            labelEn="Open Official Notification Link"
            labelBn="অফিসিয়াল বিজ্ঞপ্তি লিংক খুলুন"
            sourceType="notification"
            sourceId={notification.id}
            sourceTitleEn={notification.titleEn}
            sourceTitleBn={notification.titleBn}
          />
        </article>
      </main>
    </div>
  );
}
