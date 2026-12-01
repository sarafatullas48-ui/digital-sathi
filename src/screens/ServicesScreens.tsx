import {
  AlertCircle,
  Briefcase,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileText,
  Landmark,
  Layers,
  Search,
  Users,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  OfficialLinkAction,
  SERVICES_ILLUST_URL,
  ScreenHeader,
} from '../components/SharedUI.tsx';
import type {
  CustomScreen,
  DirectLink,
  GovScheme,
  GovService,
  JobAlert,
  Language,
  MainService,
  ServiceCategoryId,
} from '../types.ts';
import { DynamicIcon } from '../utils/icons.tsx';

function accentClasses(accent: MainService['accent']) {
  if (accent === 'saffron') {
    return 'bg-orange-50 text-orange-600 border-orange-100';
  }
  if (accent === 'green') {
    return 'bg-emerald-50 text-emerald-700 border-emerald-100';
  }
  return 'bg-blue-50 text-blue-700 border-blue-100';
}

export function ServiceMainScreen({
  mainServices,
  services,
  customScreens,
  schemes,
  jobs,
  language,
  unreadCount,
  onBellClick,
  onSelectCategory,
  onSelectService,
  onSelectCustomScreen,
  onOpenSchemes,
  onOpenJobs,
}: {
  mainServices: MainService[];
  services: GovService[];
  customScreens: CustomScreen[];
  schemes: GovScheme[];
  jobs: JobAlert[];
  language: Language;
  unreadCount: number;
  onBellClick: () => void;
  onSelectCategory: (catId: ServiceCategoryId) => void;
  onSelectService: (srv: GovService) => void;
  onSelectCustomScreen: (scr: CustomScreen) => void;
  onOpenSchemes: () => void;
  onOpenJobs: () => void;
}) {
  const [query, setQuery] = useState('');
  const trimmed = query.trim().toLowerCase();

  const matchedCategories = useMemo(() => {
    const sorted = [...mainServices].sort((a, b) => a.displayOrder - b.displayOrder);
    if (!trimmed) return sorted;
    return sorted.filter(
      (c) =>
        c.nameEn.toLowerCase().includes(trimmed) ||
        c.nameBn.toLowerCase().includes(trimmed) ||
        c.descriptionEn.toLowerCase().includes(trimmed) ||
        c.descriptionBn.toLowerCase().includes(trimmed)
    );
  }, [mainServices, trimmed]);

  const matchedServices = useMemo(() => {
    if (!trimmed) return [];
    return services.filter(
      (s) =>
        s.nameEn.toLowerCase().includes(trimmed) ||
        s.nameBn.toLowerCase().includes(trimmed) ||
        s.descriptionEn.toLowerCase().includes(trimmed) ||
        s.descriptionBn.toLowerCase().includes(trimmed)
    );
  }, [services, trimmed]);

  const matchedCustomScreens = useMemo(() => {
    if (!trimmed) return [];
    return customScreens.filter(
      (c) =>
        c.nameEn.toLowerCase().includes(trimmed) ||
        c.nameBn.toLowerCase().includes(trimmed) ||
        c.descriptionEn.toLowerCase().includes(trimmed)
    );
  }, [customScreens, trimmed]);

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      <ScreenHeader
        titleEn="Government Services"
        titleBn="সরকারি পরিষেবা"
        showBell
        unreadCount={unreadCount}
        onBellClick={onBellClick}
      />

      <main className="max-w-5xl mx-auto px-4 py-4 space-y-5">
        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              language === 'bn'
                ? 'পরিষেবা খুঁজুন (যেমন: আধার, প্যান, বৃত্তি, জমি)...'
                : 'Search services (e.g. Aadhaar, PAN, Ration, Land)...'
            }
            aria-label="Search government services"
            className="w-full min-h-[46px] pl-10 pr-10 py-2.5 rounded-2xl border border-slate-200 bg-white text-sm text-slate-900 shadow-xs focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Visual Banner + Featured Portals (hidden during search) */}
        {!trimmed && (
          <div className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-5 grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
            <div className="md:col-span-1 rounded-2xl overflow-hidden bg-blue-50/50 border border-blue-100 p-2 max-h-40 flex items-center justify-center">
              <img
                src={SERVICES_ILLUST_URL}
                alt="Government Services"
                referrerPolicy="no-referrer"
                className="max-h-32 w-auto object-contain rounded-xl"
              />
            </div>
            <div className="md:col-span-2 space-y-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  All Citizen Services in One Place
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  সকল সরকারি পরিষেবা, প্রকল্প ও চাকরির বিজ্ঞপ্তি এক জায়গায়
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onOpenSchemes}
                  className="min-h-[48px] px-3 py-2.5 rounded-2xl bg-blue-50 hover:bg-blue-100 border border-blue-200 text-left flex items-center gap-2.5 transition-colors cursor-pointer"
                >
                  <Landmark className="w-5 h-5 text-blue-700 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-blue-950 truncate">
                      Schemes ({schemes.length})
                    </p>
                    <p className="text-[11px] text-blue-700 truncate">
                      সরকারি প্রকল্প
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={onOpenJobs}
                  className="min-h-[48px] px-3 py-2.5 rounded-2xl bg-orange-50 hover:bg-orange-100 border border-orange-200 text-left flex items-center gap-2.5 transition-colors cursor-pointer"
                >
                  <Briefcase className="w-5 h-5 text-orange-600 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-orange-950 truncate">
                      Job Alerts ({jobs.length})
                    </p>
                    <p className="text-[11px] text-orange-700 truncate">
                      চাকরির বিজ্ঞপ্তি
                    </p>
                  </div>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Direct Matching Services when searching */}
        {trimmed && (matchedServices.length > 0 || matchedCustomScreens.length > 0) && (
          <section className="space-y-2.5">
            <h2 className="text-xs font-semibold text-slate-500 px-1">
              Matching Services & Screens / পরিষেবা ফলাফল
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {matchedServices.map((srv) => (
                <button
                  key={srv.id}
                  type="button"
                  onClick={() => onSelectService(srv)}
                  className="bg-white rounded-2xl border border-slate-200 hover:border-blue-300 p-4 text-left flex items-center gap-3 transition-colors cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                    <DynamicIcon name={srv.iconName} className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {srv.nameEn}
                    </p>
                    <p className="text-xs text-slate-600 truncate">{srv.nameBn}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
              ))}
              {matchedCustomScreens.map((scr) => (
                <button
                  key={scr.id}
                  type="button"
                  onClick={() => onSelectCustomScreen(scr)}
                  className="bg-white rounded-2xl border border-slate-200 hover:border-blue-300 p-4 text-left flex items-center gap-3 transition-colors cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                    <DynamicIcon name={scr.iconName} className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {scr.nameEn}
                    </p>
                    <p className="text-xs text-slate-600 truncate">{scr.nameBn}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
              ))}
            </div>
          </section>
        )}

        {/* 18 Service Categories Grid */}
        <section className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-sm font-bold text-slate-900">
              Service Categories · পরিষেবা বিভাগ ({matchedCategories.length})
            </h2>
          </div>

          {matchedCategories.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center">
              <p className="text-sm font-semibold text-slate-800">
                No matching categories found
              </p>
              <p className="text-xs text-slate-500 mt-1">
                অন্য কীওয়ার্ড দিয়ে অনুসন্ধান করুন
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {matchedCategories.map((cat) => {
                const subCount =
                  services.filter((s) => s.categoryId === cat.id).length +
                  customScreens.filter((c) => c.parentCategory === cat.id).length;
                const count =
                  cat.id === 'schemes'
                    ? subCount + schemes.length
                    : cat.id === 'jobs'
                      ? subCount + jobs.length
                      : subCount;

                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => onSelectCategory(cat.id)}
                    className="bg-white rounded-2xl border border-slate-200 hover:border-blue-300 hover:bg-blue-50/30 active:scale-[0.98] p-4 text-left flex flex-col justify-between gap-3 transition-all cursor-pointer min-h-[120px]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div
                        className={`w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 ${accentClasses(
                          cat.accent
                        )}`}
                      >
                        <DynamicIcon name={cat.iconName} className="w-5 h-5" />
                      </div>
                      <span className="text-[11px] font-medium text-slate-400 tabular-nums">
                        {count}
                      </span>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-900 leading-snug">
                        {cat.nameEn}
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5 leading-snug">
                        {cat.nameBn}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export function ServiceCategoryScreen({
  category,
  services,
  customScreens,
  onBack,
  onSelectService,
  onSelectCustomScreen,
  onOpenSchemes,
  onOpenJobs,
}: {
  category: MainService;
  services: GovService[];
  customScreens: CustomScreen[];
  onBack: () => void;
  onSelectService: (s: GovService) => void;
  onSelectCustomScreen: (c: CustomScreen) => void;
  onOpenSchemes?: () => void;
  onOpenJobs?: () => void;
}) {
  const catServices = [...services]
    .filter((s) => s.categoryId === category.id)
    .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
  const catScreens = customScreens.filter((c) => c.parentCategory === category.id);

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      <ScreenHeader
        titleEn={category.nameEn}
        titleBn={category.nameBn}
        onBack={onBack}
      />

      <main className="max-w-3xl mx-auto px-4 py-5 space-y-4">
        <div className="bg-white rounded-3xl border border-slate-200 p-5 flex items-start gap-4">
          <div
            className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 ${accentClasses(
              category.accent
            )}`}
          >
            <DynamicIcon name={category.iconName} className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {category.nameEn} · {category.nameBn}
            </h2>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              {category.descriptionEn}
            </p>
            <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
              {category.descriptionBn}
            </p>
          </div>
        </div>

        {category.id === 'schemes' && onOpenSchemes && (
          <button
            type="button"
            onClick={onOpenSchemes}
            className="w-full bg-blue-50 hover:bg-blue-100 rounded-2xl border border-blue-200 p-4 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-700 text-white flex items-center justify-center shrink-0">
                <Landmark className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-blue-950">
                  Browse All Government Schemes
                </p>
                <p className="text-xs text-blue-800">সকল সরকারি প্রকল্প দেখুন</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-blue-700 shrink-0" />
          </button>
        )}

        {category.id === 'jobs' && onOpenJobs && (
          <button
            type="button"
            onClick={onOpenJobs}
            className="w-full bg-orange-50 hover:bg-orange-100 rounded-2xl border border-orange-200 p-4 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-orange-600 text-white flex items-center justify-center shrink-0">
                <Briefcase className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-orange-950">
                  Browse All Job Alerts
                </p>
                <p className="text-xs text-orange-800">সকল চাকরির বিজ্ঞপ্তি দেখুন</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-orange-700 shrink-0" />
          </button>
        )}

        {catServices.length === 0 && catScreens.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center">
            <p className="text-sm font-semibold text-slate-800">
              No sub-services published in this category yet
            </p>
            <p className="text-xs text-slate-500 mt-1">
              এই বিভাগে এখনও কোনো সাব-পরিষেবা যুক্ত করা হয়নি
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {catServices.map((srv) => (
              <button
                key={srv.id}
                type="button"
                onClick={() => onSelectService(srv)}
                className="w-full bg-white rounded-2xl border border-slate-200 hover:border-blue-300 p-4 text-left flex items-center gap-3.5 transition-colors cursor-pointer"
              >
                <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                  <DynamicIcon name={srv.iconName} className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-slate-900">{srv.nameEn}</p>
                  <p className="text-xs font-medium text-blue-800 mt-0.5">
                    {srv.nameBn}
                  </p>
                  <p className="text-xs text-slate-500 line-clamp-1 mt-1">
                    {srv.descriptionEn}
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              </button>
            ))}

            {catScreens.map((scr) => (
              <button
                key={scr.id}
                type="button"
                onClick={() => onSelectCustomScreen(scr)}
                className="w-full bg-white rounded-2xl border border-slate-200 hover:border-emerald-300 p-4 text-left flex items-center gap-3.5 transition-colors cursor-pointer"
              >
                <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                  <DynamicIcon name={scr.iconName} className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-slate-900">{scr.nameEn}</p>
                  <p className="text-xs font-medium text-emerald-800 mt-0.5">
                    {scr.nameBn}
                  </p>
                  <p className="text-xs text-slate-500 line-clamp-1 mt-1">
                    {scr.descriptionEn}
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              </button>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export function ServiceDetailsScreen({
  service,
  directLinks,
  language,
  onBack,
}: {
  service: GovService;
  directLinks: DirectLink[];
  language: Language;
  onBack: () => void;
}) {
  const assignedLinks = directLinks.filter(
    (l) => l.targetType === 'service' && l.targetId === service.id
  );

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      <ScreenHeader
        titleEn={service.nameEn}
        titleBn={service.nameBn}
        onBack={onBack}
      />

      <main className="max-w-3xl mx-auto px-4 py-5 space-y-4">
        <section className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 space-y-5">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-700 border border-blue-100 flex items-center justify-center shrink-0">
              <DynamicIcon name={service.iconName} className="w-7 h-7" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 leading-snug">
                {service.nameEn}
              </h2>
              <p className="text-sm font-semibold text-blue-800 mt-0.5">
                {service.nameBn}
              </p>
            </div>
          </div>

          <div className="space-y-2 pt-3 border-t border-slate-100">
            <h3 className="text-sm font-bold text-slate-900">
              What is this service? · পরিষেবাটি কী?
            </h3>
            {service.descriptionEn && (
              <p className="text-sm text-slate-700 leading-relaxed">
                {service.descriptionEn}
              </p>
            )}
            {service.descriptionBn && (
              <p className="text-sm text-slate-700 leading-relaxed bg-blue-50/40 rounded-2xl p-3.5 border border-blue-100">
                {service.descriptionBn}
              </p>
            )}
          </div>

          {(service.whoCanApplyEn || service.whoCanApplyBn) && (
            <div className="space-y-2 pt-3 border-t border-slate-100">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Users className="w-4 h-4 text-blue-700" />
                <span>Who can apply · কারা আবেদন করতে পারবেন</span>
              </h3>
              {service.whoCanApplyEn && (
                <p className="text-sm text-slate-700 leading-relaxed">
                  {service.whoCanApplyEn}
                </p>
              )}
              {service.whoCanApplyBn && (
                <p className="text-sm text-slate-700 leading-relaxed">
                  {service.whoCanApplyBn}
                </p>
              )}
            </div>
          )}

          {service.requiredDocuments.length > 0 && (
            <div className="space-y-2.5 pt-3 border-t border-slate-100">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <FileText className="w-4 h-4 text-emerald-700" />
                <span>Required Documents · প্রয়োজনীয় নথিপত্র</span>
              </h3>
              <ul className="space-y-2">
                {service.requiredDocuments.map((doc, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-sm text-slate-700"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                    <span>{doc}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {service.instructions.length > 0 && (
            <div className="space-y-2.5 pt-3 border-t border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">
                Step-by-step Instructions · ধাপে ধাপে নির্দেশিকা
              </h3>
              <ol className="space-y-2.5">
                {service.instructions.map((step, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-3 text-sm text-slate-700"
                  >
                    <span className="w-6 h-6 rounded-full bg-blue-50 text-blue-700 text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                      {idx + 1}
                    </span>
                    <span className="pt-0.5 leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {(service.statusInfoEn || service.statusInfoBn) && (
            <div className="space-y-1.5 pt-3 border-t border-slate-100">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Clock className="w-4 h-4 text-orange-600" />
                <span>Application Status Info · আবেদনের স্থিতি তথ্য</span>
              </h3>
              {service.statusInfoEn && (
                <p className="text-xs text-slate-600 leading-relaxed">
                  {service.statusInfoEn}
                </p>
              )}
              {service.statusInfoBn && (
                <p className="text-xs text-slate-600 leading-relaxed">
                  {service.statusInfoBn}
                </p>
              )}
            </div>
          )}

          <div className="pt-2">
            <OfficialLinkAction
              directUrl={service.officialLink}
              directLinkActive={service.linkActive}
              directUpdatedAt={service.updatedAt}
              assignedLinks={assignedLinks}
              language={language}
              buttonType={service.buttonType || 'apply'}
              buttonLabelEn={service.buttonLabelEn}
              buttonLabelBn={service.buttonLabelBn}
              sourceType="service"
              sourceId={service.id}
              sourceTitleEn={service.nameEn}
              sourceTitleBn={service.nameBn}
              useInAppBrowser
            />
          </div>
        </section>
      </main>
    </div>
  );
}

export function CustomScreenDetailsScreen({
  screen,
  directLinks,
  language,
  onBack,
}: {
  screen: CustomScreen;
  directLinks: DirectLink[];
  language: Language;
  onBack: () => void;
}) {
  const assignedLinks = directLinks.filter(
    (l) => l.targetType === 'screen' && l.targetId === screen.id
  );

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      <ScreenHeader titleEn={screen.nameEn} titleBn={screen.nameBn} onBack={onBack} />

      <main className="max-w-3xl mx-auto px-4 py-5 space-y-4">
        <section className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 space-y-5">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-100 flex items-center justify-center shrink-0">
              <DynamicIcon name={screen.iconName} className="w-7 h-7" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">{screen.nameEn}</h2>
              <p className="text-sm font-semibold text-emerald-800 mt-0.5">
                {screen.nameBn}
              </p>
              <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5" />
                <span>{screen.screenType}</span>
              </p>
            </div>
          </div>

          <div className="space-y-2 pt-3 border-t border-slate-100 text-sm text-slate-700 leading-relaxed">
            {screen.descriptionEn && <p>{screen.descriptionEn}</p>}
            {screen.descriptionBn && (
              <p className="bg-blue-50/40 rounded-2xl p-3.5 border border-blue-100">
                {screen.descriptionBn}
              </p>
            )}
          </div>

          {screen.requiredDocuments.length > 0 && (
            <div className="space-y-2 pt-3 border-t border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">
                Required Documents · প্রয়োজনীয় নথিপত্র
              </h3>
              <ul className="space-y-2">
                {screen.requiredDocuments.map((doc, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                    <span>{doc}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {screen.instructions.length > 0 && (
            <div className="space-y-2 pt-3 border-t border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">
                Instructions · নির্দেশিকা
              </h3>
              <ol className="space-y-2">
                {screen.instructions.map((step, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-sm text-slate-700">
                    <span className="w-6 h-6 rounded-full bg-blue-50 text-blue-700 text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                      {idx + 1}
                    </span>
                    <span className="pt-0.5">{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}

          <OfficialLinkAction
            directUrl={screen.officialLink}
            directUpdatedAt={screen.updatedAt}
            assignedLinks={assignedLinks}
            language={language}
            sourceType="screen"
            sourceId={screen.id}
            sourceTitleEn={screen.nameEn}
            sourceTitleBn={screen.nameBn}
          />
        </section>
      </main>
    </div>
  );
}

export function GovSchemesScreen({
  schemes,
  customScreens,
  onBack,
  onSelectScheme,
  onSelectCustomScreen,
}: {
  schemes: GovScheme[];
  customScreens: CustomScreen[];
  onBack: () => void;
  onSelectScheme: (s: GovScheme) => void;
  onSelectCustomScreen: (c: CustomScreen) => void;
}) {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();

  const filtered = schemes.filter(
    (s) =>
      !q ||
      s.nameEn.toLowerCase().includes(q) ||
      s.nameBn.toLowerCase().includes(q) ||
      s.descriptionEn.toLowerCase().includes(q) ||
      s.descriptionBn.toLowerCase().includes(q)
  );

  const schemeScreens = customScreens.filter((c) => c.parentCategory === 'schemes');

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      <ScreenHeader
        titleEn="Government Schemes"
        titleBn="সরকারি প্রকল্প"
        onBack={onBack}
      />

      <main className="max-w-3xl mx-auto px-4 py-4 space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search schemes / প্রকল্প খুঁজুন..."
            className="w-full min-h-[46px] pl-10 pr-4 py-2.5 rounded-2xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        {filtered.length === 0 && schemeScreens.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center">
            <p className="text-sm font-semibold text-slate-800">
              No government schemes available
            </p>
            <p className="text-xs text-slate-500 mt-1">
              কোনো সরকারি প্রকল্প পাওয়া যায়নি
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((sch) => (
              <button
                key={sch.id}
                type="button"
                onClick={() => onSelectScheme(sch)}
                className="w-full bg-white rounded-2xl border border-slate-200 hover:border-blue-300 p-4 text-left flex items-start gap-3.5 transition-colors cursor-pointer"
              >
                <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                  <Landmark className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-slate-900">{sch.nameEn}</p>
                  <p className="text-xs font-semibold text-blue-800 mt-0.5">
                    {sch.nameBn}
                  </p>
                  <p className="text-xs text-slate-600 line-clamp-2 mt-1">
                    {sch.descriptionEn}
                  </p>
                  {sch.lastDate && (
                    <p className="text-[11px] text-slate-500 mt-2 flex items-center gap-1.5 tabular-nums">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>Last Date: {sch.lastDate}</span>
                    </p>
                  )}
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 mt-1" />
              </button>
            ))}

            {schemeScreens.map((scr) => (
              <button
                key={scr.id}
                type="button"
                onClick={() => onSelectCustomScreen(scr)}
                className="w-full bg-white rounded-2xl border border-slate-200 hover:border-emerald-300 p-4 text-left flex items-center gap-3.5 cursor-pointer"
              >
                <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                  <DynamicIcon name={scr.iconName} className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-slate-900">{scr.nameEn}</p>
                  <p className="text-xs text-emerald-800">{scr.nameBn}</p>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              </button>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export function SchemeDetailsScreen({
  scheme,
  directLinks,
  language,
  onBack,
}: {
  scheme: GovScheme;
  directLinks: DirectLink[];
  language: Language;
  onBack: () => void;
}) {
  const assignedLinks = directLinks.filter(
    (l) => l.targetType === 'scheme' && l.targetId === scheme.id
  );

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      <ScreenHeader titleEn={scheme.nameEn} titleBn={scheme.nameBn} onBack={onBack} />

      <main className="max-w-3xl mx-auto px-4 py-5 space-y-4">
        <article className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 space-y-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900">{scheme.nameEn}</h2>
            <p className="text-sm font-semibold text-blue-800 mt-0.5">
              {scheme.nameBn}
            </p>
            {scheme.lastDate && (
              <p className="text-xs text-slate-500 mt-2 flex items-center gap-1.5 tabular-nums">
                <Calendar className="w-3.5 h-3.5 text-orange-600" />
                <span>Last Date: {scheme.lastDate}</span>
              </p>
            )}
          </div>

          <div className="space-y-2 pt-3 border-t border-slate-100 text-sm text-slate-700 leading-relaxed">
            <h3 className="font-bold text-slate-900">Description · বিবরণ</h3>
            <p>{scheme.descriptionEn}</p>
            {scheme.descriptionBn && (
              <p className="bg-blue-50/40 rounded-2xl p-3.5 border border-blue-100">
                {scheme.descriptionBn}
              </p>
            )}
          </div>

          {(scheme.eligibilityEn || scheme.eligibilityBn) && (
            <div className="space-y-1.5 pt-3 border-t border-slate-100 text-sm text-slate-700">
              <h3 className="font-bold text-slate-900">Eligibility · যোগ্যতা</h3>
              {scheme.eligibilityEn && <p>{scheme.eligibilityEn}</p>}
              {scheme.eligibilityBn && <p>{scheme.eligibilityBn}</p>}
            </div>
          )}

          {(scheme.benefitsEn || scheme.benefitsBn) && (
            <div className="space-y-1.5 pt-3 border-t border-slate-100 text-sm text-slate-700">
              <h3 className="font-bold text-slate-900">Benefits · সুবিধা</h3>
              {scheme.benefitsEn && <p>{scheme.benefitsEn}</p>}
              {scheme.benefitsBn && <p>{scheme.benefitsBn}</p>}
            </div>
          )}

          {scheme.requiredDocuments.length > 0 && (
            <div className="space-y-2 pt-3 border-t border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">
                Required Documents · প্রয়োজনীয় নথিপত্র
              </h3>
              <ul className="space-y-2">
                {scheme.requiredDocuments.map((d, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                    <span>{d}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {scheme.procedure.length > 0 && (
            <div className="space-y-2 pt-3 border-t border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">
                Application Procedure · আবেদন প্রক্রিয়া
              </h3>
              <ol className="space-y-2">
                {scheme.procedure.map((step, i) => (
                  <li key={i} className="flex items-start gap-3 text-sm text-slate-700">
                    <span className="w-6 h-6 rounded-full bg-blue-50 text-blue-700 text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                      {i + 1}
                    </span>
                    <span className="pt-0.5">{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}

          <OfficialLinkAction
            directUrl={scheme.officialLink}
            directUpdatedAt={scheme.updatedAt}
            assignedLinks={assignedLinks}
            language={language}
            sourceType="scheme"
            sourceId={scheme.id}
            sourceTitleEn={scheme.nameEn}
            sourceTitleBn={scheme.nameBn}
          />
        </article>
      </main>
    </div>
  );
}

export function JobAlertsScreen({
  jobs,
  customScreens,
  onBack,
  onSelectJob,
  onSelectCustomScreen,
}: {
  jobs: JobAlert[];
  customScreens: CustomScreen[];
  onBack: () => void;
  onSelectJob: (j: JobAlert) => void;
  onSelectCustomScreen: (c: CustomScreen) => void;
}) {
  const [query, setQuery] = useState('');
  const [deptFilter, setDeptFilter] = useState('all');

  const departments = useMemo(() => {
    const set = new Set(jobs.map((j) => j.department).filter(Boolean));
    return ['all', ...Array.from(set)];
  }, [jobs]);

  const q = query.trim().toLowerCase();
  const filtered = jobs.filter((j) => {
    const matchesDept = deptFilter === 'all' || j.department === deptFilter;
    const matchesQ =
      !q ||
      j.titleEn.toLowerCase().includes(q) ||
      j.titleBn.toLowerCase().includes(q) ||
      j.department.toLowerCase().includes(q) ||
      j.qualification.toLowerCase().includes(q);
    return matchesDept && matchesQ;
  });

  const jobScreens = customScreens.filter((c) => c.parentCategory === 'jobs');

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      <ScreenHeader titleEn="Job Alerts" titleBn="চাকরির বিজ্ঞপ্তি" onBack={onBack} />

      <main className="max-w-3xl mx-auto px-4 py-4 space-y-4">
        <div className="space-y-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search jobs, department, qualification..."
              className="w-full min-h-[46px] pl-10 pr-4 py-2.5 rounded-2xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          {departments.length > 2 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {departments.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDeptFilter(d)}
                  className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    deptFilter === d
                      ? 'bg-blue-700 text-white'
                      : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {d === 'all' ? 'All Departments / সব বিভাগ' : d}
                </button>
              ))}
            </div>
          )}
        </div>

        {filtered.length === 0 && jobScreens.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center">
            <p className="text-sm font-semibold text-slate-800">
              No job alerts found
            </p>
            <p className="text-xs text-slate-500 mt-1">
              কোনো চাকরির বিজ্ঞপ্তি পাওয়া যায়নি
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((job) => (
              <button
                key={job.id}
                type="button"
                onClick={() => onSelectJob(job)}
                className="w-full bg-white rounded-2xl border border-slate-200 hover:border-orange-300 p-4 text-left flex items-start gap-3.5 transition-colors cursor-pointer"
              >
                <div className="w-11 h-11 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
                  <Briefcase className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-slate-900">{job.titleEn}</p>
                  {job.titleBn && (
                    <p className="text-xs font-semibold text-blue-800 mt-0.5">
                      {job.titleBn}
                    </p>
                  )}
                  <p className="text-xs text-slate-500 mt-1">{job.department}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-600 tabular-nums">
                    <span>Last Date: {job.lastDate || 'TBA'}</span>
                    {job.qualification && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{job.qualification}</span>
                      </>
                    )}
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 mt-1" />
              </button>
            ))}

            {jobScreens.map((scr) => (
              <button
                key={scr.id}
                type="button"
                onClick={() => onSelectCustomScreen(scr)}
                className="w-full bg-white rounded-2xl border border-slate-200 hover:border-emerald-300 p-4 text-left flex items-center gap-3.5 cursor-pointer"
              >
                <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                  <DynamicIcon name={scr.iconName} className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-slate-900">{scr.nameEn}</p>
                  <p className="text-xs text-emerald-800">{scr.nameBn}</p>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              </button>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export function JobDetailsScreen({
  job,
  directLinks,
  language,
  onBack,
}: {
  job: JobAlert;
  directLinks: DirectLink[];
  language: Language;
  onBack: () => void;
}) {
  const assignedLinks = directLinks.filter(
    (l) => l.targetType === 'job' && l.targetId === job.id
  );

  const infoRows = [
    { label: 'Department · বিভাগ', value: job.department },
    { label: 'Vacancy Details · শূন্যপদ', value: job.vacancies },
    { label: 'Qualification · শিক্ষাগত যোগ্যতা', value: job.qualification },
    { label: 'Age Limit · বয়সসীমা', value: job.ageLimit },
    { label: 'Eligibility · যোগ্যতা', value: job.eligibility },
    { label: 'Application Start · আবেদন শুরু', value: job.startDate },
    { label: 'Last Date · শেষ তারিখ', value: job.lastDate },
    { label: 'Exam Date · পরীক্ষার তারিখ', value: job.examDate },
    { label: 'Application Fee · আবেদন ফি', value: job.applicationFee },
  ].filter((r) => r.value);

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      <ScreenHeader
        titleEn={job.titleEn}
        titleBn={job.titleBn || 'চাকরির বিজ্ঞপ্তি'}
        onBack={onBack}
      />

      <main className="max-w-3xl mx-auto px-4 py-5 space-y-4">
        <article className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 space-y-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900">{job.titleEn}</h2>
            {job.titleBn && (
              <p className="text-sm font-semibold text-blue-800 mt-0.5">
                {job.titleBn}
              </p>
            )}
          </div>

          {job.importantNotice && (
            <div className="rounded-2xl bg-orange-50 border border-orange-200 p-4 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-orange-600 mt-0.5 shrink-0" />
              <div className="text-xs text-orange-950 leading-relaxed">
                <p className="font-bold">Important Notice · গুরুত্বপূর্ণ বিজ্ঞপ্তি</p>
                <p className="mt-0.5">{job.importantNotice}</p>
              </div>
            </div>
          )}

          <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
            {infoRows.map((row) => (
              <div
                key={row.label}
                className="px-4 py-3 bg-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-sm"
              >
                <span className="text-xs font-semibold text-slate-500">
                  {row.label}
                </span>
                <span className="font-medium text-slate-900 tabular-nums sm:text-right">
                  {row.value}
                </span>
              </div>
            ))}
          </div>

          {(job.detailsEn || job.detailsBn) && (
            <div className="space-y-2 text-sm text-slate-700 leading-relaxed">
              <h3 className="font-bold text-slate-900">
                Notification Details · বিজ্ঞপ্তির বিবরণ
              </h3>
              {job.detailsEn && <p>{job.detailsEn}</p>}
              {job.detailsBn && (
                <p className="bg-blue-50/40 rounded-2xl p-3.5 border border-blue-100">
                  {job.detailsBn}
                </p>
              )}
            </div>
          )}

          {job.requiredDocuments.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">
                Required Documents · প্রয়োজনীয় নথিপত্র
              </h3>
              <ul className="space-y-2">
                {job.requiredDocuments.map((d, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                    <span>{d}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <OfficialLinkAction
            directUrl={job.officialLink}
            directUpdatedAt={job.updatedAt}
            assignedLinks={assignedLinks}
            language={language}
            sourceType="job"
            sourceId={job.id}
            sourceTitleEn={job.titleEn}
            sourceTitleBn={job.titleBn || 'চাকরির বিজ্ঞপ্তি'}
          />
        </article>
      </main>
    </div>
  );
}
