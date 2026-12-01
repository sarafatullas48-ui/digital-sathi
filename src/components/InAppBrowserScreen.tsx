import { createContext, useContext } from 'react';
import type { DirectLink, Language } from '../types.ts';

export interface InAppBrowserPayload {
  url: string;
  titleEn?: string;
  titleBn?: string;
  sourceType?: DirectLink['targetType'];
  sourceId?: string;
}

export const InAppBrowserContext = createContext<{
  openUrl: (payload: InAppBrowserPayload) => void;
} | null>(null);

export function useInAppBrowser() {
  return useContext(InAppBrowserContext);
}

export function isValidSafeHttpUrl(url: string | undefined): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (
      (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
      Boolean(parsed.hostname)
    ) {
      return trimmed;
    }
    return '';
  } catch {
    return '';
  }
}

export function InAppBrowserScreen({
  url,
  onBack,
}: {
  url: string;
  titleEn?: string;
  titleBn?: string;
  language: Language;
  onBack: () => void;
}) {
  const validUrl = isValidSafeHttpUrl(url);
  if (validUrl && typeof window !== 'undefined') {
    window.location.assign(validUrl);
    return null;
  }
  return (
    <div className="min-h-screen bg-white flex items-center justify-center p-6">
      <div className="max-w-sm w-full bg-white rounded-3xl border border-slate-200 p-6 text-center space-y-4">
        <p className="text-sm font-bold text-slate-900">Official Link Not Available</p>
        <p className="text-xs text-slate-500">অফিসিয়াল লিংক উপলব্ধ নয়</p>
        <button
          type="button"
          onClick={onBack}
          className="w-full min-h-[44px] rounded-xl bg-blue-700 text-white text-sm font-semibold"
        >
          Back
        </button>
      </div>
    </div>
  );
}
