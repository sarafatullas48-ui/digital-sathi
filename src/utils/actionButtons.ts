import type { ServiceButtonType } from '../types.ts';

export interface ActionButtonPreset {
  type: ServiceButtonType;
  optionLabel: string;
  defaultEn: string;
  defaultBn: string;
  iconName: string;
}

export const SERVICE_BUTTON_PRESETS: ActionButtonPreset[] = [
  {
    type: 'apply',
    optionLabel: '1. Apply Now',
    defaultEn: 'Apply Now',
    defaultBn: 'এখনই আবেদন করুন',
    iconName: 'Send',
  },
  {
    type: 'download',
    optionLabel: '2. Download',
    defaultEn: 'Download',
    defaultBn: 'ডাউনলোড করুন',
    iconName: 'Download',
  },
  {
    type: 'correction',
    optionLabel: '3. Correction / Update',
    defaultEn: 'Correction',
    defaultBn: 'সংশোধন করুন',
    iconName: 'Edit3',
  },
  {
    type: 'view_status',
    optionLabel: '4. View / Check Status',
    defaultEn: 'Check Status',
    defaultBn: 'স্ট্যাটাস দেখুন',
    iconName: 'Search',
  },
  {
    type: 'official_link',
    optionLabel: '5. Official Link',
    defaultEn: 'Open Official Website',
    defaultBn: 'অফিসিয়াল ওয়েবসাইট খুলুন',
    iconName: 'Globe',
  },
  {
    type: 'registration',
    optionLabel: '6. Registration',
    defaultEn: 'Register',
    defaultBn: 'রেজিস্ট্রেশন করুন',
    iconName: 'UserPlus',
  },
  {
    type: 'login',
    optionLabel: '7. Login',
    defaultEn: 'Login',
    defaultBn: 'লগইন করুন',
    iconName: 'LogIn',
  },
  {
    type: 'pay_fee',
    optionLabel: '8. Pay Fee',
    defaultEn: 'Pay Fee',
    defaultBn: 'ফি জমা দিন',
    iconName: 'CreditCard',
  },
  {
    type: 'upload_document',
    optionLabel: '9. Upload Document',
    defaultEn: 'Upload Document',
    defaultBn: 'নথি আপলোড করুন',
    iconName: 'Upload',
  },
  {
    type: 'custom',
    optionLabel: '10. Custom Button',
    defaultEn: 'Open Service',
    defaultBn: 'পরিষেবা খুলুন',
    iconName: 'ExternalLink',
  },
];

export const VALID_SERVICE_BUTTON_TYPES = new Set<ServiceButtonType>(
  SERVICE_BUTTON_PRESETS.map((p) => p.type)
);

export function normalizeButtonType(value: unknown): ServiceButtonType {
  if (typeof value === 'string' && VALID_SERVICE_BUTTON_TYPES.has(value as ServiceButtonType)) {
    return value as ServiceButtonType;
  }
  return 'apply';
}

export function getButtonPreset(type?: ServiceButtonType | string): ActionButtonPreset {
  return (
    SERVICE_BUTTON_PRESETS.find((p) => p.type === type) ||
    SERVICE_BUTTON_PRESETS[0]
  );
}

export function resolveActionButtonDisplay(params: {
  buttonType?: ServiceButtonType;
  buttonLabelEn?: string;
  buttonLabelBn?: string;
}): {
  preset: ActionButtonPreset;
  en: string;
  bn: string;
  combined: string;
} {
  const preset = getButtonPreset(params.buttonType);
  const en = (params.buttonLabelEn || '').trim() || preset.defaultEn;
  const bn = (params.buttonLabelBn || '').trim() || preset.defaultBn;
  const combined = en === bn ? en : `${en} / ${bn}`;
  return { preset, en, bn, combined };
}
