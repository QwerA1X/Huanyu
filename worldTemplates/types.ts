export type WorldTemplateId = 'base' | 'wuxia' | 'modern';

export type WorldTemplatePanelId =
  | 'character'
  | 'inventory'
  | 'equipment'
  | 'battle'
  | 'team'
  | 'social'
  | 'kungfu'
  | 'world'
  | 'map'
  | 'sect'
  | 'task'
  | 'agreement'
  | 'story'
  | 'heroinePlan'
  | 'memory'
  | 'imageManager'
  | 'novelDecomposition'
  | 'save'
  | 'load'
  | 'settings';

export interface WorldTemplateDefinition {
  id: WorldTemplateId;
  name: string;
  description: string;
  genre: string;
  enabledPanels: WorldTemplatePanelId[];
  defaultTemplateState: Record<string, unknown>;
  promptIds?: string[];
  promptGroups?: string[];
  /** Whether this template supports cultivation/realm systems. Non-wuxia templates should set to false. */
  supportsCultivation?: boolean;
  /** Whether this template supports the battle system. */
  supportsBattle?: boolean;
  /** Whether this template supports the sect system. */
  supportsSect?: boolean;
}
