import { useCallback, useEffect, useState } from 'react';
import { BottomNav, ToastBanner } from './components/SharedUI.tsx';
import { INITIAL_SEED_DB } from './data/seedData.ts';
import { AdminPanelShell } from './screens/AdminPanelShell.tsx';
import {
  AdminLoginScreen,
  LoginScreen,
  MaintenanceScreen,
} from './screens/AuthScreens.tsx';
import {
  DigitalLockerScreen,
  DocumentUploadScreen,
  DocumentViewerScreen,
} from './screens/DigitalLockerScreens.tsx';
import {
  HomeScreen,
  NotificationCenterScreen,
  NotificationDetailsScreen,
} from './screens/HomeAndNotifications.tsx';
import {
  AboutAppScreen,
  ApplicationHistoryScreen,
  HelpSupportScreen,
  LanguageScreen,
  MyProfileScreen,
  NotificationSettingsScreen,
  PrivacySecurityScreen,
  ProfileInfoScreen,
  ReportProblemScreen,
  SavedFormsScreen,
  SettingsScreen,
} from './screens/ProfileScreens.tsx';
import {
  CustomScreenDetailsScreen,
  GovSchemesScreen,
  JobAlertsScreen,
  JobDetailsScreen,
  SchemeDetailsScreen,
  ServiceCategoryScreen,
  ServiceDetailsScreen,
  ServiceMainScreen,
} from './screens/ServicesScreens.tsx';
import type {
  AppDatabase,
  AppNotification,
  CustomScreen,
  CustomerAccountPublic,
  GovScheme,
  GovService,
  JobAlert,
  Language,
  LockerCategoryId,
  LockerDocument,
  MainTab,
  ScreenName,
  ServiceCategoryId,
} from './types.ts';
import * as api from './utils/api.ts';

const LS_LANGUAGE = 'digital_sathi_language';
const LS_READ_NOTIFS = 'digital_sathi_read_notifs';
const LS_LARGE_TEXT = 'digital_sathi_large_text';
const LS_IMPORTANT_FIRST = 'digital_sathi_important_first';

export default function App() {
  const [customer, setCustomer] = useState<CustomerAccountPublic | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);

  const [language, setLanguage] = useState<Language>(() => {
    const saved = localStorage.getItem(LS_LANGUAGE);
    return saved === 'en' ? 'en' : 'bn';
  });
  const [readIds, setReadIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(LS_READ_NOTIFS);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [isLockerUnlocked, setIsLockerUnlocked] = useState<boolean>(true);
  const [largeText, setLargeText] = useState<boolean>(
    () => localStorage.getItem(LS_LARGE_TEXT) === 'true'
  );
  const [importantFirst, setImportantFirst] = useState<boolean>(
    () => localStorage.getItem(LS_IMPORTANT_FIRST) === 'true'
  );

  const [adminId, setAdminId] = useState<string | null>(null);
  const [adminDb, setAdminDb] = useState<AppDatabase | null>(null);

  const [publicData, setPublicData] = useState<Omit<AppDatabase, 'reports'>>({
    notifications: INITIAL_SEED_DB.notifications,
    mainServices: INITIAL_SEED_DB.mainServices,
    services: INITIAL_SEED_DB.services,
    customScreens: INITIAL_SEED_DB.customScreens,
    directLinks: INITIAL_SEED_DB.directLinks,
    schemes: INITIAL_SEED_DB.schemes,
    jobs: INITIAL_SEED_DB.jobs,
    settings: INITIAL_SEED_DB.settings,
  });
  const [loadingPublic, setLoadingPublic] = useState(true);

  const [screen, setScreen] = useState<ScreenName>('login');
  const [history, setHistory] = useState<ScreenName[]>([]);
  const [activeTab, setActiveTab] = useState<MainTab>('home');

  // Selection states for detail screens
  const [selectedCategoryId, setSelectedCategoryId] =
    useState<ServiceCategoryId>('aadhaar');
  const [selectedService, setSelectedService] = useState<GovService | null>(null);
  const [selectedCustomScreen, setSelectedCustomScreen] =
    useState<CustomScreen | null>(null);
  const [selectedNotification, setSelectedNotification] =
    useState<AppNotification | null>(null);
  const [selectedScheme, setSelectedScheme] = useState<GovScheme | null>(null);
  const [selectedJob, setSelectedJob] = useState<JobAlert | null>(null);

  // Digital Locker state
  const [uploadDefaultCategory, setUploadDefaultCategory] =
    useState<LockerCategoryId>('aadhaar');
  const [viewingDoc, setViewingDoc] = useState<LockerDocument | null>(null);

  // Toast feedback
  const [toast, setToast] = useState<{
    message: string;
    type: 'success' | 'error';
  } | null>(null);

  const showToast = useCallback(
    (message: string, type: 'success' | 'error' = 'success') => {
      setToast({ message, type });
      setTimeout(() => {
        setToast((cur) => (cur?.message === message ? null : cur));
      }, 3400);
    },
    []
  );

  const loadPublic = useCallback(async () => {
    try {
      const data = await api.fetchPublicData();
      setPublicData(data);
    } catch {
      // Keep cached data if offline
    } finally {
      setLoadingPublic(false);
    }
  }, []);

  const loadAdmin = useCallback(async () => {
    const data = await api.fetchAdminData();
    setAdminDb(data);
  }, []);

  useEffect(() => {
    void loadPublic();

    let mounted = true;
    Promise.allSettled([api.checkAdminSession(), api.checkCustomerSession()])
      .then(async ([adminRes, custRes]) => {
        if (!mounted) return;
        let restoredAdmin = false;
        if (
          adminRes.status === 'fulfilled' &&
          adminRes.value.authenticated &&
          adminRes.value.adminId
        ) {
          setAdminId(adminRes.value.adminId);
          await loadAdmin();
          setScreen('admin-dashboard');
          restoredAdmin = true;
        }
        if (
          custRes.status === 'fulfilled' &&
          custRes.value.authenticated &&
          custRes.value.customer
        ) {
          setCustomer(custRes.value.customer);
          setIsLockerUnlocked(!custRes.value.customer.lockerPinHash);
          if (!restoredAdmin) {
            setScreen('home');
          }
        }
      })
      .finally(() => {
        if (mounted) setCheckingSession(false);
      });

    return () => {
      mounted = false;
    };
  }, [loadPublic, loadAdmin]);

  // Poll dynamic updates every 30s for live citizen sync
  useEffect(() => {
    const timer = setInterval(() => {
      void loadPublic();
    }, 30000);
    return () => clearInterval(timer);
  }, [loadPublic]);

  const navigateTo = useCallback(
    (next: ScreenName) => {
      setHistory((prev) => [...prev, screen]);
      setScreen(next);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    },
    [screen]
  );

  const goBack = useCallback(() => {
    setHistory((prev) => {
      if (prev.length === 0) {
        setScreen(activeTab);
        return prev;
      }
      const copy = [...prev];
      const last = copy.pop()!;
      setScreen(last);
      return copy;
    });
  }, [activeTab]);

  const handleSelectTab = (tab: MainTab) => {
    setActiveTab(tab);
    setHistory([]);
    setScreen(tab);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const markNotifRead = (id: string) => {
    setReadIds((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      localStorage.setItem(LS_READ_NOTIFS, JSON.stringify(next));
      return next;
    });
  };

  const markAllNotifsRead = () => {
    const allIds = publicData.notifications.map((n) => n.id);
    setReadIds(allIds);
    localStorage.setItem(LS_READ_NOTIFS, JSON.stringify(allIds));
  };

  const handleEnterApp = (loggedInCustomer: CustomerAccountPublic) => {
    setCustomer(loggedInCustomer);
    setIsLockerUnlocked(!loggedInCustomer.lockerPinHash);
    setActiveTab('home');
    setHistory([]);
    setScreen('home');
    if (loggedInCustomer.mustChangePassword) {
      showToast(
        'Temporary password active. Please set a new password in Privacy & Security.'
      );
    }
  };

  const handleCustomerLogout = async () => {
    try {
      await api.customerLogout();
    } catch {
      // ignore network error during logout
    }
    setCustomer(null);
    setViewingDoc(null);
    setIsLockerUnlocked(true);
    setHistory([]);
    setScreen('login');
  };

  const handleAdminSuccess = async (loggedAdminId: string) => {
    setAdminId(loggedAdminId);
    await loadAdmin();
    setHistory([]);
    setScreen('admin-dashboard');
  };

  const handleAdminLogout = async () => {
    try {
      await api.adminLogout();
    } catch {
      // ignore
    }
    setAdminId(null);
    setAdminDb(null);
    setHistory([]);
    setScreen(customer ? 'home' : 'login');
  };

  const orderedNotifications = [...publicData.notifications].sort((a, b) => {
    if (importantFirst && a.type !== b.type) {
      return a.type === 'important' ? -1 : 1;
    }
    return b.date.localeCompare(a.date);
  });

  const unreadCount = publicData.notifications.filter(
    (n) => !readIds.includes(n.id)
  ).length;

  // Admin Panel Screens
  if (screen.startsWith('admin-') && screen !== 'admin-login') {
    if (!adminId || !adminDb) {
      return (
        <AdminLoginScreen
          onBack={() => setScreen(customer ? 'home' : 'login')}
          onSuccess={handleAdminSuccess}
        />
      );
    }
    return (
      <div className={largeText ? 'text-[17px]' : ''}>
        {toast && (
          <ToastBanner
            message={toast.message}
            type={toast.type}
            onClose={() => setToast(null)}
          />
        )}
        <AdminPanelShell
          adminId={adminId}
          db={adminDb}
          currentScreen={screen}
          onNavigate={(s) => setScreen(s)}
          onReload={async () => {
            await loadAdmin();
            await loadPublic();
          }}
          onLogout={handleAdminLogout}
          onToast={showToast}
        />
      </div>
    );
  }

  if (screen === 'admin-login') {
    return (
      <AdminLoginScreen
        onBack={() => setScreen(customer ? 'home' : 'login')}
        onSuccess={handleAdminSuccess}
      />
    );
  }

  if (checkingSession) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <div className="w-10 h-10 mx-auto rounded-full border-3 border-blue-700 border-t-transparent animate-spin" />
          <p className="text-xs font-semibold text-slate-500">
            Loading Digital Sathi...
          </p>
        </div>
      </div>
    );
  }

  // Maintenance mode gate for ordinary citizens
  if (publicData.settings.maintenanceMode) {
    return (
      <MaintenanceScreen
        settings={publicData.settings}
        onOpenAdminLogin={() => setScreen('admin-login')}
      />
    );
  }

  if (screen === 'login' || !customer) {
    return (
      <LoginScreen
        settings={publicData.settings}
        language={language}
        onEnterApp={handleEnterApp}
        onOpenAdminLogin={() => setScreen('admin-login')}
      />
    );
  }

  if (loadingPublic && publicData.services.length === 0) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <div className="w-10 h-10 mx-auto rounded-full border-3 border-blue-700 border-t-transparent animate-spin" />
          <p className="text-xs font-semibold text-slate-500">
            Loading Digital Sathi...
          </p>
        </div>
      </div>
    );
  }

  const selectedCategory =
    publicData.mainServices.find((c) => c.id === selectedCategoryId) ||
    publicData.mainServices[0] ||
    INITIAL_SEED_DB.mainServices[0];

  const pinHash = customer.lockerPinHash;
  const lockerDocs = customer.documents;

  return (
    <div className={largeText ? 'text-[17px]' : ''}>
      {toast && (
        <ToastBanner
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      {screen === 'home' && (
        <HomeScreen
          settings={publicData.settings}
          notifications={orderedNotifications}
          readIds={readIds}
          language={language}
          onOpenNotificationCenter={() => navigateTo('notifications')}
          onOpenNotification={(n) => {
            markNotifRead(n.id);
            setSelectedNotification(n);
            navigateTo('notification-details');
          }}
        />
      )}

      {screen === 'notifications' && (
        <NotificationCenterScreen
          notifications={orderedNotifications}
          readIds={readIds}
          language={language}
          onBack={goBack}
          onMarkAllRead={markAllNotifsRead}
          onSelectNotification={(n) => {
            markNotifRead(n.id);
            setSelectedNotification(n);
            navigateTo('notification-details');
          }}
        />
      )}

      {screen === 'notification-details' && selectedNotification && (
        <NotificationDetailsScreen
          notification={
            publicData.notifications.find(
              (n) => n.id === selectedNotification.id
            ) || selectedNotification
          }
          directLinks={publicData.directLinks}
          isRead={readIds.includes(selectedNotification.id)}
          language={language}
          onBack={goBack}
          onMarkRead={markNotifRead}
        />
      )}

      {screen === 'services' && (
        <ServiceMainScreen
          mainServices={publicData.mainServices}
          services={publicData.services}
          customScreens={publicData.customScreens}
          schemes={publicData.schemes}
          jobs={publicData.jobs}
          language={language}
          unreadCount={unreadCount}
          onBellClick={() => navigateTo('notifications')}
          onSelectCategory={(catId) => {
            setSelectedCategoryId(catId);
            navigateTo('service-category');
          }}
          onSelectService={(srv) => {
            setSelectedService(srv);
            navigateTo('service-details');
          }}
          onSelectCustomScreen={(scr) => {
            setSelectedCustomScreen(scr);
            navigateTo('custom-screen-details');
          }}
          onOpenSchemes={() => navigateTo('schemes')}
          onOpenJobs={() => navigateTo('jobs')}
        />
      )}

      {screen === 'service-category' && (
        <ServiceCategoryScreen
          category={selectedCategory}
          services={publicData.services}
          customScreens={publicData.customScreens}
          onBack={goBack}
          onSelectService={(srv) => {
            setSelectedService(srv);
            navigateTo('service-details');
          }}
          onSelectCustomScreen={(scr) => {
            setSelectedCustomScreen(scr);
            navigateTo('custom-screen-details');
          }}
          onOpenSchemes={() => navigateTo('schemes')}
          onOpenJobs={() => navigateTo('jobs')}
        />
      )}

      {screen === 'service-details' && selectedService && (
        <ServiceDetailsScreen
          service={
            publicData.services.find((s) => s.id === selectedService.id) ||
            selectedService
          }
          directLinks={publicData.directLinks}
          language={language}
          onBack={goBack}
        />
      )}

      {screen === 'custom-screen-details' && selectedCustomScreen && (
        <CustomScreenDetailsScreen
          screen={
            publicData.customScreens.find(
              (c) => c.id === selectedCustomScreen.id
            ) || selectedCustomScreen
          }
          directLinks={publicData.directLinks}
          language={language}
          onBack={goBack}
        />
      )}

      {screen === 'schemes' && (
        <GovSchemesScreen
          schemes={publicData.schemes}
          customScreens={publicData.customScreens}
          onBack={goBack}
          onSelectScheme={(sch) => {
            setSelectedScheme(sch);
            navigateTo('scheme-details');
          }}
          onSelectCustomScreen={(scr) => {
            setSelectedCustomScreen(scr);
            navigateTo('custom-screen-details');
          }}
        />
      )}

      {screen === 'scheme-details' && selectedScheme && (
        <SchemeDetailsScreen
          scheme={
            publicData.schemes.find((s) => s.id === selectedScheme.id) ||
            selectedScheme
          }
          directLinks={publicData.directLinks}
          language={language}
          onBack={goBack}
        />
      )}

      {screen === 'jobs' && (
        <JobAlertsScreen
          jobs={publicData.jobs}
          customScreens={publicData.customScreens}
          onBack={goBack}
          onSelectJob={(job) => {
            setSelectedJob(job);
            navigateTo('job-details');
          }}
          onSelectCustomScreen={(scr) => {
            setSelectedCustomScreen(scr);
            navigateTo('custom-screen-details');
          }}
        />
      )}

      {screen === 'job-details' && selectedJob && (
        <JobDetailsScreen
          job={
            publicData.jobs.find((j) => j.id === selectedJob.id) || selectedJob
          }
          directLinks={publicData.directLinks}
          language={language}
          onBack={goBack}
        />
      )}

      {screen === 'locker' && (
        <DigitalLockerScreen
          docs={lockerDocs}
          pinHash={pinHash}
          isUnlocked={isLockerUnlocked}
          language={language}
          unreadCount={unreadCount}
          onBellClick={() => navigateTo('notifications')}
          onUnlock={() => setIsLockerUnlocked(true)}
          onLockNow={() => setIsLockerUnlocked(false)}
          onOpenUpload={(cat) => {
            if (cat) setUploadDefaultCategory(cat);
            navigateTo('locker-upload');
          }}
          onViewDoc={(doc) => {
            setViewingDoc(doc);
            navigateTo('locker-view');
          }}
          onRenameDoc={async (id, newName) => {
            const res = await api.renameCustomerDocument(id, newName);
            setCustomer(res.customer);
            if (viewingDoc?.id === id) setViewingDoc(res.document);
            showToast('Document renamed');
          }}
          onDeleteDoc={async (id) => {
            const res = await api.deleteCustomerDocument(id);
            setCustomer(res.customer);
            if (viewingDoc?.id === id) setViewingDoc(null);
            showToast('Document deleted');
          }}
          onOpenPrivacySettings={() => navigateTo('privacy')}
        />
      )}

      {screen === 'locker-upload' && (
        <DocumentUploadScreen
          defaultCategory={uploadDefaultCategory}
          onBack={goBack}
          onSaveDocument={async (doc) => {
            if (!doc.dataUrl) {
              throw new Error('Document payload missing');
            }
            const res = await api.uploadCustomerDocument({
              name: doc.name,
              category: doc.category,
              mimeType: doc.mimeType,
              dataUrl: doc.dataUrl,
            });
            setCustomer(res.customer);
            showToast('Document saved securely to your account');
            goBack();
          }}
        />
      )}

      {screen === 'locker-view' && viewingDoc && (
        <DocumentViewerScreen
          doc={
            lockerDocs.find((d) => d.id === viewingDoc.id) || viewingDoc
          }
          onBack={goBack}
          onRenameDoc={async (id, newName) => {
            const res = await api.renameCustomerDocument(id, newName);
            setCustomer(res.customer);
            setViewingDoc(res.document);
            showToast('Document renamed');
          }}
          onDeleteDoc={async (id) => {
            const res = await api.deleteCustomerDocument(id);
            setCustomer(res.customer);
            setViewingDoc(null);
            showToast('Document deleted');
          }}
        />
      )}

      {screen === 'profile' && (
        <MyProfileScreen
          customer={customer}
          language={language}
          unreadCount={unreadCount}
          onBellClick={() => navigateTo('notifications')}
          onNavigate={navigateTo}
          onLogout={() => void handleCustomerLogout()}
        />
      )}

      {screen === 'profile-info' && (
        <ProfileInfoScreen
          customer={customer}
          onBack={goBack}
          onSaveProfile={async (payload) => {
            const res = await api.updateCustomerProfile(payload);
            setCustomer(res.customer);
            showToast('Profile saved to your account');
          }}
        />
      )}

      {screen === 'application-history' && (
        <ApplicationHistoryScreen
          applications={customer.applications}
          onBack={goBack}
          onCreate={async (payload) => {
            const res = await api.createCustomerApplication(payload);
            setCustomer(res.customer);
            showToast('Application record saved');
          }}
          onUpdate={async (id, payload) => {
            const res = await api.updateCustomerApplication(id, payload);
            setCustomer(res.customer);
            showToast('Application record updated');
          }}
          onDelete={async (id) => {
            const res = await api.deleteCustomerApplication(id);
            setCustomer(res.customer);
            showToast('Application record deleted');
          }}
        />
      )}

      {screen === 'saved-forms' && (
        <SavedFormsScreen
          forms={customer.savedForms}
          onBack={goBack}
          onCreate={async (payload) => {
            const res = await api.createCustomerSavedForm(payload);
            setCustomer(res.customer);
            showToast('Form saved to your account');
          }}
          onUpdate={async (id, payload) => {
            const res = await api.updateCustomerSavedForm(id, payload);
            setCustomer(res.customer);
            showToast('Saved form updated');
          }}
          onDelete={async (id) => {
            const res = await api.deleteCustomerSavedForm(id);
            setCustomer(res.customer);
            showToast('Saved form deleted');
          }}
        />
      )}

      {screen === 'settings' && (
        <SettingsScreen
          largeText={largeText}
          onToggleLargeText={() => {
            const next = !largeText;
            setLargeText(next);
            localStorage.setItem(LS_LARGE_TEXT, String(next));
          }}
          onRefreshData={loadPublic}
          onNavigate={navigateTo}
          onBack={goBack}
        />
      )}

      {screen === 'language' && (
        <LanguageScreen
          language={language}
          onSelectLanguage={(lang) => {
            setLanguage(lang);
            localStorage.setItem(LS_LANGUAGE, lang);
            showToast(
              lang === 'bn'
                ? 'ভাষা বাংলায় পরিবর্তিত হয়েছে'
                : 'Language set to English'
            );
          }}
          onBack={goBack}
        />
      )}

      {screen === 'notification-settings' && (
        <NotificationSettingsScreen
          importantOnly={importantFirst}
          onToggleImportantOnly={() => {
            const next = !importantFirst;
            setImportantFirst(next);
            localStorage.setItem(LS_IMPORTANT_FIRST, String(next));
          }}
          onBack={goBack}
        />
      )}

      {screen === 'privacy' && (
        <PrivacySecurityScreen
          hasPin={Boolean(pinHash)}
          onSetPinHash={async (hash) => {
            const res = await api.updateCustomerLockerPin(hash);
            setCustomer(res.customer);
            setIsLockerUnlocked(true);
            showToast(hash ? 'Locker PIN updated' : 'Locker PIN removed');
          }}
          onChangePassword={async (payload) => {
            const res = await api.updateCustomerPassword(payload);
            setCustomer(res.customer);
            showToast('Account password updated');
          }}
          onChangeRecoveryPin={async (payload) => {
            await api.updateCustomerRecoveryPin(payload);
            showToast('Recovery PIN updated');
          }}
          onClearDocs={async () => {
            const res = await api.deleteAllCustomerDocuments();
            setCustomer(res.customer);
            setViewingDoc(null);
            showToast('All saved documents deleted');
          }}
          onBack={goBack}
        />
      )}

      {screen === 'help' && (
        <HelpSupportScreen
          settings={publicData.settings}
          onBack={goBack}
          onOpenReport={() => navigateTo('report')}
        />
      )}

      {screen === 'about' && (
        <AboutAppScreen settings={publicData.settings} onBack={goBack} />
      )}

      {screen === 'report' && (
        <ReportProblemScreen userName={customer.fullName} onBack={goBack} />
      )}

      <BottomNav activeTab={activeTab} onSelect={handleSelectTab} />
    </div>
  );
}
