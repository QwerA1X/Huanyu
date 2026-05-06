import type {
  NPC结构,
  世界数据结构,
  存档结构,
  战斗状态结构,
  角色数据结构,
  详细门派结构
} from '../types';

export type WuxiaTemplateState = {
  equipment: 角色数据结构['装备'];
  inventory: 角色数据结构['物品列表'];
  kungfu: 角色数据结构['功法列表'];
  realm: {
    境界: 角色数据结构['境界'];
    境界层级: 角色数据结构['境界层级'];
    当前经验: 角色数据结构['当前经验'];
    升级经验: 角色数据结构['升级经验'];
    突破条件: 角色数据结构['突破条件'];
    玩家BUFF: 角色数据结构['玩家BUFF'];
    所属门派ID: 角色数据结构['所属门派ID'];
    门派职位: 角色数据结构['门派职位'];
    门派贡献: 角色数据结构['门派贡献'];
  };
  battle: 战斗状态结构;
  team: NPC结构[];
  sect: 详细门派结构;
  jianghu: {
    江湖史册: 世界数据结构['江湖史册'];
  };
};

type WuxiaRuntimeState = {
  角色: 角色数据结构;
  社交: NPC结构[];
  世界: 世界数据结构;
  战斗: 战斗状态结构;
  玩家门派: 详细门派结构;
};

const 深拷贝 = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

const 是对象 = (value: unknown): value is Record<string, unknown> => (
  Boolean(value) && typeof value === 'object' && !Array.isArray(value)
);

export const 构建武侠模板状态 = (
  state: WuxiaRuntimeState,
  previousTemplateState?: Record<string, unknown>
): WuxiaTemplateState => {
  const previousWuxia = 是对象(previousTemplateState?.wuxia) ? previousTemplateState.wuxia : {};
  return {
    ...previousWuxia,
    equipment: 深拷贝(state.角色.装备),
    inventory: 深拷贝(state.角色.物品列表 || []),
    kungfu: 深拷贝(state.角色.功法列表 || []),
    realm: {
      境界: state.角色.境界,
      境界层级: state.角色.境界层级,
      当前经验: state.角色.当前经验,
      升级经验: state.角色.升级经验,
      突破条件: 深拷贝(state.角色.突破条件 || []),
      玩家BUFF: 深拷贝(state.角色.玩家BUFF || []),
      所属门派ID: state.角色.所属门派ID,
      门派职位: state.角色.门派职位,
      门派贡献: state.角色.门派贡献
    },
    battle: 深拷贝(state.战斗),
    team: 深拷贝((state.社交 || []).filter((npc) => npc?.是否队友 === true)),
    sect: 深拷贝(state.玩家门派),
    jianghu: {
      江湖史册: 深拷贝(state.世界.江湖史册 || [])
    }
  };
};

export const 合并武侠模板状态 = (
  templateState: Record<string, unknown> | undefined,
  state: WuxiaRuntimeState
): Record<string, unknown> => ({
  ...(是对象(templateState) ? templateState : {}),
  wuxia: 构建武侠模板状态(state, templateState)
});

export const 提取武侠模板状态 = (save: 存档结构): Partial<WuxiaTemplateState> => {
  const templateState = 是对象(save.templateState) ? save.templateState : {};
  const existingWuxia = 是对象(templateState.wuxia) ? templateState.wuxia : {};
  return {
    ...existingWuxia,
    equipment: existingWuxia.equipment ?? save.角色数据?.装备,
    inventory: existingWuxia.inventory ?? save.角色数据?.物品列表,
    kungfu: existingWuxia.kungfu ?? save.角色数据?.功法列表,
    realm: existingWuxia.realm ?? {
      境界: save.角色数据?.境界,
      境界层级: save.角色数据?.境界层级,
      当前经验: save.角色数据?.当前经验,
      升级经验: save.角色数据?.升级经验,
      突破条件: save.角色数据?.突破条件,
      玩家BUFF: save.角色数据?.玩家BUFF,
      所属门派ID: save.角色数据?.所属门派ID,
      门派职位: save.角色数据?.门派职位,
      门派贡献: save.角色数据?.门派贡献
    },
    battle: existingWuxia.battle ?? save.战斗,
    team: existingWuxia.team ?? (Array.isArray(save.社交) ? save.社交.filter((npc) => npc?.是否队友 === true) : []),
    sect: existingWuxia.sect ?? save.玩家门派,
    jianghu: existingWuxia.jianghu ?? {
      江湖史册: save.世界?.江湖史册
    }
  } as Partial<WuxiaTemplateState>;
};

export const 应用武侠模板状态到运行态 = (
  base: WuxiaRuntimeState,
  wuxiaState: Partial<WuxiaTemplateState>
): WuxiaRuntimeState => {
  const realm = (是对象(wuxiaState.realm) ? wuxiaState.realm : {}) as Partial<WuxiaTemplateState['realm']>;
  const jianghu = (是对象(wuxiaState.jianghu) ? wuxiaState.jianghu : {}) as Partial<NonNullable<WuxiaTemplateState['jianghu']>>;
  const team = Array.isArray(wuxiaState.team) ? wuxiaState.team : [];
  const otherNpc = (base.社交 || []).filter((npc) => npc?.是否队友 !== true);
  return {
    角色: {
      ...base.角色,
      装备: 是对象(wuxiaState.equipment) ? 深拷贝(wuxiaState.equipment as 角色数据结构['装备']) : base.角色.装备,
      物品列表: Array.isArray(wuxiaState.inventory) ? 深拷贝(wuxiaState.inventory as 角色数据结构['物品列表']) : base.角色.物品列表,
      功法列表: Array.isArray(wuxiaState.kungfu) ? 深拷贝(wuxiaState.kungfu as 角色数据结构['功法列表']) : base.角色.功法列表,
      境界: typeof realm.境界 === 'string' ? realm.境界 : base.角色.境界,
      境界层级: typeof realm.境界层级 === 'number' ? realm.境界层级 : base.角色.境界层级,
      当前经验: typeof realm.当前经验 === 'number' ? realm.当前经验 : base.角色.当前经验,
      升级经验: typeof realm.升级经验 === 'number' ? realm.升级经验 : base.角色.升级经验,
      突破条件: Array.isArray(realm.突破条件) ? 深拷贝(realm.突破条件 as 角色数据结构['突破条件']) : base.角色.突破条件,
      玩家BUFF: Array.isArray(realm.玩家BUFF) ? 深拷贝(realm.玩家BUFF as 角色数据结构['玩家BUFF']) : base.角色.玩家BUFF,
      所属门派ID: typeof realm.所属门派ID === 'string' ? realm.所属门派ID : base.角色.所属门派ID,
      门派职位: typeof realm.门派职位 === 'string' ? realm.门派职位 : base.角色.门派职位,
      门派贡献: typeof realm.门派贡献 === 'number' ? realm.门派贡献 : base.角色.门派贡献
    },
    社交: [...otherNpc, ...深拷贝(team as NPC结构[])],
    世界: {
      ...base.世界,
      江湖史册: Array.isArray(jianghu.江湖史册) ? 深拷贝(jianghu.江湖史册 as 世界数据结构['江湖史册']) : base.世界.江湖史册
    },
    战斗: 是对象(wuxiaState.battle) ? 深拷贝(wuxiaState.battle as 战斗状态结构) : base.战斗,
    玩家门派: 是对象(wuxiaState.sect) ? 深拷贝(wuxiaState.sect as 详细门派结构) : base.玩家门派
  };
};

export const 创建通用角色存档 = (role: 角色数据结构): 角色数据结构 => ({
  ...深拷贝(role),
  境界: '',
  境界层级: 1,
  所属门派ID: 'none',
  门派职位: '无',
  门派贡献: 0,
  装备: {
    头部: '无',
    胸部: '无',
    盔甲: '无',
    内衬: '无',
    腿部: '无',
    手部: '无',
    足部: '无',
    主武器: '无',
    副武器: '无',
    暗器: '无',
    背部: '无',
    腰部: '无',
    坐骑: '无'
  },
  功法列表: [],
  当前经验: 0,
  升级经验: 0,
  玩家BUFF: [],
  突破条件: []
});

export const 创建通用世界存档 = (world: 世界数据结构): 世界数据结构 => ({
  ...深拷贝(world),
  江湖史册: []
});
