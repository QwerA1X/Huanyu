import React, { useMemo, useState } from 'react';
import { useMusic } from '../features/Music/MusicProvider';
import type { WorldTemplatePanelId } from '../../worldTemplates/types';
import {
  ProfileIcon,
  BattleIcon,
  EquipmentIcon,
  BagIcon,
  SocialIcon,
  KungfuIcon,
  WorldIcon,
  MapIcon,
  MoreIcon,
  TeamIcon,
  SectIcon,
  TaskIcon,
  AgreementIcon,
  StoryIcon,
  PlanIcon,
  MemoryIcon,
  NovelIcon,
  SaveIcon,
  LoadIcon,
  SettingsIcon,
  GridIcon,
} from './icons';

interface Props {
    activeWindow: string | null;
    onMenuClick: (menu: string) => void;
    enableHeroinePlan?: boolean;
    enableKungfu?: boolean;
    enableImageManager?: boolean;
    enableNovelDecomposition?: boolean;
    enabledPanels?: WorldTemplatePanelId[];
}

type IconName =
    | 'profile'
    | 'battle'
    | 'equipment'
    | 'bag'
    | 'social'
    | 'kungfu'
    | 'world'
    | 'map'
    | 'more'
    | 'team'
    | 'sect'
    | 'task'
    | 'agreement'
    | 'story'
    | 'plan'
    | 'memory'
    | 'settings'
    | 'save'
    | 'load'
    | 'grid'
    | 'novel';

type MobileMenuItem = {
    panel: WorldTemplatePanelId;
    label: string;
    primaryOrder?: number;
};

const MENU_CONFIG: MobileMenuItem[] = [
    { panel: 'character', label: '角色', primaryOrder: 0 },
    { panel: 'battle', label: '战斗', primaryOrder: 1 },
    { panel: 'equipment', label: '装备', primaryOrder: 2 },
    { panel: 'inventory', label: '背包', primaryOrder: 3 },
    { panel: 'social', label: '社交', primaryOrder: 4 },
    { panel: 'world', label: '世界', primaryOrder: 5 },
    { panel: 'story', label: '剧情', primaryOrder: 6 },
    { panel: 'map', label: '地图' },
    { panel: 'kungfu', label: '功法' },
    { panel: 'team', label: '队伍' },
    { panel: 'sect', label: '门派' },
    { panel: 'task', label: '任务' },
    { panel: 'agreement', label: '约定' },
    { panel: 'heroinePlan', label: '规划' },
    { panel: 'memory', label: '记忆' },
    { panel: 'imageManager', label: '图册' },
    { panel: 'novelDecomposition', label: '小说分解' },
    { panel: 'save', label: '保存' },
    { panel: 'load', label: '读取' },
    { panel: 'settings', label: '设置' },
];

const MENU_ICON_MAP: Record<string, IconName> = {
    角色: 'profile',
    战斗: 'battle',
    装备: 'equipment',
    背包: 'bag',
    社交: 'social',
    功法: 'kungfu',
    世界: 'world',
    地图: 'map',
    队伍: 'team',
    门派: 'sect',
    任务: 'task',
    约定: 'agreement',
    剧情: 'story',
    规划: 'plan',
    记忆: 'memory',
    图册: 'grid',
    小说分解: 'novel',
    设置: 'settings',
    保存: 'save',
    读取: 'load',
};

const getIcon = (menu: string): IconName => MENU_ICON_MAP[menu] || 'grid';

const MobileQuickMenu: React.FC<Props> = ({
    activeWindow,
    onMenuClick,
    enableHeroinePlan = false,
    enableKungfu = true,
    enableImageManager = false,
    enableNovelDecomposition = false,
    enabledPanels
}) => {
    const [showAllMenus, setShowAllMenus] = useState(false);
    const { enabled, isPlaying, tracks, currentTrackId } = useMusic();
    const currentTrackCover = useMemo(
        () => tracks.find((track) => track.id === currentTrackId)?.封面URL || '',
        [tracks, currentTrackId]
    );
    const availableMenus = useMemo(() => {
        const enabledPanelSet = new Set<WorldTemplatePanelId>(enabledPanels || []);
        const panelAllowed = (panel: WorldTemplatePanelId) => !enabledPanels || enabledPanelSet.has(panel);
        return MENU_CONFIG.filter((item) => {
            if (!panelAllowed(item.panel)) return false;
            if (item.panel === 'kungfu') return enableKungfu;
            if (item.panel === 'heroinePlan') return enableHeroinePlan;
            if (item.panel === 'imageManager') return enableImageManager;
            if (item.panel === 'novelDecomposition') return enableNovelDecomposition;
            return true;
        });
    }, [enableHeroinePlan, enableKungfu, enableImageManager, enableNovelDecomposition, enabledPanels]);
    const primaryMenus = useMemo(
        () => availableMenus
            .filter((item) => typeof item.primaryOrder === 'number')
            .sort((a, b) => (a.primaryOrder || 0) - (b.primaryOrder || 0))
            .slice(0, 5)
            .map((item) => item.label),
        [availableMenus]
    );
    const allMenus = useMemo(() => availableMenus.map((item) => item.label), [availableMenus]);

    const handleMenuClick = (menu: string) => {
        onMenuClick(menu);
        setShowAllMenus(false);
    };

    return (
        <div className="md:hidden border-t border-ui-accent/20 bg-gradient-to-t from-ui-base via-ui-base/95 to-ui-base/80 backdrop-blur-sm pb-2 bg-ui-elevated">
            <div className="px-2 pt-1.5">
                <div className="relative rounded-2xl border border-gray-800 bg-black/40">
                    <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
                    <div className={`grid ${enabled ? 'grid-cols-7' : 'grid-cols-6'}`}>
                        {primaryMenus.slice(0, 3).map((menu) => (
                            <QuickButton
                                key={menu}
                                icon={getIcon(menu)}
                                label={menu}
                                active={activeWindow === menu}
                                onClick={() => handleMenuClick(menu)}
                            />
                        ))}
                        
                        {enabled && (
                            <div className="relative flex flex-col items-center justify-center h-14">
                                <button
                                    onClick={() => handleMenuClick('音乐')}
                                    className={`w-14 h-14 flex-shrink-0 aspect-square rounded-full border-2 border-gray-700 bg-black transition-all active:scale-95 z-50 -translate-y-[20%] bg-ui-elevated ${isPlaying ? 'animate-wuxia-music-disc-rotation' : ''}`}
                                >
                                    {/* Circular Disc Content */}
                                    <div className="absolute inset-0 rounded-full overflow-hidden">
                                        {currentTrackCover ? (
                                            <img src={currentTrackCover} alt="cd" className="w-full h-full object-cover opacity-80" />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center bg-zinc-900 text-ui-accent/40">
                                                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 18V5l12-2v13"></path><circle cx="6" cy="18" r="3"></circle><circle cx="18" cy="16" r="3"></circle></svg>
                                            </div>
                                        )}
                                        {/* Disc Texture Rings */}
                                        <div className="absolute inset-0 border-[6px] border-black/20 rounded-full pointer-events-none ring-1 ring-inset ring-white/5"></div>
                                    </div>

                                    {/* Edge Flow Light */}
                                    {isPlaying && <div className="animate-cd-edge-flow" />}

                                </button>
                            </div>
                        )}

                        {primaryMenus.slice(3).map((menu) => (
                            <QuickButton
                                key={menu}
                                icon={getIcon(menu)}
                                label={menu}
                                active={activeWindow === menu}
                                onClick={() => handleMenuClick(menu)}
                            />
                        ))}
                        <QuickButton
                            icon="more"
                            label={showAllMenus ? '收起' : '更多'}
                            active={showAllMenus}
                            onClick={() => setShowAllMenus((prev) => !prev)}
                        />
                    </div>
                </div>
            </div>

            {showAllMenus && (
                <div className="px-2 pt-2 pb-1">
                    <div className="rounded-2xl border border-gray-800 bg-black/50 overflow-hidden bg-ui-elevated">
                        <div className="px-3 py-2 border-b border-gray-800 flex items-center justify-between">
                            <span className="text-[10px] tracking-[0.18em] text-gray-500">全部功能</span>
                            <span className="text-[10px] text-ui-accent/80">{allMenus.length} 项</span>
                        </div>
                        <div className="max-h-44 overflow-y-auto no-scrollbar p-2">
                            <div className="grid grid-cols-4 gap-2">
                                {allMenus.map((menu) => (
                                    <MenuTile
                                        key={menu}
                                        icon={getIcon(menu)}
                                        label={menu}
                                        active={activeWindow === menu}
                                        onClick={() => handleMenuClick(menu)}
                                    />
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

const QuickButton = ({
    icon,
    label,
    active,
    onClick,
}: {
    icon: IconName;
    label: string;
    active?: boolean;
    onClick: () => void;
}) => (
    <button
        type="button"
        onClick={onClick}
        className={`relative h-14 flex flex-col items-center justify-center gap-1 transition-colors ${
            active ? 'text-ui-accent' : 'text-gray-400 hover:text-ui-text'
        }`}
    >
        {active && <span className="absolute top-0 left-1/2 -translate-x-1/2 w-7 h-0.5 bg-ui-accent rounded-full" />}
        <span className={`h-8 w-8 flex items-center justify-center translate-y-0.5 transition-all ${
            active ? 'scale-110' : ''
        }`}>
            <IconGlyph name={icon} className="h-5 w-5" />
        </span>
        <span className={`text-[10px] tracking-[0.14em] -translate-y-0.5 transition-colors ${
            active ? 'text-ui-accent' : 'text-gray-400'
        }`}>
            {label}
        </span>
    </button>
);

const MenuTile = ({
    icon,
    label,
    active,
    onClick,
}: {
    icon: IconName;
    label: string;
    active?: boolean;
    onClick: () => void;
}) => (
    <button
        type="button"
        onClick={onClick}
        className={`h-16 border rounded-xl flex flex-col items-center justify-center gap-1.5 transition-colors ${
            active
                ? 'border-ui-accent/80 bg-ui-accent/10 text-ui-accent'
                : 'border-gray-800 bg-black/20 text-gray-300 hover:border-ui-accent/60 hover:text-ui-text'
        }`}
    >
        <span className={`h-8 w-8 flex items-center justify-center translate-y-0.5 transition-all ${
            active ? 'scale-110' : ''
        }`}>
            <IconGlyph name={icon} className="h-5 w-5" />
        </span>
        <span className="text-[10px] tracking-[0.12em]">{label}</span>
    </button>
);

const IconGlyph = ({ name, className }: { name: IconName; className?: string }) => {
    const svgClass = className || 'h-4 w-4';

    switch (name) {
        case 'profile':
            return <ProfileIcon className={svgClass} />;
        case 'battle':
            return <BattleIcon className={svgClass} />;
        case 'equipment':
            return <EquipmentIcon className={svgClass} />;
        case 'bag':
            return <BagIcon className={svgClass} />;
        case 'social':
            return <SocialIcon className={svgClass} />;
        case 'kungfu':
            return <KungfuIcon className={svgClass} />;
        case 'world':
            return <WorldIcon className={svgClass} />;
        case 'map':
            return <MapIcon className={svgClass} />;
        case 'more':
            return <MoreIcon className={svgClass} />;
        case 'team':
            return <TeamIcon className={svgClass} />;
        case 'sect':
            return <SectIcon className={svgClass} />;
        case 'task':
            return <TaskIcon className={svgClass} />;
        case 'agreement':
            return <AgreementIcon className={svgClass} />;
        case 'story':
            return <StoryIcon className={svgClass} />;
        case 'plan':
            return <PlanIcon className={svgClass} />;
        case 'memory':
            return <MemoryIcon className={svgClass} />;
        case 'novel':
            return <NovelIcon className={svgClass} />;
        case 'save':
            return <SaveIcon className={svgClass} />;
        case 'load':
            return <LoadIcon className={svgClass} />;
        case 'settings':
            return <SettingsIcon className={svgClass} />;
        default:
            return <GridIcon className={svgClass} />;
    }
};

export default React.memo(MobileQuickMenu);
