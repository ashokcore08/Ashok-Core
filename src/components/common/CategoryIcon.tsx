import {
  Award,
  Banknote,
  BellRing,
  BookOpen,
  Briefcase,
  Building2,
  CalendarCheck,
  Code2,
  FileCheck2,
  GraduationCap,
  Landmark,
  Laptop,
  Shield,
  Sparkles,
  Train,
  Wrench,
} from 'lucide-react';

const ICON_MAP = {
  Landmark,
  Building2,
  Briefcase,
  Code2,
  Laptop,
  GraduationCap,
  Wrench,
  CalendarCheck,
  Banknote,
  Train,
  Shield,
  BookOpen,
  Sparkles,
  Award,
  FileCheck2,
  BellRing,
} as const;

export function CategoryIcon({ name, className = 'h-5 w-5' }: { name: string; className?: string }) {
  const IconComponent = ICON_MAP[name as keyof typeof ICON_MAP] ?? Briefcase;
  return <IconComponent className={className} aria-hidden="true" />;
}
