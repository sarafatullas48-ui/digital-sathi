export type Language = 'bn' | 'en';

export type ScreenName =
  | 'login'
  | 'admin-login'
  | 'home'
  | 'notifications'
  | 'notification-details'
  | 'services'
  | 'service-category'
  | 'service-details'
  | 'custom-screen-details'
  | 'in-app-browser'
  | 'locker'
  | 'locker-upload'
  | 'locker-view'
  | 'schemes'
  | 'scheme-details'
  | 'jobs'
  | 'job-details'
  | 'profile'
  | 'profile-info'
  | 'application-history'
  | 'saved-forms'
  | 'settings'
  | 'language'
  | 'notification-settings'
  | 'privacy'
  | 'help'
  | 'about'
  | 'report'
  | 'admin-dashboard'
  | 'admin-notifications'
  | 'admin-notification-form'
  | 'admin-services'
  | 'admin-service-form'
  | 'admin-screens'
  | 'admin-screen-form'
  | 'admin-links'
  | 'admin-schemes'
  | 'admin-scheme-form'
  | 'admin-jobs'
  | 'admin-job-form'
  | 'admin-customers'
  | 'admin-settings'
  | 'admin-notification-settings';

export type MainTab = 'home' | 'services' | 'locker' | 'profile';

export type ServiceCategoryId = string;

export interface MainService {
  id: string;
  nameEn: string;
  nameBn: string;
  iconName: string;
  accent: 'blue' | 'saffron' | 'green';
  descriptionEn: string;
  descriptionBn: string;
  displayOrder: number;
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export type ServiceCategory = MainService;

export type ServiceButtonType =
  | 'apply'
  | 'download'
  | 'correction'
  | 'view_status'
  | 'official_link'
  | 'registration'
  | 'login'
  | 'pay_fee'
  | 'upload_document'
  | 'custom';

export interface GovService {
  id: string;
  categoryId: string;
  nameEn: string;
  nameBn: string;
  iconName: string;
  descriptionEn: string;
  descriptionBn: string;
  whoCanApplyEn: string;
  whoCanApplyBn: string;
  requiredDocuments: string[];
  instructions: string[];
  statusInfoEn: string;
  statusInfoBn: string;
  officialLink: string;
  linkActive: boolean;
  buttonType: ServiceButtonType;
  buttonLabelEn: string;
  buttonLabelBn: string;
  displayOrder: number;
  active: boolean;
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CustomScreen {
  id: string;
  nameEn: string;
  nameBn: string;
  iconName: string;
  descriptionEn: string;
  descriptionBn: string;
  parentCategory: string;
  screenType: 'guide' | 'form-info' | 'portal' | 'notice';
  requiredDocuments: string[];
  instructions: string[];
  officialLink: string;
  visible: boolean;
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AppNotification {
  id: string;
  titleEn: string;
  titleBn: string;
  descriptionEn: string;
  descriptionBn: string;
  type: 'normal' | 'important';
  date: string;
  posterUrl?: string;
  officialLink: string;
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DirectLink {
  id: string;
  titleEn: string;
  titleBn: string;
  description: string;
  url: string;
  targetType: 'service' | 'screen' | 'scheme' | 'job' | 'notification';
  targetId: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface GovScheme {
  id: string;
  nameEn: string;
  nameBn: string;
  descriptionEn: string;
  descriptionBn: string;
  eligibilityEn: string;
  eligibilityBn: string;
  benefitsEn: string;
  benefitsBn: string;
  requiredDocuments: string[];
  procedure: string[];
  lastDate: string;
  officialLink: string;
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface JobAlert {
  id: string;
  titleEn: string;
  titleBn: string;
  department: string;
  vacancies: string;
  eligibility: string;
  ageLimit: string;
  qualification: string;
  startDate: string;
  lastDate: string;
  examDate: string;
  requiredDocuments: string[];
  applicationFee: string;
  detailsEn: string;
  detailsBn: string;
  importantNotice: string;
  officialLink: string;
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AppSettings {
  appName: string;
  taglineEn: string;
  taglineBn: string;
  logoVariant: 'shield' | 'emblem';
  defaultLanguage: Language;
  themeAccent: 'royal' | 'civic' | 'saffron';
  pushNotificationsEnabled: boolean;
  defaultNotificationSound: boolean;
  requireLockerPinDefault: boolean;
  aboutEn: string;
  aboutBn: string;
  contactEmail: string;
  contactPhone: string;
  helplineHours: string;
  maintenanceMode: boolean;
  maintenanceMessageEn: string;
  maintenanceMessageBn: string;
  appVersion: string;
  gasWebAppUrl: string;
  lastSyncedAt: string;
}

export interface ProblemReport {
  id: string;
  userName: string;
  category: string;
  description: string;
  contact: string;
  createdAt: string;
}

export interface AppDatabase {
  notifications: AppNotification[];
  mainServices: MainService[];
  services: GovService[];
  customScreens: CustomScreen[];
  directLinks: DirectLink[];
  schemes: GovScheme[];
  jobs: JobAlert[];
  settings: AppSettings;
  reports: ProblemReport[];
}

export type LockerCategoryId =
  | 'aadhaar'
  | 'pan'
  | 'voter'
  | 'bank'
  | 'certificates'
  | 'education'
  | 'land'
  | 'other';

export interface LockerDocument {
  id: string;
  name: string;
  category: LockerCategoryId;
  mimeType: string;
  size: number;
  dataUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerApplicationRecord {
  id: string;
  serviceId: string;
  sourceType: 'service' | 'screen' | 'scheme' | 'job' | 'notification' | 'manual';
  titleEn: string;
  titleBn: string;
  applicationNumber: string;
  status: 'opened' | 'submitted' | 'in-progress' | 'completed';
  notes: string;
  officialUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerSavedForm {
  id: string;
  formName: string;
  serviceName: string;
  fields: Record<string, string>;
  updatedAt: string;
}

export interface CustomerAccountPublic {
  id: string;
  fullName: string;
  mobile: string;
  district: string;
  email: string;
  address: string;
  lockerPinHash: string | null;
  mustChangePassword?: boolean;
  active: boolean;
  createdAt: string;
  lastLoginAt: string | null;
  applications: CustomerApplicationRecord[];
  savedForms: CustomerSavedForm[];
  documents: LockerDocument[];
}

export interface AdminCustomerSummary {
  id: string;
  fullName: string;
  mobile: string;
  district: string;
  email: string;
  active: boolean;
  mustChangePassword?: boolean;
  createdAt: string;
  lastLoginAt: string | null;
  applicationsCount: number;
  documentsCount: number;
  savedFormsCount: number;
}

export interface AdminCustomerDetail extends AdminCustomerSummary {
  address: string;
  applications: CustomerApplicationRecord[];
  savedForms: CustomerSavedForm[];
  documents: LockerDocument[];
}

