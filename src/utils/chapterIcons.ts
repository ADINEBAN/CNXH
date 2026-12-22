import {
  Compass,
  Factory,
  Layers,
  Scale,
  Users,
  Globe,
  Home,
  BookOpen,
  type LucideIcon,
} from 'lucide-react';

const ICON_MAP: Record<string, LucideIcon> = {
  Compass,
  Factory,
  Layers,
  Scale,
  Users,
  Globe,
  Home,
};

export function getChapterIcon(iconName: string): LucideIcon {
  return ICON_MAP[iconName] ?? BookOpen;
}
