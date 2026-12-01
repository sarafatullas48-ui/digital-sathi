import {
  ArrowLeftRight,
  Award,
  Baby,
  BookOpen,
  Briefcase,
  Building2,
  CreditCard,
  FileCheck2,
  FileText,
  Fingerprint,
  Globe,
  GraduationCap,
  HeartHandshake,
  Home,
  Landmark,
  Layers,
  LayoutGrid,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  Sprout,
  Vote,
  type LucideProps,
} from 'lucide-react';
import type { ComponentType } from 'react';

export const ICON_MAP: Record<string, ComponentType<LucideProps>> = {
  Fingerprint,
  CreditCard,
  Vote,
  FileCheck2,
  Award,
  Home,
  ShoppingBag,
  Baby,
  FileText,
  MapPin,
  Sprout,
  GraduationCap,
  BookOpen,
  Landmark,
  Briefcase,
  Building2,
  ArrowLeftRight,
  LayoutGrid,
  Layers,
  ShieldCheck,
  Globe,
  HeartHandshake,
};

export const ICON_CHOICES = Object.keys(ICON_MAP);

export function DynamicIcon({
  name,
  className = 'w-5 h-5',
}: {
  name: string;
  className?: string;
}) {
  const IconComp = ICON_MAP[name] || FileText;
  return <IconComp className={className} aria-hidden="true" />;
}
