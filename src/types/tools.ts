import type { ComponentType } from 'react';
import type { LucideIcon } from 'lucide-react';

/** Decides the color of the icon and the group on the home page */
export type ToolKind = 'format' | 'image' | 'encode' | 'generate' | 'lookup';

export interface ToolDefinition {
  id: string;
  name: string;
  description: string;
  /** A few words for the home page */
  summary: string;
  kind: ToolKind;
  icon: LucideIcon;
  keywords: string[];
  component: ComponentType;
}
