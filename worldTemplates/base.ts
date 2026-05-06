import type { WorldTemplateDefinition } from './types';

export const baseWorldTemplate: WorldTemplateDefinition = {
  id: 'base',
  name: 'Base Narrative',
  description: 'A genre-neutral narrative workspace with only shared story, memory, world, and archive tools enabled.',
  genre: 'general',
  enabledPanels: [
    'character',
    'inventory',
    'social',
    'world',
    'map',
    'task',
    'agreement',
    'story',
    'heroinePlan',
    'memory',
    'imageManager',
    'novelDecomposition',
    'save',
    'load',
    'settings'
  ],
  defaultTemplateState: {},
  supportsCultivation: false,
  supportsBattle: false,
  supportsSect: false,
};
