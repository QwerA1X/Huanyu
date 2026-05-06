import React from 'react';
import { Button } from '../../ui';
import { 视觉设置结构 } from '../../types';
import { 构建区域文字样式 } from '../../utils/visualSettings';
import { useMusic } from '../features/Music/MusicProvider';
import MusicPlayerUI from '../features/Music/MusicPlayerUI';
import type { WorldTemplatePanelId } from '../../worldTemplates/types';

interface Props {
    onOpenSettings: () => void;
    onOpenInventory: () => void;
    onOpenEquipment: () => void;
    onOpenBattle: () => void;
    onOpenTeam: () => void;
    onOpenSocial: () => void;
    onOpenKungfu: () => void;
    onOpenWorld: () => void;
    onOpenMap: () => void;
    onOpenSect: () => void;
    onOpenTask: () => void;
    onOpenAgreement: () => void;
    onOpenStory: () => void;
    onOpenHeroinePlan: () => void;
    onOpenMemory: () => void;
    onOpenImageManager?: () => void;
    onOpenNovelDecomposition?: () => void;
    worldEvolutionEnabled?: boolean;
    worldEvolutionUpdating?: boolean;
    enableHeroinePlan?: boolean;
    enableKungfu?: boolean;
    onSave: () => void;
    onLoad: () => void;
    visualConfig?: 视觉设置结构;
    enabledPanels?: WorldTemplatePanelId[];
}

type MenuItem = {
    panel: WorldTemplatePanelId;
    label: string;
    action: () => void;
    color?: string;
    className?: string;
};

const RightPanel: React.FC<Props> = ({
    onOpenSettings, onOpenInventory, onOpenEquipment, onOpenBattle, onOpenTeam,
    onOpenSocial, onOpenKungfu, onOpenWorld, onOpenMap, onOpenSect,
    onOpenTask, onOpenAgreement, onOpenStory, onOpenHeroinePlan, onOpenMemory, onOpenImageManager,
    onOpenNovelDecomposition,
    worldEvolutionEnabled = false,
    worldEvolutionUpdating = false,
    enableHeroinePlan = false,
    enableKungfu = true,
    onSave, onLoad, visualConfig, enabledPanels
}) => {
    const { enabled, currentLyric } = useMusic();
    const areaStyle = 构建区域文字样式(visualConfig, '右侧栏');
    const 字号缩放 = (ratio: number, min = 9) => `${Math.max(min, Math.round((Number(areaStyle.fontSize) || 13) * ratio))}px`;
    
    const enabledPanelSet = React.useMemo(
        () => new Set<WorldTemplatePanelId>(enabledPanels || []),
        [enabledPanels]
    );
    const panelAllowed = React.useCallback(
        (panel: WorldTemplatePanelId) => !enabledPanels || enabledPanelSet.has(panel),
        [enabledPanelSet, enabledPanels]
    );

    const MENU_ITEMS: MenuItem[] = [
        { panel: 'battle' as const, label: '战斗', action: onOpenBattle, color: 'primary' },
        { panel: 'equipment' as const, label: '装备', action: onOpenEquipment, color: 'primary' },
        { panel: 'inventory' as const, label: '背包', action: onOpenInventory, color: 'primary' },
        { panel: 'team' as const, label: '队伍', action: onOpenTeam, color: 'primary' },
        { panel: 'social' as const, label: '社交', action: onOpenSocial, color: 'primary' },
        ...(enableKungfu ? [{ panel: 'kungfu' as const, label: '功法', action: onOpenKungfu, color: 'primary' }] : []),
        {
            panel: 'world' as const,
            label: worldEvolutionUpdating ? '世界·更新中' : '世界',
            action: onOpenWorld,
            color: worldEvolutionUpdating ? 'secondary' : 'primary',
            className: worldEvolutionEnabled && worldEvolutionUpdating
                ? 'animate-pulse border border-ui-border bg-ui-elevated'
                : ''
        },
        { panel: 'map' as const, label: '地图', action: onOpenMap, color: 'primary' },
        { panel: 'sect' as const, label: '门派', action: onOpenSect, color: 'primary' },
        { panel: 'task' as const, label: '任务', action: onOpenTask, color: 'primary' },
        { panel: 'agreement' as const, label: '约定', action: onOpenAgreement, color: 'primary' },
        { panel: 'story' as const, label: '剧情', action: onOpenStory, color: 'primary' },
        ...(enableHeroinePlan ? [{ panel: 'heroinePlan' as const, label: '规划', action: onOpenHeroinePlan, color: 'primary' }] : []),
        { panel: 'memory' as const, label: '记忆', action: onOpenMemory, color: 'primary' },
        ...(onOpenImageManager ? [{ panel: 'imageManager' as const, label: '图册', action: onOpenImageManager, color: 'secondary' }] : []),
        ...(onOpenNovelDecomposition ? [{ panel: 'novelDecomposition' as const, label: '小说分解', action: onOpenNovelDecomposition, color: 'secondary' }] : []),
    ].filter((item) => panelAllowed(item.panel));

    const SYSTEM_ITEMS = [
        { panel: 'save' as const, label: '保存进度', action: onSave },
        { panel: 'load' as const, label: '读取进度', action: onLoad },
        { panel: 'settings' as const, label: '江湖设置', action: onOpenSettings },
    ].filter((item) => panelAllowed(item.panel));

    return (
        <div className="h-full flex flex-col p-3 border-l border-ui-accent/20 relative bg-transparent" style={areaStyle}>
            <div className="absolute inset-0 opacity-5 pointer-events-none bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-ui-accent-muted via-ui-base to-ui-base"></div>
            
            {enabled ? (
                <div className="mb-4 pb-4 border-b border-ui-border shrink-0">
                    <MusicPlayerUI />
                </div>
            ) : (
                <div className="mb-4 text-center border-b border-ui-border pb-4 relative h-[80px] flex flex-col justify-center shrink-0">
                    <h1 className="font-medium text-lg tracking-[0.5em] opacity-90" style={{ ...areaStyle, color: areaStyle.color || undefined, fontSize: 字号缩放(1.85, 20) }}>天机</h1>
                    <div className="text-xs text-ui-text-muted tracking-[0.3em] mt-1 uppercase" style={{ fontSize: 字号缩放(0.7, 9), lineHeight: 1.2 }}>System Menu</div>
                    <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-1/2 h-px bg-gradient-to-r from-transparent via-ui-accent/50 to-transparent"></div>
                </div>
            )}

            {enabled && currentLyric && (
                <div className="mb-2 -mt-1 text-center overflow-hidden animate-in fade-in duration-700 h-8 flex items-center justify-center">
                    <p className="text-[10px] text-ui-accent/90 italic tracking-wider leading-tight px-2 line-clamp-2">
                        {currentLyric}
                    </p>
                </div>
            )}

            <div className="flex-1 flex flex-col gap-3 relative py-2 min-h-0">
                <div className="absolute inset-0 border border-ui-border bg-ui-elevated/40 pointer-events-none">
                    <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-ui-border-strong"></div>
                    <div className="absolute top-0 right-0 w-2 h-2 border-t border-r border-ui-border-strong"></div>
                    <div className="absolute bottom-0 left-0 w-2 h-2 border-b border-l border-ui-border-strong"></div>
                    <div className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-ui-border-strong"></div>
                </div>
                <div className="p-4 space-y-3 h-full overflow-y-auto no-scrollbar relative z-10">
                    {MENU_ITEMS.map((item) => (
                        <Button
                            key={item.label}
                            onClick={item.action}
                            variant={item.color as any}
                            className={`w-full text-center py-2 text-sm tracking-widest hover:scale-[1.02] transition-transform border-opacity-60 ${item.className || ''}`}
                        >
                            <span style={{ fontFamily: areaStyle.fontFamily, fontStyle: areaStyle.fontStyle, fontSize: 字号缩放(1, 12), lineHeight: areaStyle.lineHeight }}>{item.label}</span>
                        </Button>
                    ))}
                </div>
            </div>
            <div className="mt-4 pt-4 border-t border-ui-border space-y-2 shrink-0">
                {SYSTEM_ITEMS.map((item) => (
                    <button
                        key={item.label}
                        onClick={item.action}
                        className="w-full text-center transition-all py-1.5 uppercase tracking-wider border border-transparent hover:border-ui-border hover:bg-ui-border-light/50 rounded-sm"
                        style={{ ...areaStyle, fontSize: 字号缩放(0.77, 10) }}
                    >
                        [ {item.label} ]
                    </button>
                ))}
            </div>
            <div className="absolute bottom-0 left-0 w-full h-8 bg-gradient-to-t from-ui-base/80 to-transparent pointer-events-none"></div>
        </div>
    );
};

export default React.memo(RightPanel);
