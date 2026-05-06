import { baseWorldTemplate } from './base';
import { wuxiaWorldTemplate } from './wuxia';
import { modernWorldTemplate } from './modern';
import type { WorldTemplateDefinition, WorldTemplateId, WorldTemplatePanelId } from './types';

export type { WorldTemplateDefinition, WorldTemplateId, WorldTemplatePanelId } from './types';

export const DEFAULT_WORLD_TEMPLATE_ID: WorldTemplateId = 'base';
export const LEGACY_WORLD_TEMPLATE_ID: WorldTemplateId = 'wuxia';

export const worldTemplateList: WorldTemplateDefinition[] = [baseWorldTemplate, wuxiaWorldTemplate, modernWorldTemplate];
export const worldTemplateRegistry: Record<WorldTemplateId, WorldTemplateDefinition> = {
  base: baseWorldTemplate,
  wuxia: wuxiaWorldTemplate,
  modern: modernWorldTemplate
};

export const normalizeWorldTemplateId = (id?: string | null): WorldTemplateId => (
  id === 'wuxia' || id === 'base' || id === 'modern' ? id : DEFAULT_WORLD_TEMPLATE_ID
);

export const getWorldTemplate = (id?: string | null): WorldTemplateDefinition => (
  worldTemplateRegistry[normalizeWorldTemplateId(id)]
);

export const isWorldTemplatePanelEnabled = (
  id: string | undefined | null,
  panel: WorldTemplatePanelId
): boolean => getWorldTemplate(id).enabledPanels.includes(panel);

export const createDefaultTemplateState = (id?: string | null): Record<string, unknown> => (
  JSON.parse(JSON.stringify(getWorldTemplate(id).defaultTemplateState || {}))
);

export const 世界模板列表 = worldTemplateList;
export const 规范化世界模板ID = normalizeWorldTemplateId;
export const 获取世界模板 = getWorldTemplate;
export const 世界模板是否启用面板 = isWorldTemplatePanelEnabled;
export const 创建默认模板扩展状态 = createDefaultTemplateState;
