
import React from 'react';
import { Button } from '@/ui';
import { ThemeToggle } from './ThemeToggle';

const requestBrowserFullscreen = () => {
    const doc = document as Document & {
        webkitFullscreenElement?: Element;
        webkitExitFullscreen?: () => Promise<void> | void;
        msFullscreenElement?: Element;
        msExitFullscreen?: () => Promise<void> | void;
    };

    const root = document.documentElement as HTMLElement & {
        webkitRequestFullscreen?: () => Promise<void> | void;
        msRequestFullscreen?: () => Promise<void> | void;
    };

    const isFullscreen = !!(
        document.fullscreenElement ||
        doc.webkitFullscreenElement ||
        doc.msFullscreenElement
    );

    if (!isFullscreen) {
        const enter = root.requestFullscreen || root.webkitRequestFullscreen || root.msRequestFullscreen;
        if (enter) {
            Promise.resolve(enter.call(root)).catch((err: unknown) => {
                console.error('进入全屏失败:', err);
            });
        }
        return;
    }

    const exit = document.exitFullscreen || doc.webkitExitFullscreen || doc.msExitFullscreen;
    if (exit) {
        Promise.resolve(exit.call(document)).catch((err: unknown) => {
            console.error('退出全屏失败:', err);
        });
    }
};

interface Props {
    onStart: () => void;
    onLoad: () => void;
    onImageManager: () => void;
    onWorldbookManager: () => void;
    onNovelDecomposition: () => void;
    onSettings: () => void;
    hasSave: boolean;
}

const LandingPage: React.FC<Props> = ({ onStart, onLoad, onImageManager, onWorldbookManager, onNovelDecomposition, onSettings, hasSave }) => {
    return (
        <div className="h-full w-full flex flex-col items-center justify-center relative overflow-hidden bg-ui-base z-40 rounded-xl">
            {/* Background Effects */}
            <div className="absolute inset-0 bg-ui-base"></div>

            {/* 主题切换 */}
            <ThemeToggle className="absolute right-14 top-4 z-20 w-9 h-9 flex items-center justify-center rounded-lg text-ui-text-secondary opacity-30 hover:opacity-100 hover:border hover:border-ui-border hover:bg-ui-base/50 transition-all" />

            {/* 全屏按钮 */}
            <button
                type="button"
                onClick={requestBrowserFullscreen}
                className="absolute right-4 top-4 z-20 w-9 h-9 flex items-center justify-center rounded-lg text-ui-text-secondary opacity-30 hover:opacity-100 hover:border hover:border-ui-border hover:bg-ui-base/50 transition-all"
                title="切换全屏"
            >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 8.25M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15.75M20.25 3.75h-4.5m4.5 0v4.5m0-4.5L15 8.25M20.25 20.25h-4.5m4.5 0v-4.5m0 4.5L15 15.75" />
                </svg>
            </button>

            {/* Main Title Area */}
            <div className="relative z-10 flex flex-col items-center mb-16 animate-fadeIn">
                 <h1
                    onClick={requestBrowserFullscreen}
                    className="font-display font-normal text-ui-text tracking-[0.1em] select-none text-center cursor-pointer"
                    style={{ fontSize: 'clamp(3.5rem, 9vw, 6rem)' }}
                    title="点击切换全屏"
                 >
                    寰宇沙盒
                 </h1>
                 <p className="text-[10px] text-ui-text-muted tracking-[0.3em] uppercase mt-2">Universal Sandbox</p>
            </div>

            {/* Menu Options */}
            <div className="relative z-10 flex flex-col gap-3 w-64 max-w-md animate-slide-in delay-100">
                <Button onClick={onStart} variant="ghost" size="lg" className="w-full bg-ui-elevated/60 border border-ui-border text-ui-text hover:bg-ui-elevated hover:border-ui-border-strong">
                    新辟寰宇
                </Button>

                <Button
                    onClick={onLoad}
                    variant="ghost"
                    size="lg"
                    className={`w-full bg-ui-elevated/60 border border-ui-border text-ui-text hover:bg-ui-elevated hover:border-ui-border-strong ${!hasSave ? 'opacity-40 cursor-not-allowed' : ''}`}
                    disabled={!hasSave}
                >
                    复启寰宇
                </Button>

                <Button onClick={onImageManager} variant="ghost" size="lg" className="w-full bg-ui-elevated/60 border border-ui-border text-ui-text hover:bg-ui-elevated hover:border-ui-border-strong">
                    图片管理
                </Button>

                <Button onClick={onWorldbookManager} variant="ghost" size="lg" className="w-full bg-ui-elevated/60 border border-ui-border text-ui-text hover:bg-ui-elevated hover:border-ui-border-strong">
                    世界书管理
                </Button>

                <Button onClick={onNovelDecomposition} variant="ghost" size="lg" className="w-full bg-ui-elevated/60 border border-ui-border text-ui-text hover:bg-ui-elevated hover:border-ui-border-strong">
                    小说分解
                </Button>

                <Button onClick={onSettings} variant="ghost" size="lg" className="w-full bg-ui-elevated/60 border border-ui-border text-ui-text hover:bg-ui-elevated hover:border-ui-border-strong">
                    设置
                </Button>
            </div>

            {/* Footer */}
            <div className="absolute bottom-8 text-[10px] text-ui-text-muted font-mono tracking-[0.3em] opacity-60">
                VER 0.0.1 ALPHA
            </div>
            

        </div>
    );
};

export default LandingPage;
