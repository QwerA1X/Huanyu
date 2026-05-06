import type { WorldTemplateDefinition } from '../types';
import { modernPromptIds, modernPromptGroups } from './prompts';

export const modernWorldTemplate: WorldTemplateDefinition = {
  id: 'modern',
  name: '现代都市',
  description: 'Modern urban narrative template. No martial arts, cultivation, or ancient world rules. Focus on contemporary character-driven storytelling.',
  genre: 'modern',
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
  defaultTemplateState: {
    modern: {
      character: {
        occupation: '',
        socialRole: '',
        personalGoal: ''
      },
      world: {
        city: '',
        era: 'contemporary',
        institutions: [],
        socialNetwork: []
      }
    }
  },
  promptIds: [...modernPromptIds],
  promptGroups: [...modernPromptGroups],
  supportsCultivation: false,
  supportsBattle: false,
  supportsSect: false,
};
