import type { WorldTemplateDefinition } from './types';

import { wuxiaPromptGroups, wuxiaPromptIds } from './wuxia/prompts';

export const wuxiaWorldTemplate: WorldTemplateDefinition = {
  id: 'wuxia',
  name: 'Wuxia Cultivation',
  description: 'The legacy wuxia workspace, preserving equipment, battle, team, kungfu, sect, realm, and combat extensions.',
  genre: 'wuxia',
  enabledPanels: [
    'character',
    'inventory',
    'equipment',
    'battle',
    'team',
    'social',
    'kungfu',
    'world',
    'map',
    'sect',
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
    wuxia: {
      equipment: {},
      inventory: [],
      kungfu: [],
      realm: {
        境界: '',
        境界层级: 1,
        当前经验: 0,
        升级经验: 0,
        突破条件: [],
        玩家BUFF: [],
        所属门派ID: 'none',
        门派职位: '无',
        门派贡献: 0
      },
      battle: {
        是否战斗中: false,
        敌方: []
      },
      team: [],
      sect: {},
      jianghu: {
        江湖史册: []
      }
    }
  },
  promptIds: [...wuxiaPromptIds],
  promptGroups: [...wuxiaPromptGroups],
  supportsCultivation: true,
  supportsBattle: true,
  supportsSect: true,
};
