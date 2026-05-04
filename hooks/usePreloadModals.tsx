import React from 'react';

type 可预加载组件<T extends React.ComponentType<any>> = React.LazyExoticComponent<T> & {
    preload?: () => Promise<unknown>;
};

const 创建可预加载懒组件 = <T extends React.ComponentType<any>>(
    loader: () => Promise<{ default: T }>
): 可预加载组件<T> => {
    const Component = React.lazy(loader) as 可预加载组件<T>;
    Component.preload = loader;
    return Component;
};

const CharacterModal = 创建可预加载懒组件(() => import('../components/features/Character/CharacterModal'));
const MobileCharacter = 创建可预加载懒组件(() => import('../components/features/Character/MobileCharacter'));
const NewGameWizard = 创建可预加载懒组件(() => import('../components/features/NewGame/NewGameWizard'));
const MobileNewGameWizard = 创建可预加载懒组件(() => import('../components/features/NewGame/mobile/MobileNewGameWizard'));
const SettingsModal = 创建可预加载懒组件(() => import('../components/features/Settings/SettingsModal'));
const MobileSettingsModal = 创建可预加载懒组件(() => import('../components/features/Settings/mobile/MobileSettingsModal'));
const InventoryModal = 创建可预加载懒组件(() => import('../components/features/Inventory/InventoryModal'));
const MobileInventoryModal = 创建可预加载懒组件(() => import('../components/features/Inventory/MobileInventoryModal'));
const EquipmentModal = 创建可预加载懒组件(() => import('../components/features/Equipment/EquipmentModal'));
const BattleModal = 创建可预加载懒组件(() => import('../components/features/Battle/BattleModal'));
const MobileBattleModal = 创建可预加载懒组件(() => import('../components/features/Battle/MobileBattleModal'));
const SocialModal = 创建可预加载懒组件(() => import('../components/features/Social/SocialModal'));
const MobileSocial = 创建可预加载懒组件(() => import('../components/features/Social/MobileSocial'));
const ImageManagerModal = 创建可预加载懒组件(() => import('../components/features/Social/ImageManagerModal'));
const MobileImageManagerModal = 创建可预加载懒组件(() => import('../components/features/Social/mobile/MobileImageManagerModal'));
const WorldbookManagerModal = 创建可预加载懒组件(() => import('../components/features/Worldbook/WorldbookManagerModal'));
const TeamModal = 创建可预加载懒组件(() => import('../components/features/Team/TeamModal'));
const MobileTeamModal = 创建可预加载懒组件(() => import('../components/features/Team/MobileTeamModal'));
const KungfuModal = 创建可预加载懒组件(() => import('../components/features/Kungfu/KungfuModal'));
const MobileKungfuModal = 创建可预加载懒组件(() => import('../components/features/Kungfu/MobileKungfuModal'));
const WorldModal = 创建可预加载懒组件(() => import('../components/features/World/WorldModal'));
const MobileWorldModal = 创建可预加载懒组件(() => import('../components/features/World/MobileWorldModal'));
const MapModal = 创建可预加载懒组件(() => import('../components/features/Map/MapModal'));
const MobileMapModal = 创建可预加载懒组件(() => import('../components/features/Map/MobileMapModal'));
const SectModal = 创建可预加载懒组件(() => import('../components/features/Sect/SectModal'));
const MobileSect = 创建可预加载懒组件(() => import('../components/features/Sect/MobileSect'));
const TaskModal = 创建可预加载懒组件(() => import('../components/features/Task/TaskModal'));
const MobileTask = 创建可预加载懒组件(() => import('../components/features/Task/MobileTask'));
const AgreementModal = 创建可预加载懒组件(() => import('../components/features/Agreement/AgreementModal'));
const MobileAgreementModal = 创建可预加载懒组件(() => import('../components/features/Agreement/MobileAgreementModal'));
const StoryModal = 创建可预加载懒组件(() => import('../components/features/Story/StoryModal'));
const MobileStory = 创建可预加载懒组件(() => import('../components/features/Story/MobileStory'));
const HeroinePlanModal = 创建可预加载懒组件(() => import('../components/features/Story/HeroinePlanModal'));
const MobileHeroinePlanModal = 创建可预加载懒组件(() => import('../components/features/Story/MobileHeroinePlanModal'));
const MemoryModal = 创建可预加载懒组件(() => import('../components/features/Memory/MemoryModal'));
const MobileMemory = 创建可预加载懒组件(() => import('../components/features/Memory/MobileMemory'));
const MemorySummaryFlowModal = 创建可预加载懒组件(() => import('../components/features/Memory/MemorySummaryFlowModal'));
const MemorySummaryFlowMobileModal = 创建可预加载懒组件(() => import('../components/features/Memory/MemorySummaryFlowMobileModal'));
const NpcMemorySummaryFlowModal = 创建可预加载懒组件(() => import('../components/features/Memory/NpcMemorySummaryFlowModal'));
const NpcMemorySummaryFlowMobileModal = 创建可预加载懒组件(() => import('../components/features/Memory/NpcMemorySummaryFlowMobileModal'));
const SaveLoadModal = 创建可预加载懒组件(() => import('../components/features/SaveLoad/SaveLoadModal'));
const MobileMusicPlayer = 创建可预加载懒组件(() => import('../components/features/Music/mobile/MobileMusicPlayer'));
const NovelDecompositionWorkbenchModal = 创建可预加载懒组件(() => import('../components/features/NovelDecomposition/NovelDecompositionWorkbenchModal'));

const 懒加载占位: React.FC = () => (
    <div className="fixed inset-0 z-[260] flex items-center justify-center bg-black/45 px-6 py-10 text-center backdrop-blur-[2px]">
        <div className="rounded-2xl border border-ui-accent/25 bg-black/78 px-6 py-5 text-xs tracking-[0.22em] text-ui-accent/85 shadow-[0_0_36px_rgba(0,0,0,0.52)]">
            卷轴展开中…
        </div>
    </div>
);

const 懒加载边界: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <React.Suspense fallback={<懒加载占位 />}>{children}</React.Suspense>
);

export function usePreloadModals(isMobile: boolean, view: string) {
    React.useEffect(() => {
        if (view !== 'game' || typeof window === 'undefined') return;

        const preloadTargets = isMobile
            ? [
                MobileCharacter,
                MobileInventoryModal,
                MobileSocial,
                MobileTask,
                MobileStory,
                MobileSettingsModal,
                MobileMemory,
                MobileWorldModal,
                MobileMapModal,
                MobileMusicPlayer
            ]
            : [
                CharacterModal,
                InventoryModal,
                SocialModal,
                TaskModal,
                StoryModal,
                SettingsModal,
                MemoryModal,
                WorldModal,
                MapModal,
                SaveLoadModal
            ];

        let cancelled = false;
        const idleWindow = window as typeof window & {
            requestIdleCallback?: (callback: IdleRequestCallback, options?: IdleRequestOptions) => number;
            cancelIdleCallback?: (id: number) => void;
        };

        let idleId: number | null = null;
        let timerId: number | null = null;

        const warmup = () => {
            if (cancelled) return;
            preloadTargets.forEach((target, index) => {
                window.setTimeout(() => {
                    if (cancelled) return;
                    void target.preload?.();
                }, index * 160);
            });
        };

        if (typeof idleWindow.requestIdleCallback === 'function') {
            idleId = idleWindow.requestIdleCallback(() => warmup(), { timeout: 1200 });
        } else {
            timerId = window.setTimeout(warmup, 600);
        }

        return () => {
            cancelled = true;
            if (idleId !== null && typeof idleWindow.cancelIdleCallback === 'function') {
                idleWindow.cancelIdleCallback(idleId);
            }
            if (timerId !== null) {
                window.clearTimeout(timerId);
            }
        };
    }, [isMobile, view]);

    return {
        懒加载边界,
        懒加载占位,
        CharacterModal,
        MobileCharacter,
        NewGameWizard,
        MobileNewGameWizard,
        SettingsModal,
        MobileSettingsModal,
        InventoryModal,
        MobileInventoryModal,
        EquipmentModal,
        BattleModal,
        MobileBattleModal,
        SocialModal,
        MobileSocial,
        ImageManagerModal,
        MobileImageManagerModal,
        WorldbookManagerModal,
        TeamModal,
        MobileTeamModal,
        KungfuModal,
        MobileKungfuModal,
        WorldModal,
        MobileWorldModal,
        MapModal,
        MobileMapModal,
        SectModal,
        MobileSect,
        TaskModal,
        MobileTask,
        AgreementModal,
        MobileAgreementModal,
        StoryModal,
        MobileStory,
        HeroinePlanModal,
        MobileHeroinePlanModal,
        MemoryModal,
        MobileMemory,
        MemorySummaryFlowModal,
        MemorySummaryFlowMobileModal,
        NpcMemorySummaryFlowModal,
        NpcMemorySummaryFlowMobileModal,
        SaveLoadModal,
        MobileMusicPlayer,
        NovelDecompositionWorkbenchModal,
    };
}
