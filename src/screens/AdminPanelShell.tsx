import {
  ArrowDown,
  ArrowUp,
  Bell,
  Briefcase,
  ChevronRight,
  Edit3,
  Eye,
  EyeOff,
  FilePlus2,
  FileText,
  Globe,
  KeyRound,
  Landmark,
  Layers,
  LayoutDashboard,
  Link2,
  LogOut,
  Menu,
  MessageSquareWarning,
  Pause,
  Phone,
  Play,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Sliders,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { ActionButtonIcon, OfficialLinkAction } from '../components/SharedUI.tsx';
import type {
  AdminCustomerDetail,
  AdminCustomerSummary,
  AppDatabase,
  AppNotification,
  CustomScreen,
  GovScheme,
  GovService,
  JobAlert,
  MainService,
  ScreenName,
  ServiceButtonType,
} from '../types.ts';
import {
  getButtonPreset,
  resolveActionButtonDisplay,
  SERVICE_BUTTON_PRESETS,
} from '../utils/actionButtons.ts';
import * as api from '../utils/api.ts';
import { DynamicIcon } from '../utils/icons.tsx';
import {
  AdminNotificationSettingsView,
  AdminSettingsView,
  CustomScreenFormView,
  DirectLinkManagementView,
  JobFormView,
  MainServiceFormView,
  NotificationFormView,
  SchemeFormView,
  ServiceFormView,
} from './AdminForms.tsx';

export function AdminPanelShell({
  adminId,
  db,
  currentScreen,
  onNavigate,
  onReload,
  onLogout,
  onToast,
}: {
  adminId: string;
  db: AppDatabase;
  currentScreen: ScreenName;
  onNavigate: (screen: ScreenName) => void;
  onReload: () => Promise<void>;
  onLogout: () => Promise<void>;
  onToast: (msg: string, type?: 'success' | 'error') => void;
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [editingNoti, setEditingNoti] = useState<AppNotification | null>(null);
  const [editingMainService, setEditingMainService] = useState<MainService | null>(null);
  const [showMainServiceForm, setShowMainServiceForm] = useState(false);
  const [selectedMainServiceId, setSelectedMainServiceId] = useState<string>(
    () => db.mainServices[0]?.id || 'aadhaar'
  );
  const [editingService, setEditingService] = useState<GovService | null>(null);
  const [defaultSubCategoryId, setDefaultSubCategoryId] = useState<string | undefined>(
    undefined
  );
  const [editingScreen, setEditingScreen] = useState<CustomScreen | null>(null);
  const [editingScheme, setEditingScheme] = useState<GovScheme | null>(null);
  const [editingJob, setEditingJob] = useState<JobAlert | null>(null);

  const menuItems: {
    id: ScreenName;
    en: string;
    bn: string;
    Icon: typeof LayoutDashboard;
    action?: () => void;
  }[] = [
    {
      id: 'admin-dashboard',
      en: 'Dashboard',
      bn: 'ড্যাশবোর্ড',
      Icon: LayoutDashboard,
    },
    {
      id: 'admin-notification-form',
      en: 'Add Notification',
      bn: 'বিজ্ঞপ্তি যোগ করুন',
      Icon: Plus,
      action: () => setEditingNoti(null),
    },
    {
      id: 'admin-notifications',
      en: 'Manage Notifications',
      bn: 'বিজ্ঞপ্তি পরিচালনা',
      Icon: Bell,
    },
    {
      id: 'admin-service-form',
      en: 'Add Sub-Service',
      bn: 'সাব-পরিষেবা যোগ করুন',
      Icon: FilePlus2,
      action: () => {
        setEditingService(null);
        setDefaultSubCategoryId(undefined);
      },
    },
    {
      id: 'admin-services',
      en: 'Manage Services & Sub-Services',
      bn: 'পরিষেবা ও সাব-পরিষেবা পরিচালনা',
      Icon: FileText,
      action: () => setShowMainServiceForm(false),
    },
    {
      id: 'admin-screen-form',
      en: 'Add New Screen',
      bn: 'নতুন স্ক্রিন তৈরি করুন',
      Icon: Plus,
      action: () => setEditingScreen(null),
    },
    {
      id: 'admin-screens',
      en: 'Manage Screens',
      bn: 'স্ক্রিন পরিচালনা',
      Icon: Layers,
    },
    {
      id: 'admin-links',
      en: 'Direct Link Management',
      bn: 'সরাসরি লিংক পরিচালনা',
      Icon: Link2,
    },
    {
      id: 'admin-scheme-form',
      en: 'Add Government Scheme',
      bn: 'সরকারি প্রকল্প যোগ করুন',
      Icon: Plus,
      action: () => setEditingScheme(null),
    },
    {
      id: 'admin-schemes',
      en: 'Manage Schemes',
      bn: 'প্রকল্প পরিচালনা',
      Icon: Landmark,
    },
    {
      id: 'admin-job-form',
      en: 'Add Job Alert',
      bn: 'চাকরির বিজ্ঞপ্তি যোগ করুন',
      Icon: Plus,
      action: () => setEditingJob(null),
    },
    {
      id: 'admin-jobs',
      en: 'Manage Job Alerts',
      bn: 'চাকরির বিজ্ঞপ্তি পরিচালনা',
      Icon: Briefcase,
    },
    {
      id: 'admin-customers',
      en: 'Customer ID Management',
      bn: 'গ্রাহকের আইডি পরিচালনা',
      Icon: Users,
    },
    {
      id: 'admin-settings',
      en: 'App Settings',
      bn: 'অ্যাপ সেটিংস',
      Icon: Settings,
    },
    {
      id: 'admin-notification-settings',
      en: 'Notification Settings',
      bn: 'নোটিফিকেশন সেটিংস',
      Icon: Sliders,
    },
  ];

  const handleNavClick = (item: (typeof menuItems)[number]) => {
    setShowMainServiceForm(false);
    item.action?.();
    onNavigate(item.id);
    setDrawerOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-72 bg-white border-r border-slate-200 shrink-0 sticky top-0 h-screen">
        <div className="p-4 border-b border-slate-200 bg-blue-800 text-white flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold truncate">Digital Sathi Admin</p>
            <p className="text-[11px] text-blue-200 truncate">ID: {adminId}</p>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {menuItems.map((item) => {
            const active = currentScreen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item)}
                className={`w-full px-3 py-2.5 rounded-xl text-left flex items-center gap-3 transition-colors cursor-pointer ${
                  active
                    ? 'bg-blue-50 text-blue-800 font-bold'
                    : 'text-slate-700 hover:bg-slate-50 font-medium'
                }`}
              >
                <item.Icon className="w-4 h-4 shrink-0" />
                <div className="min-w-0 leading-tight">
                  <p className="text-xs truncate">{item.en}</p>
                  <p className="text-[10px] text-slate-500 truncate">{item.bn}</p>
                </div>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-200">
          <button
            type="button"
            onClick={onLogout}
            className="w-full min-h-[42px] px-3 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold flex items-center gap-2.5 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout · লগআউট</span>
          </button>
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Mobile/Tablet Bar */}
        <header className="sticky top-0 z-30 bg-blue-800 text-white px-4 h-14 flex items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open Admin Menu"
              className="lg:hidden min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center rounded-xl hover:bg-blue-700"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0 leading-tight">
              <h1 className="text-sm font-bold truncate">
                Admin Panel · অ্যাডমিন প্যানেল
              </h1>
              <p className="text-[11px] text-blue-200 truncate">
                {menuItems.find((m) => m.id === currentScreen)?.en || 'Dashboard'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="min-h-[38px] px-3 rounded-xl bg-blue-700 hover:bg-blue-600 text-xs font-semibold flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Logout</span>
          </button>
        </header>

        {/* Mobile Drawer */}
        {drawerOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-black/50"
              onClick={() => setDrawerOpen(false)}
            />
            <div className="relative w-72 max-w-[85vw] bg-white h-full flex flex-col shadow-2xl z-10">
              <div className="p-4 bg-blue-800 text-white flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold">Admin Menu</p>
                  <p className="text-[11px] text-blue-200">ID: {adminId}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl hover:bg-blue-700"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="flex-1 overflow-y-auto p-3 space-y-1">
                {menuItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item)}
                    className={`w-full px-3 py-2.5 rounded-xl text-left flex items-center gap-3 ${
                      currentScreen === item.id
                        ? 'bg-blue-50 text-blue-800 font-bold'
                        : 'text-slate-700 hover:bg-slate-50 font-medium'
                    }`}
                  >
                    <item.Icon className="w-4 h-4 shrink-0" />
                    <div className="min-w-0 leading-tight">
                      <p className="text-xs truncate">{item.en}</p>
                      <p className="text-[10px] text-slate-500 truncate">{item.bn}</p>
                    </div>
                  </button>
                ))}
              </nav>
              <div className="p-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={onLogout}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-red-50 text-red-700 text-xs font-bold flex items-center gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Logout · লগআউট</span>
                </button>
              </div>
            </div>
          </div>
        )}

        <main className="flex-1 max-w-5xl w-full mx-auto p-4 sm:p-6">
          {currentScreen === 'admin-dashboard' && (
            <AdminDashboardView
              db={db}
              onNavigate={onNavigate}
              onNewNotification={() => {
                setEditingNoti(null);
                onNavigate('admin-notification-form');
              }}
              onNewService={() => {
                setEditingService(null);
                setDefaultSubCategoryId(undefined);
                onNavigate('admin-service-form');
              }}
              onNewScreen={() => {
                setEditingScreen(null);
                onNavigate('admin-screen-form');
              }}
              onDeleteReport={async (id) => {
                await api.deleteReport(id);
                await onReload();
                onToast('Report removed');
              }}
            />
          )}

          {currentScreen === 'admin-notification-form' && (
            <NotificationFormView
              editing={editingNoti}
              onCancel={() => onNavigate('admin-notifications')}
              onSaved={async (saved, wasPublished) => {
                await onReload();
                if (
                  wasPublished &&
                  db.settings.pushNotificationsEnabled &&
                  typeof window !== 'undefined' &&
                  'Notification' in window &&
                  Notification.permission === 'granted'
                ) {
                  try {
                    new Notification(saved.titleEn || saved.titleBn, {
                      body: saved.descriptionEn || saved.descriptionBn,
                    });
                  } catch {
                    // ignore if browser blocks constructor
                  }
                }
                onToast('Notification saved successfully');
                onNavigate('admin-notifications');
              }}
            />
          )}

          {currentScreen === 'admin-notifications' && (
            <ManageNotificationsView
              notifications={db.notifications}
              onAddNew={() => {
                setEditingNoti(null);
                onNavigate('admin-notification-form');
              }}
              onEdit={(n) => {
                setEditingNoti(n);
                onNavigate('admin-notification-form');
              }}
              onTogglePublish={async (n) => {
                await api.updateNotification(n.id, { published: !n.published });
                await onReload();
                onToast(n.published ? 'Moved to draft' : 'Notification published');
              }}
              onDelete={async (id) => {
                await api.deleteNotification(id);
                await onReload();
                onToast('Notification deleted');
              }}
            />
          )}

          {currentScreen === 'admin-service-form' && (
            <ServiceFormView
              editing={editingService}
              mainServices={db.mainServices}
              defaultCategoryId={defaultSubCategoryId}
              onCancel={() => onNavigate('admin-services')}
              onSaved={async (saved) => {
                await onReload();
                setSelectedMainServiceId(saved.categoryId);
                onToast('Sub-Service saved successfully');
                onNavigate('admin-services');
              }}
            />
          )}

          {currentScreen === 'admin-services' &&
            (showMainServiceForm ? (
              <MainServiceFormView
                editing={editingMainService}
                nextOrder={db.mainServices.length + 1}
                onCancel={() => setShowMainServiceForm(false)}
                onSaved={async (saved) => {
                  await onReload();
                  setSelectedMainServiceId(saved.id);
                  setShowMainServiceForm(false);
                  onToast('Main Service saved successfully');
                }}
              />
            ) : (
              <ManageServicesAndSubServicesView
                mainServices={db.mainServices}
                services={db.services}
                selectedMainId={selectedMainServiceId}
                onSelectMain={setSelectedMainServiceId}
                onAddMainService={() => {
                  setEditingMainService(null);
                  setShowMainServiceForm(true);
                }}
                onEditMainService={(m) => {
                  setEditingMainService(m);
                  setShowMainServiceForm(true);
                }}
                onToggleMainActive={async (m) => {
                  await api.updateMainService(m.id, { active: !m.active });
                  await onReload();
                  onToast(
                    m.active
                      ? 'Main Service deactivated'
                      : 'Main Service activated'
                  );
                }}
                onMoveMainOrder={async (m, direction) => {
                  const sorted = [...db.mainServices].sort(
                    (a, b) => a.displayOrder - b.displayOrder
                  );
                  const idx = sorted.findIndex((item) => item.id === m.id);
                  const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
                  if (idx < 0 || targetIdx < 0 || targetIdx >= sorted.length) return;
                  const neighbor = sorted[targetIdx];
                  await api.updateMainService(m.id, {
                    displayOrder: neighbor.displayOrder,
                  });
                  await api.updateMainService(neighbor.id, {
                    displayOrder: m.displayOrder,
                  });
                  await onReload();
                  onToast('Main Service display order updated');
                }}
                onDeleteMainService={async (id) => {
                  await api.deleteMainService(id);
                  await onReload();
                  if (selectedMainServiceId === id) {
                    const remaining = db.mainServices.filter((c) => c.id !== id);
                    setSelectedMainServiceId(remaining[0]?.id || '');
                  }
                  onToast('Main Service and its sub-services deleted');
                }}
                onAddSubService={(mainId) => {
                  setEditingService(null);
                  setDefaultSubCategoryId(mainId);
                  onNavigate('admin-service-form');
                }}
                onEditSubService={(s) => {
                  setEditingService(s);
                  setDefaultSubCategoryId(s.categoryId);
                  onNavigate('admin-service-form');
                }}
                onUpdateSubService={async (id, patch, msg) => {
                  await api.updateService(id, patch);
                  await onReload();
                  onToast(msg);
                }}
                onMoveSubOrder={async (s, siblings, direction) => {
                  const idx = siblings.findIndex((item) => item.id === s.id);
                  const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
                  if (idx < 0 || targetIdx < 0 || targetIdx >= siblings.length) return;
                  const neighbor = siblings[targetIdx];
                  await api.updateService(s.id, {
                    displayOrder: neighbor.displayOrder,
                  });
                  await api.updateService(neighbor.id, {
                    displayOrder: s.displayOrder,
                  });
                  await onReload();
                  onToast('Sub-Service display order updated');
                }}
                onDeleteSubService={async (id) => {
                  await api.deleteService(id);
                  await onReload();
                  onToast('Sub-Service deleted');
                }}
              />
            ))}

          {currentScreen === 'admin-screen-form' && (
            <CustomScreenFormView
              editing={editingScreen}
              mainServices={db.mainServices}
              onCancel={() => onNavigate('admin-screens')}
              onSaved={async () => {
                await onReload();
                onToast('Custom screen saved successfully');
                onNavigate('admin-screens');
              }}
            />
          )}

          {currentScreen === 'admin-screens' && (
            <ManageScreensView
              screens={db.customScreens}
              onAddNew={() => {
                setEditingScreen(null);
                onNavigate('admin-screen-form');
              }}
              onEdit={(c) => {
                setEditingScreen(c);
                onNavigate('admin-screen-form');
              }}
              onToggleVisible={async (c) => {
                await api.updateCustomScreen(c.id, { visible: !c.visible });
                await onReload();
                onToast('Screen visibility updated');
              }}
              onTogglePublish={async (c) => {
                await api.updateCustomScreen(c.id, { published: !c.published });
                await onReload();
                onToast('Screen publish status updated');
              }}
              onDelete={async (id) => {
                await api.deleteCustomScreen(id);
                await onReload();
                onToast('Screen deleted');
              }}
            />
          )}

          {currentScreen === 'admin-links' && (
            <DirectLinkManagementView
              db={db}
              onReload={async () => {
                await onReload();
                onToast('Direct links updated');
              }}
            />
          )}

          {currentScreen === 'admin-scheme-form' && (
            <SchemeFormView
              editing={editingScheme}
              onCancel={() => onNavigate('admin-schemes')}
              onSaved={async () => {
                await onReload();
                onToast('Scheme saved successfully');
                onNavigate('admin-schemes');
              }}
            />
          )}

          {currentScreen === 'admin-schemes' && (
            <ManageSchemesView
              schemes={db.schemes}
              onAddNew={() => {
                setEditingScheme(null);
                onNavigate('admin-scheme-form');
              }}
              onEdit={(s) => {
                setEditingScheme(s);
                onNavigate('admin-scheme-form');
              }}
              onTogglePublish={async (s) => {
                await api.updateScheme(s.id, { published: !s.published });
                await onReload();
                onToast('Scheme status updated');
              }}
              onDelete={async (id) => {
                await api.deleteScheme(id);
                await onReload();
                onToast('Scheme deleted');
              }}
            />
          )}

          {currentScreen === 'admin-job-form' && (
            <JobFormView
              editing={editingJob}
              onCancel={() => onNavigate('admin-jobs')}
              onSaved={async () => {
                await onReload();
                onToast('Job alert saved successfully');
                onNavigate('admin-jobs');
              }}
            />
          )}

          {currentScreen === 'admin-jobs' && (
            <ManageJobsView
              jobs={db.jobs}
              onAddNew={() => {
                setEditingJob(null);
                onNavigate('admin-job-form');
              }}
              onEdit={(j) => {
                setEditingJob(j);
                onNavigate('admin-job-form');
              }}
              onTogglePublish={async (j) => {
                await api.updateJob(j.id, { published: !j.published });
                await onReload();
                onToast('Job alert status updated');
              }}
              onDelete={async (id) => {
                await api.deleteJob(id);
                await onReload();
                onToast('Job alert deleted');
              }}
            />
          )}

          {currentScreen === 'admin-customers' && (
            <ManageCustomersView onToast={onToast} />
          )}

          {currentScreen === 'admin-settings' && (
            <AdminSettingsView
              settings={db.settings}
              onSaved={async () => {
                await onReload();
                onToast('App settings saved');
              }}
              onSynced={onReload}
            />
          )}

          {currentScreen === 'admin-notification-settings' && (
            <AdminNotificationSettingsView
              settings={db.settings}
              onSaved={async () => {
                await onReload();
                onToast('Notification settings saved');
              }}
            />
          )}
        </main>
      </div>
    </div>
  );
}

function AdminDashboardView({
  db,
  onNavigate,
  onNewNotification,
  onNewService,
  onNewScreen,
  onDeleteReport,
}: {
  db: AppDatabase;
  onNavigate: (s: ScreenName) => void;
  onNewNotification: () => void;
  onNewService: () => void;
  onNewScreen: () => void;
  onDeleteReport: (id: string) => Promise<void>;
}) {
  const allItems = [
    ...db.notifications,
    ...db.services,
    ...db.customScreens,
    ...db.schemes,
    ...db.jobs,
  ];
  const publishedCount = allItems.filter((i) => i.published).length;
  const draftCount = allItems.length - publishedCount;

  const stats = [
    { label: 'Total Notifications', bn: 'মোট বিজ্ঞপ্তি', value: db.notifications.length },
    { label: 'Main Services', bn: 'মূল পরিষেবা', value: db.mainServices.length },
    { label: 'Total Sub-Services', bn: 'মোট সাব-পরিষেবা', value: db.services.length },
    { label: 'Total Custom Screens', bn: 'মোট স্ক্রিন', value: db.customScreens.length },
    { label: 'Total Schemes', bn: 'সরকারি প্রকল্প', value: db.schemes.length },
    { label: 'Total Job Alerts', bn: 'চাকরির বিজ্ঞপ্তি', value: db.jobs.length },
    { label: 'Published Items', bn: 'প্রকাশিত', value: publishedCount },
    { label: 'Draft Items', bn: 'খসড়া (ড্রাফট)', value: draftCount },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {stats.map((st) => (
          <div
            key={st.label}
            className="bg-white rounded-2xl border border-slate-200 p-4"
          >
            <p className="text-2xl font-bold text-slate-900 tabular-nums">
              {st.value}
            </p>
            <p className="text-xs font-semibold text-slate-700 mt-1">{st.label}</p>
            <p className="text-[11px] text-slate-500">{st.bn}</p>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3">
        <h2 className="text-sm font-bold text-slate-900">
          Quick Admin Actions · দ্রুত পরিচালনা
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <button
            type="button"
            onClick={onNewNotification}
            className="min-h-[46px] px-3 py-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-bold text-left cursor-pointer"
          >
            + Add Notification
          </button>
          <button
            type="button"
            onClick={onNewService}
            className="min-h-[46px] px-3 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold text-left cursor-pointer"
          >
            + Add Sub-Service
          </button>
          <button
            type="button"
            onClick={onNewScreen}
            className="min-h-[46px] px-3 py-2.5 rounded-xl bg-orange-50 hover:bg-orange-100 text-orange-800 text-xs font-bold text-left cursor-pointer"
          >
            + Add New Screen
          </button>
          <button
            type="button"
            onClick={() => onNavigate('admin-links')}
            className="min-h-[46px] px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold text-left cursor-pointer"
          >
            Manage Direct Links
          </button>
        </div>
      </div>

      {/* Citizen Reports */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3">
        <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <MessageSquareWarning className="w-4 h-4 text-orange-600" />
          <span>Citizen Problem Reports ({db.reports.length})</span>
        </h2>
        {db.reports.length === 0 ? (
          <p className="text-xs text-slate-500">No problem reports submitted yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {db.reports.map((rep) => (
              <div
                key={rep.id}
                className="py-3 flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900">
                    {rep.category} · {rep.userName}
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">{rep.description}</p>
                  <p className="text-[11px] text-slate-400 mt-1 tabular-nums">
                    {rep.createdAt.slice(0, 10)}
                    {rep.contact ? ` · ${rep.contact}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteReport(rep.id)}
                  className="min-h-[36px] px-2.5 rounded-xl bg-red-50 text-red-600 text-xs font-semibold shrink-0"
                >
                  Dismiss
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function ManageNotificationsView({
  notifications,
  onAddNew,
  onEdit,
  onTogglePublish,
  onDelete,
}: {
  notifications: AppNotification[];
  onAddNew: () => void;
  onEdit: (n: AppNotification) => void;
  onTogglePublish: (n: AppNotification) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  const [query, setQuery] = useState('');
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const q = query.trim().toLowerCase();
  const filtered = notifications.filter(
    (n) =>
      !q ||
      n.titleEn.toLowerCase().includes(q) ||
      n.titleBn.toLowerCase().includes(q)
  );

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-3xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search notifications..."
            className="w-full min-h-[42px] pl-9 pr-3 rounded-xl border border-slate-200 text-sm"
          />
        </div>
        <button
          type="button"
          onClick={onAddNew}
          className="min-h-[42px] px-4 rounded-xl bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Add Notification</span>
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center">
          <p className="text-sm font-semibold text-slate-800">
            No notifications yet
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Publish a notification to display it on every user&apos;s Home Screen.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((n) => (
            <div
              key={n.id}
              className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 truncate">
                  {n.titleEn || n.titleBn}
                </p>
                <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                  {n.date} · {n.type} ·{' '}
                  <span
                    className={
                      n.published ? 'text-emerald-700 font-semibold' : 'text-orange-600'
                    }
                  >
                    {n.published ? 'Published' : 'Draft'}
                  </span>
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onTogglePublish(n)}
                  className="min-h-[38px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold"
                >
                  {n.published ? 'Unpublish' : 'Publish'}
                </button>
                <button
                  type="button"
                  onClick={() => onEdit(n)}
                  className="min-h-[38px] min-w-[38px] rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                {confirmId === n.id ? (
                  <button
                    type="button"
                    onClick={async () => {
                      await onDelete(n.id);
                      setConfirmId(null);
                    }}
                    className="min-h-[38px] px-3 rounded-xl bg-red-600 text-white text-xs font-semibold"
                  >
                    Confirm
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmId(n.id)}
                    className="min-h-[38px] min-w-[38px] rounded-xl bg-red-50 text-red-600 flex items-center justify-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ManageServicesAndSubServicesView({
  mainServices,
  services,
  selectedMainId,
  onSelectMain,
  onAddMainService,
  onEditMainService,
  onToggleMainActive,
  onMoveMainOrder,
  onDeleteMainService,
  onAddSubService,
  onEditSubService,
  onUpdateSubService,
  onMoveSubOrder,
  onDeleteSubService,
}: {
  mainServices: MainService[];
  services: GovService[];
  selectedMainId: string;
  onSelectMain: (id: string) => void;
  onAddMainService: () => void;
  onEditMainService: (m: MainService) => void;
  onToggleMainActive: (m: MainService) => Promise<void>;
  onMoveMainOrder: (m: MainService, direction: 'up' | 'down') => Promise<void>;
  onDeleteMainService: (id: string) => Promise<void>;
  onAddSubService: (mainId: string) => void;
  onEditSubService: (s: GovService) => void;
  onUpdateSubService: (
    id: string,
    patch: Partial<GovService>,
    msg: string
  ) => Promise<void>;
  onMoveSubOrder: (
    s: GovService,
    siblings: GovService[],
    direction: 'up' | 'down'
  ) => Promise<void>;
  onDeleteSubService: (id: string) => Promise<void>;
}) {
  const [mainQuery, setMainQuery] = useState('');
  const [subQuery, setSubQuery] = useState('');
  const [confirmMainId, setConfirmMainId] = useState<string | null>(null);
  const [confirmSubId, setConfirmSubId] = useState<string | null>(null);
  const [linkModalService, setLinkModalService] = useState<GovService | null>(null);
  const [linkUrlInput, setLinkUrlInput] = useState('');
  const [linkActiveInput, setLinkActiveInput] = useState(true);
  const [linkButtonType, setLinkButtonType] = useState<ServiceButtonType>('apply');
  const [linkButtonLabelEn, setLinkButtonLabelEn] = useState('');
  const [linkButtonLabelBn, setLinkButtonLabelBn] = useState('');
  const [linkError, setLinkError] = useState('');
  const [savingLink, setSavingLink] = useState(false);

  const sortedMains = [...mainServices].sort(
    (a, b) => a.displayOrder - b.displayOrder
  );
  const mq = mainQuery.trim().toLowerCase();
  const filteredMains = sortedMains.filter(
    (m) =>
      !mq ||
      m.nameEn.toLowerCase().includes(mq) ||
      m.nameBn.toLowerCase().includes(mq)
  );

  const activeMain =
    sortedMains.find((m) => m.id === selectedMainId) || sortedMains[0] || null;

  const parentSubServices = activeMain
    ? services
        .filter((s) => s.categoryId === activeMain.id)
        .sort((a, b) => (a.displayOrder ?? 1) - (b.displayOrder ?? 1))
    : [];

  const sq = subQuery.trim().toLowerCase();
  const filteredSubs = parentSubServices.filter(
    (s) =>
      !sq ||
      s.nameEn.toLowerCase().includes(sq) ||
      s.nameBn.toLowerCase().includes(sq)
  );

  const openDirectLinkModal = (s: GovService) => {
    const curType = s.buttonType || 'apply';
    const preset = getButtonPreset(curType);
    setLinkModalService(s);
    setLinkUrlInput(s.officialLink || '');
    setLinkActiveInput(Boolean(s.officialLink) ? s.linkActive : true);
    setLinkButtonType(curType);
    setLinkButtonLabelEn(s.buttonLabelEn || preset.defaultEn);
    setLinkButtonLabelBn(s.buttonLabelBn || preset.defaultBn);
    setLinkError('');
  };

  const handleModalButtonTypeChange = (nextType: ServiceButtonType) => {
    const prevPreset = getButtonPreset(linkButtonType);
    const nextPreset = getButtonPreset(nextType);
    setLinkButtonType(nextType);
    if (
      !linkButtonLabelEn.trim() ||
      linkButtonLabelEn.trim() === prevPreset.defaultEn ||
      SERVICE_BUTTON_PRESETS.some((p) => p.defaultEn === linkButtonLabelEn.trim())
    ) {
      setLinkButtonLabelEn(nextPreset.defaultEn);
    }
    if (
      !linkButtonLabelBn.trim() ||
      linkButtonLabelBn.trim() === prevPreset.defaultBn ||
      SERVICE_BUTTON_PRESETS.some((p) => p.defaultBn === linkButtonLabelBn.trim())
    ) {
      setLinkButtonLabelBn(nextPreset.defaultBn);
    }
  };

  const handleSaveDirectLink = async (e: FormEvent) => {
    e.preventDefault();
    if (!linkModalService) return;
    const trimmed = linkUrlInput.trim();
    if (trimmed) {
      try {
        const parsed = new URL(trimmed);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          setLinkError('URL must start with http:// or https://');
          return;
        }
      } catch {
        setLinkError('Please enter a valid HTTP or HTTPS official URL.');
        return;
      }
    }
    setSavingLink(true);
    setLinkError('');
    try {
      await onUpdateSubService(
        linkModalService.id,
        {
          officialLink: trimmed,
          linkActive: trimmed ? linkActiveInput : false,
          buttonType: linkButtonType,
          buttonLabelEn: linkButtonLabelEn.trim(),
          buttonLabelBn: linkButtonLabelBn.trim(),
        },
        trimmed
          ? 'Action button & direct link updated'
          : 'Action button saved (official link removed)'
      );
      setLinkModalService(null);
    } catch (err) {
      setLinkError(err instanceof Error ? err.message : 'Failed to save link');
    } finally {
      setSavingLink(false);
    }
  };

  const handleDeleteDirectLink = async () => {
    if (!linkModalService) return;
    setSavingLink(true);
    setLinkError('');
    try {
      await onUpdateSubService(
        linkModalService.id,
        { officialLink: '', linkActive: false },
        'Official direct link deleted'
      );
      setLinkModalService(null);
    } catch (err) {
      setLinkError(err instanceof Error ? err.message : 'Failed to remove link');
    } finally {
      setSavingLink(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Header */}
      <div className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Manage Services & Sub-Services
          </h2>
          <p className="text-xs text-slate-500">
            পরিষেবা ও সাব-পরিষেবা পরিচালনা — যেকোনো মূল পরিষেবা বেছে সাব-পরিষেবা ও অফিসিয়াল লিংক পরিচালনা করুন
          </p>
        </div>
        <button
          type="button"
          onClick={onAddMainService}
          className="min-h-[42px] px-4 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Main Service</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Column: All Main Services */}
        <section className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900 tabular-nums">
              Main Services ({sortedMains.length})
            </h3>
            <span className="text-[11px] text-slate-500">মূল পরিষেবা তালিকা</span>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={mainQuery}
              onChange={(e) => setMainQuery(e.target.value)}
              placeholder="Filter main services..."
              className="w-full min-h-[42px] pl-9 pr-3 rounded-xl border border-slate-200 text-sm"
            />
          </div>

          <div className="space-y-2 max-h-[65vh] overflow-y-auto pr-0.5">
            {filteredMains.map((m, idx) => {
              const isSelected = activeMain?.id === m.id;
              const childCount = services.filter((s) => s.categoryId === m.id).length;
              return (
                <div
                  key={m.id}
                  className={`rounded-2xl border p-3 transition-colors ${
                    isSelected
                      ? 'border-blue-600 bg-blue-50/60'
                      : 'border-slate-200 bg-white hover:border-blue-300'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectMain(m.id)}
                    className="w-full text-left flex items-center gap-3 cursor-pointer"
                  >
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'bg-blue-700 text-white'
                          : 'bg-blue-50 text-blue-700'
                      }`}
                    >
                      <DynamicIcon name={m.iconName} className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {m.nameEn}
                      </p>
                      <p className="text-xs text-slate-600 truncate">{m.nameBn}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                        Order #{m.displayOrder} · {childCount} sub-services ·{' '}
                        <span
                          className={
                            m.active
                              ? 'text-emerald-700 font-semibold'
                              : 'text-orange-600 font-semibold'
                          }
                        >
                          {m.active ? 'Active' : 'Inactive'}
                        </span>
                      </p>
                    </div>
                    <ChevronRight
                      className={`w-4 h-4 shrink-0 ${
                        isSelected ? 'text-blue-700' : 'text-slate-400'
                      }`}
                    />
                  </button>

                  <div className="mt-2.5 pt-2.5 border-t border-slate-100 flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={idx === 0 || Boolean(mq)}
                      onClick={() => onMoveMainOrder(m, 'up')}
                      aria-label="Move main service up"
                      className="min-h-[34px] min-w-[34px] rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-700 flex items-center justify-center cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === filteredMains.length - 1 || Boolean(mq)}
                      onClick={() => onMoveMainOrder(m, 'down')}
                      aria-label="Move main service down"
                      className="min-h-[34px] min-w-[34px] rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-700 flex items-center justify-center cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditMainService(m)}
                      className="min-h-[34px] px-2.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleMainActive(m)}
                      className="min-h-[34px] px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      {m.active ? (
                        <Pause className="w-3 h-3" />
                      ) : (
                        <Play className="w-3 h-3" />
                      )}
                      <span>{m.active ? 'Deactivate' : 'Activate'}</span>
                    </button>
                    {confirmMainId === m.id ? (
                      <button
                        type="button"
                        onClick={async () => {
                          await onDeleteMainService(m.id);
                          setConfirmMainId(null);
                        }}
                        className="min-h-[34px] px-2.5 rounded-lg bg-red-600 text-white text-[11px] font-semibold cursor-pointer"
                      >
                        Confirm Delete
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmMainId(m.id)}
                        aria-label={`Delete ${m.nameEn}`}
                        className="min-h-[34px] min-w-[34px] rounded-lg bg-red-50 hover:bg-red-100 text-red-600 flex items-center justify-center cursor-pointer ml-auto"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Right Column: Sub-Services of Selected Main Service */}
        <section className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-4 sm:p-5 space-y-4">
          {!activeMain ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Add or select a Main Service to manage its Sub-Services.
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-100">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                    <DynamicIcon name={activeMain.iconName} className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base font-bold text-slate-900 truncate">
                      {activeMain.nameEn}
                    </h3>
                    <p className="text-xs font-medium text-blue-700 truncate">
                      {activeMain.nameBn}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                      {parentSubServices.length} Sub-Services ·{' '}
                      {activeMain.active ? 'Main Service Active' : 'Main Service Inactive'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onAddSubService(activeMain.id)}
                  className="min-h-[42px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Sub-Service</span>
                </button>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={subQuery}
                  onChange={(e) => setSubQuery(e.target.value)}
                  placeholder={`Search sub-services in ${activeMain.nameEn}...`}
                  className="w-full min-h-[42px] pl-9 pr-3 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              {filteredSubs.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/60 p-6 text-center space-y-2">
                  <p className="text-sm font-semibold text-slate-800">
                    No sub-services in {activeMain.nameEn} yet
                  </p>
                  <p className="text-xs text-slate-500">
                    এই মূল পরিষেবার অধীনে নতুন সাব-পরিষেবা যোগ করতে উপরের &ldquo;+ Add Sub-Service&rdquo; বোতামে ক্লিক করুন।
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredSubs.map((s, idx) => {
                    const hasValidUrl = Boolean(s.officialLink?.trim());
                    const isLinkEnabled = hasValidUrl && s.linkActive !== false;
                    return (
                      <div
                        key={s.id}
                        className="rounded-2xl border border-slate-200 p-4 space-y-3 bg-white"
                      >
                        <div className="flex items-start gap-3">
                          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                            <DynamicIcon name={s.iconName} className="w-5 h-5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold text-slate-900">
                              {s.nameEn}
                            </p>
                            <p className="text-xs text-slate-600">{s.nameBn}</p>
                            <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
                              Order #{s.displayOrder ?? idx + 1} ·{' '}
                              <span
                                className={
                                  s.active
                                    ? 'text-emerald-700 font-semibold'
                                    : 'text-orange-600 font-semibold'
                                }
                              >
                                {s.active ? 'Active' : 'Inactive'}
                              </span>{' '}
                              ·{' '}
                              <span
                                className={
                                  s.published
                                    ? 'text-blue-700 font-semibold'
                                    : 'text-slate-500'
                                }
                              >
                                {s.published ? 'Published' : 'Unpublished'}
                              </span>
                            </p>
                            <p className="text-[11px] mt-1 flex items-center gap-1.5 text-slate-700 font-medium truncate">
                              <ActionButtonIcon
                                buttonType={s.buttonType || 'apply'}
                                className="w-3.5 h-3.5 shrink-0 text-blue-700"
                              />
                              <span className="truncate">
                                Button:{' '}
                                {
                                  resolveActionButtonDisplay({
                                    buttonType: s.buttonType || 'apply',
                                    buttonLabelEn: s.buttonLabelEn,
                                    buttonLabelBn: s.buttonLabelBn,
                                  }).combined
                                }
                              </span>
                            </p>
                            <p className="text-[11px] mt-0.5 flex items-center gap-1.5 text-slate-600 truncate">
                              <Globe className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                              {hasValidUrl ? (
                                <span className="truncate">
                                  {isLinkEnabled ? 'Active Link: ' : 'Link Paused: '}
                                  {s.officialLink}
                                </span>
                              ) : (
                                <span className="text-slate-400">
                                  Official link not available yet
                                </span>
                              )}
                            </p>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={idx === 0 || Boolean(sq)}
                              onClick={() => onMoveSubOrder(s, filteredSubs, 'up')}
                              aria-label="Move sub-service up"
                              className="min-h-[34px] min-w-[34px] rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-700 flex items-center justify-center cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === filteredSubs.length - 1 || Boolean(sq)}
                              onClick={() => onMoveSubOrder(s, filteredSubs, 'down')}
                              aria-label="Move sub-service down"
                              className="min-h-[34px] min-w-[34px] rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-700 flex items-center justify-center cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Required Action Buttons */}
                        <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onEditSubService(s)}
                            className="min-h-[38px] px-3 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => openDirectLinkModal(s)}
                            className="min-h-[38px] px-3 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                          >
                            <Link2 className="w-3.5 h-3.5" />
                            <span>Manage Direct Link</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              onUpdateSubService(
                                s.id,
                                { active: !s.active },
                                s.active
                                  ? 'Sub-Service deactivated'
                                  : 'Sub-Service activated'
                              )
                            }
                            className="min-h-[38px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                          >
                            {s.active ? (
                              <Pause className="w-3.5 h-3.5" />
                            ) : (
                              <Play className="w-3.5 h-3.5" />
                            )}
                            <span>{s.active ? 'Deactivate' : 'Activate'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              onUpdateSubService(
                                s.id,
                                { published: !s.published },
                                s.published
                                  ? 'Sub-Service unpublished'
                                  : 'Sub-Service published'
                              )
                            }
                            className="min-h-[38px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold cursor-pointer"
                          >
                            {s.published ? 'Unpublish' : 'Publish'}
                          </button>

                          {confirmSubId === s.id ? (
                            <button
                              type="button"
                              onClick={async () => {
                                await onDeleteSubService(s.id);
                                setConfirmSubId(null);
                              }}
                              className="min-h-[38px] px-3 rounded-xl bg-red-600 text-white text-xs font-semibold cursor-pointer ml-auto"
                            >
                              Confirm Delete
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmSubId(s.id)}
                              className="min-h-[38px] px-3 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 text-xs font-semibold flex items-center gap-1.5 cursor-pointer ml-auto"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </section>
      </div>

      {/* Sub-Service Direct Link & Action Button Modal */}
      {linkModalService && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveDirectLink}
            className="w-full max-w-xl bg-white rounded-3xl p-5 sm:p-6 space-y-4 shadow-xl my-4"
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="min-w-0">
                <h3 className="text-base font-bold text-slate-900">
                  Manage Action Button & Direct Link
                </h3>
                <p className="text-xs text-slate-500 truncate">
                  {linkModalService.nameEn} · {linkModalService.nameBn}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLinkModalService(null)}
                className="min-h-[36px] min-w-[36px] rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Button Type / Action Type
                </label>
                <select
                  value={linkButtonType}
                  onChange={(e) =>
                    handleModalButtonTypeChange(e.target.value as ServiceButtonType)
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
                  value={linkButtonLabelEn}
                  onChange={(e) => setLinkButtonLabelEn(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Button Text (Bengali)
                </label>
                <input
                  type="text"
                  value={linkButtonLabelBn}
                  onChange={(e) => setLinkButtonLabelBn(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Official Government URL (http:// or https://)
              </label>
              <input
                type="url"
                value={linkUrlInput}
                onChange={(e) => setLinkUrlInput(e.target.value)}
                placeholder="https://official-portal.gov.in"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Leave empty or delete link to show &ldquo;Official link not available yet&rdquo; to citizens with button disabled.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Enable / Disable Action Button
              </label>
              <select
                value={linkActiveInput ? 'active' : 'inactive'}
                onChange={(e) => setLinkActiveInput(e.target.value === 'active')}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="active">Enabled (Show active button)</option>
                <option value="inactive">Disabled (Keep button disabled)</option>
              </select>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3 space-y-2">
              <p className="text-[11px] font-bold text-slate-700">
                Customer Button Preview · কাস্টমার বাটন প্রিভিউ
              </p>
              <OfficialLinkAction
                directUrl={linkUrlInput.trim()}
                directLinkActive={linkActiveInput}
                language="bn"
                buttonType={linkButtonType}
                buttonLabelEn={linkButtonLabelEn}
                buttonLabelBn={linkButtonLabelBn}
                previewOnly
              />
            </div>

            {linkError && (
              <p className="text-xs font-semibold text-red-600">{linkError}</p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              {linkModalService.officialLink ? (
                <button
                  type="button"
                  disabled={savingLink}
                  onClick={handleDeleteDirectLink}
                  className="min-h-[42px] px-3.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Link</span>
                </button>
              ) : (
                <span />
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setLinkModalService(null)}
                  className="min-h-[42px] px-4 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingLink}
                  className="min-h-[42px] px-5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
                >
                  {savingLink ? 'Saving...' : 'Save Button & Link'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function ManageScreensView({
  screens,
  onAddNew,
  onEdit,
  onToggleVisible,
  onTogglePublish,
  onDelete,
}: {
  screens: CustomScreen[];
  onAddNew: () => void;
  onEdit: (c: CustomScreen) => void;
  onToggleVisible: (c: CustomScreen) => Promise<void>;
  onTogglePublish: (c: CustomScreen) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  const [query, setQuery] = useState('');
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const q = query.trim().toLowerCase();
  const filtered = screens.filter(
    (c) =>
      !q ||
      c.nameEn.toLowerCase().includes(q) ||
      c.nameBn.toLowerCase().includes(q)
  );

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-3xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search custom screens..."
            className="w-full min-h-[42px] pl-9 pr-3 rounded-xl border border-slate-200 text-sm"
          />
        </div>
        <button
          type="button"
          onClick={onAddNew}
          className="min-h-[42px] px-4 rounded-xl bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Screen</span>
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center">
          <p className="text-sm font-semibold text-slate-800">
            No custom screens created yet
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Create dynamic screens that automatically appear inside any selected
            category.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((c) => (
            <div
              key={c.id}
              className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 truncate">
                  {c.nameEn}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Category: {c.parentCategory} · {c.screenType} ·{' '}
                  {c.visible ? 'Visible' : 'Hidden'} ·{' '}
                  <span
                    className={
                      c.published ? 'text-emerald-700 font-semibold' : 'text-orange-600'
                    }
                  >
                    {c.published ? 'Published' : 'Draft'}
                  </span>
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onToggleVisible(c)}
                  aria-label="Toggle visibility"
                  className="min-h-[38px] min-w-[38px] rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center"
                >
                  {c.visible ? (
                    <Eye className="w-4 h-4" />
                  ) : (
                    <EyeOff className="w-4 h-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onTogglePublish(c)}
                  className="min-h-[38px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold"
                >
                  {c.published ? 'Unpublish' : 'Publish'}
                </button>
                <button
                  type="button"
                  onClick={() => onEdit(c)}
                  className="min-h-[38px] min-w-[38px] rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                {confirmId === c.id ? (
                  <button
                    type="button"
                    onClick={async () => {
                      await onDelete(c.id);
                      setConfirmId(null);
                    }}
                    className="min-h-[38px] px-3 rounded-xl bg-red-600 text-white text-xs font-semibold"
                  >
                    Confirm
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmId(c.id)}
                    className="min-h-[38px] min-w-[38px] rounded-xl bg-red-50 text-red-600 flex items-center justify-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ManageSchemesView({
  schemes,
  onAddNew,
  onEdit,
  onTogglePublish,
  onDelete,
}: {
  schemes: GovScheme[];
  onAddNew: () => void;
  onEdit: (s: GovScheme) => void;
  onTogglePublish: (s: GovScheme) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  const [query, setQuery] = useState('');
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const q = query.trim().toLowerCase();
  const filtered = schemes.filter(
    (s) =>
      !q ||
      s.nameEn.toLowerCase().includes(q) ||
      s.nameBn.toLowerCase().includes(q)
  );

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-3xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search schemes..."
            className="w-full min-h-[42px] pl-9 pr-3 rounded-xl border border-slate-200 text-sm"
          />
        </div>
        <button
          type="button"
          onClick={onAddNew}
          className="min-h-[42px] px-4 rounded-xl bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Add Scheme</span>
        </button>
      </div>

      <div className="space-y-2.5">
        {filtered.map((s) => (
          <div
            key={s.id}
            className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 truncate">
                {s.nameEn}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                {s.nameBn} ·{' '}
                <span
                  className={
                    s.published ? 'text-emerald-700 font-semibold' : 'text-orange-600'
                  }
                >
                  {s.published ? 'Published' : 'Draft'}
                </span>
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onTogglePublish(s)}
                className="min-h-[38px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold"
              >
                {s.published ? 'Unpublish' : 'Publish'}
              </button>
              <button
                type="button"
                onClick={() => onEdit(s)}
                className="min-h-[38px] min-w-[38px] rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center"
              >
                <Edit3 className="w-4 h-4" />
              </button>
              {confirmId === s.id ? (
                <button
                  type="button"
                  onClick={async () => {
                    await onDelete(s.id);
                    setConfirmId(null);
                  }}
                  className="min-h-[38px] px-3 rounded-xl bg-red-600 text-white text-xs font-semibold"
                >
                  Confirm
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmId(s.id)}
                  className="min-h-[38px] min-w-[38px] rounded-xl bg-red-50 text-red-600 flex items-center justify-center"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ManageJobsView({
  jobs,
  onAddNew,
  onEdit,
  onTogglePublish,
  onDelete,
}: {
  jobs: JobAlert[];
  onAddNew: () => void;
  onEdit: (j: JobAlert) => void;
  onTogglePublish: (j: JobAlert) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  const [query, setQuery] = useState('');
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const q = query.trim().toLowerCase();
  const filtered = jobs.filter(
    (j) =>
      !q ||
      j.titleEn.toLowerCase().includes(q) ||
      j.titleBn.toLowerCase().includes(q) ||
      j.department.toLowerCase().includes(q)
  );

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-3xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search job alerts..."
            className="w-full min-h-[42px] pl-9 pr-3 rounded-xl border border-slate-200 text-sm"
          />
        </div>
        <button
          type="button"
          onClick={onAddNew}
          className="min-h-[42px] px-4 rounded-xl bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Add Job Alert</span>
        </button>
      </div>

      <div className="space-y-2.5">
        {filtered.map((j) => (
          <div
            key={j.id}
            className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 truncate">
                {j.titleEn}
              </p>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {j.department} · Last Date: {j.lastDate || 'TBA'} ·{' '}
                <span
                  className={
                    j.published ? 'text-emerald-700 font-semibold' : 'text-orange-600'
                  }
                >
                  {j.published ? 'Published' : 'Draft'}
                </span>
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onTogglePublish(j)}
                className="min-h-[38px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold"
              >
                {j.published ? 'Unpublish' : 'Publish'}
              </button>
              <button
                type="button"
                onClick={() => onEdit(j)}
                className="min-h-[38px] min-w-[38px] rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center"
              >
                <Edit3 className="w-4 h-4" />
              </button>
              {confirmId === j.id ? (
                <button
                  type="button"
                  onClick={async () => {
                    await onDelete(j.id);
                    setConfirmId(null);
                  }}
                  className="min-h-[38px] px-3 rounded-xl bg-red-600 text-white text-xs font-semibold"
                >
                  Confirm
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmId(j.id)}
                  className="min-h-[38px] min-w-[38px] rounded-xl bg-red-50 text-red-600 flex items-center justify-center"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ManageCustomersView({
  onToast,
}: {
  onToast: (msg: string, type?: 'success' | 'error') => void;
}) {
  const [query, setQuery] = useState('');
  const [customers, setCustomers] = useState<AdminCustomerSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<AdminCustomerDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [tempPassword, setTempPassword] = useState('');
  const [resetting, setResetting] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const loadCustomers = async (searchText = query) => {
    setLoading(true);
    try {
      const res = await api.fetchAdminCustomers(searchText);
      setCustomers(res.customers);
    } catch (err) {
      onToast(
        err instanceof Error ? err.message : 'Failed to load customers',
        'error'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadCustomers('');
  }, []);

  const openDetail = async (id: string) => {
    setLoadingDetail(true);
    setTempPassword('');
    try {
      const res = await api.fetchAdminCustomerDetail(id);
      setSelected(res.customer);
    } catch (err) {
      onToast(
        err instanceof Error ? err.message : 'Failed to load customer details',
        'error'
      );
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleToggleStatus = async (c: AdminCustomerSummary | AdminCustomerDetail) => {
    const nextActive = !c.active;
    setUpdatingStatus(true);
    try {
      const res = await api.updateAdminCustomerStatus(c.id, nextActive);
      onToast(
        nextActive
          ? 'Customer account activated'
          : 'Customer account deactivated'
      );
      await loadCustomers(query);
      if (selected?.id === c.id) {
        setSelected(res.customer);
      }
    } catch (err) {
      onToast(
        err instanceof Error ? err.message : 'Failed to update status',
        'error'
      );
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleResetTempPassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    if (tempPassword.length < 8) {
      onToast('Temporary password must be at least 8 characters', 'error');
      return;
    }
    setResetting(true);
    try {
      const res = await api.resetAdminCustomerPassword(selected.id, tempPassword);
      setSelected(res.customer);
      setTempPassword('');
      onToast('Temporary password set. Share securely with the customer.');
    } catch (err) {
      onToast(
        err instanceof Error ? err.message : 'Failed to reset password',
        'error'
      );
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Customer ID Management · গ্রাহকের আইডি পরিচালনা
            </h2>
            <p className="text-xs text-slate-500">
              Search registered customers, review documents &amp; applications, toggle access, or set a temporary reset password.
            </p>
          </div>
          <span className="text-xs font-bold text-blue-800 tabular-nums">
            Total: {customers.length}
          </span>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void loadCustomers(query);
          }}
          className="flex flex-wrap gap-2"
        >
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by Mobile Number, Name, or Customer ID..."
              className="w-full min-h-[42px] pl-9 pr-3 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <button
            type="submit"
            className="min-h-[42px] px-4 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
          >
            Search
          </button>
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                void loadCustomers('');
              }}
              className="min-h-[42px] px-3 rounded-xl border border-slate-200 text-xs font-semibold"
            >
              Reset
            </button>
          )}
        </form>
      </div>

      {loading ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center text-xs text-slate-500">
          Loading customer accounts...
        </div>
      ) : customers.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center space-y-1.5">
          <Users className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-sm font-bold text-slate-800">No customer accounts found</p>
          <p className="text-xs text-slate-500">
            Customers who register via Digital Sathi appear here automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {customers.map((c) => (
            <div
              key={c.id}
              className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-bold text-slate-900">{c.fullName}</p>
                  <span
                    className={`text-[11px] font-bold ${
                      c.active ? 'text-emerald-700' : 'text-red-600'
                    }`}
                  >
                    {c.active ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <p className="text-xs text-slate-600 tabular-nums">
                  ID: <strong>{c.id}</strong> · Mobile: <strong>{c.mobile}</strong>
                </p>
                <p className="text-[11px] text-slate-500 tabular-nums">
                  Created: {c.createdAt.slice(0, 10)} · Last Login:{' '}
                  {c.lastLoginAt ? c.lastLoginAt.slice(0, 16).replace('T', ' ') : 'Never'} ·{' '}
                  {c.applicationsCount} Apps · {c.documentsCount} Docs
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={updatingStatus}
                  onClick={() => void handleToggleStatus(c)}
                  className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold cursor-pointer ${
                    c.active
                      ? 'bg-orange-50 text-orange-800 hover:bg-orange-100'
                      : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                  }`}
                >
                  {c.active ? 'Deactivate' : 'Activate'}
                </button>
                <button
                  type="button"
                  onClick={() => void openDetail(c.id)}
                  className="min-h-[38px] px-3.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Details</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {(loadingDetail || selected) && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-5 shadow-2xl">
            {loadingDetail || !selected ? (
              <p className="text-sm text-slate-600 py-8 text-center">
                Loading customer details...
              </p>
            ) : (
              <>
                <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      {selected.fullName}
                    </h3>
                    <p className="text-xs text-slate-500 tabular-nums">
                      Customer ID: {selected.id} ·{' '}
                      <span
                        className={
                          selected.active
                            ? 'text-emerald-700 font-bold'
                            : 'text-red-600 font-bold'
                        }
                      >
                        {selected.active ? 'Active' : 'Inactive'}
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    className="min-h-[36px] min-w-[36px] rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 rounded-2xl border border-slate-200 p-4">
                  <p className="flex items-center gap-1.5 text-slate-700 tabular-nums">
                    <Phone className="w-3.5 h-3.5 text-blue-700" />
                    <span>
                      Mobile: <strong>{selected.mobile}</strong>
                    </span>
                  </p>
                  <p className="text-slate-700">
                    District: <strong>{selected.district || 'Not set'}</strong>
                  </p>
                  <p className="text-slate-700 truncate">
                    Email: <strong>{selected.email || 'Not set'}</strong>
                  </p>
                  <p className="text-slate-700 tabular-nums">
                    Registered: <strong>{selected.createdAt.slice(0, 10)}</strong>
                  </p>
                  <p className="text-slate-700 tabular-nums sm:col-span-2">
                    Last Login:{' '}
                    <strong>
                      {selected.lastLoginAt
                        ? selected.lastLoginAt.slice(0, 19).replace('T', ' ')
                        : 'Never'}
                    </strong>
                  </p>
                  {selected.address && (
                    <p className="text-slate-700 sm:col-span-2">
                      Address: <strong>{selected.address}</strong>
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 p-4">
                  <div>
                    <p className="text-xs font-bold text-slate-900">
                      Account Status Control
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Deactivating blocks login immediately.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={updatingStatus}
                    onClick={() => void handleToggleStatus(selected)}
                    className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold cursor-pointer ${
                      selected.active
                        ? 'bg-red-50 text-red-700 hover:bg-red-100'
                        : 'bg-emerald-600 text-white hover:bg-emerald-700'
                    }`}
                  >
                    {selected.active ? 'Deactivate Account' : 'Activate Account'}
                  </button>
                </div>

                <form
                  onSubmit={handleResetTempPassword}
                  className="rounded-2xl border border-orange-200 bg-orange-50/50 p-4 space-y-2.5"
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                    <KeyRound className="w-4 h-4 text-orange-600" />
                    <span>Set Temporary Reset Password (Support Fallback)</span>
                  </div>
                  <p className="text-[11px] text-slate-600">
                    Original customer passwords are never visible. Set a temporary password (min 8 chars) if the customer forgot their Recovery PIN.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      value={tempPassword}
                      onChange={(e) => setTempPassword(e.target.value)}
                      placeholder="New temporary password (min 8 chars)"
                      minLength={8}
                      className="flex-1 min-w-[200px] min-h-[40px] px-3 rounded-xl border border-slate-300 bg-white text-xs"
                    />
                    <button
                      type="submit"
                      disabled={resetting}
                      className="min-h-[40px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                    >
                      {resetting ? 'Setting...' : 'Set Temporary Password'}
                    </button>
                  </div>
                </form>

                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-slate-900">
                    Application History ({selected.applications.length})
                  </h4>
                  {selected.applications.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      No application history recorded yet.
                    </p>
                  ) : (
                    <div className="space-y-1.5 max-h-48 overflow-y-auto">
                      {selected.applications.map((app) => (
                        <div
                          key={app.id}
                          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                        >
                          <p className="font-semibold text-slate-900">{app.titleEn}</p>
                          <p className="text-slate-600 tabular-nums">
                            Ref: {app.applicationNumber} · Status: {app.status} ·{' '}
                            {app.updatedAt.slice(0, 10)}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-slate-900">
                    Uploaded Documents ({selected.documents.length})
                  </h4>
                  {selected.documents.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      No documents uploaded yet.
                    </p>
                  ) : (
                    <div className="space-y-1.5 max-h-48 overflow-y-auto">
                      {selected.documents.map((doc) => (
                        <div
                          key={doc.id}
                          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900 truncate">
                              {doc.name}
                            </p>
                            <p className="text-[11px] text-slate-500 tabular-nums">
                              {doc.category} · {doc.mimeType} ·{' '}
                              {Math.round(doc.size / 1024)} KB ·{' '}
                              {doc.createdAt.slice(0, 10)}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
