import type { ModernTemplateState } from './modern/schema';

const isObject = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value);

const deepClone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

export const buildModernTemplateState = (
  previousTemplateState?: Record<string, unknown>
): ModernTemplateState => {
  const prev = isObject(previousTemplateState?.modern) ? previousTemplateState.modern : {};
  return {
    character: {
      occupation: typeof (isObject(prev.character) ? prev.character.occupation : '') === 'string'
        ? (prev.character as any).occupation : '',
      socialRole: typeof (isObject(prev.character) ? prev.character.socialRole : '') === 'string'
        ? (prev.character as any).socialRole : '',
      personalGoal: typeof (isObject(prev.character) ? prev.character.personalGoal : '') === 'string'
        ? (prev.character as any).personalGoal : '',
    },
    world: {
      city: typeof (isObject(prev.world) ? prev.world.city : '') === 'string'
        ? (prev.world as any).city : '',
      era: typeof (isObject(prev.world) ? prev.world.era : '') === 'string'
        ? (prev.world as any).era : 'contemporary',
      institutions: Array.isArray(isObject(prev.world) ? prev.world.institutions : undefined)
        ? deepClone((prev.world as any).institutions as string[]) : [],
      socialNetwork: Array.isArray(isObject(prev.world) ? prev.world.socialNetwork : undefined)
        ? deepClone((prev.world as any).socialNetwork as string[]) : [],
    },
  };
};

export const mergeModernTemplateState = (
  templateState: Record<string, unknown> | undefined,
): Record<string, unknown> => ({
  ...(isObject(templateState) ? templateState : {}),
  modern: buildModernTemplateState(templateState),
});
