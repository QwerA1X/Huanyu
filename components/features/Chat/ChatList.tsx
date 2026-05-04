import React from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { 聊天记录结构, NPC结构, 视觉设置结构 } from '../../../types';
import TurnItem from './TurnItem';
import { 构建区域文字样式 } from '../../../utils/visualSettings';
import BookLoader from '../../ui/BookLoader';

interface Props {
    history: 聊天记录结构[];
    loading: boolean;
    scrollRef: React.RefObject<HTMLDivElement | null>;
    onUpdateHistory?: (index: number, newJson: string) => Promise<string | null> | string | null;
    onPolishTurn?: (index: number) => Promise<string | null> | string | null;
    visualConfig?: 视觉设置结构;
    socialList?: NPC结构[];
    playerProfile?: { 姓名?: string; 头像图片URL?: string };
    renderCount?: number;
    suppressAutoScrollToken?: number;
    forceScrollToken?: number;
}

type 流式草稿显示结构 = {
    是否思考中: boolean;
    正文内容: string;
    原始内容: string;
};

const 解析流式草稿显示 = (content: string): 流式草稿显示结构 => {
    const source = typeof content === 'string' ? content : '';
    if (!source) {
        return {
            是否思考中: false,
            正文内容: '',
            原始内容: ''
        };
    }

    const bodyOpenRegex = /<\s*正文\s*>/gi;
    const bodyCloseRegex = /<\s*\/\s*正文\s*>/gi;
    let lastBodyOpenIndex = -1;
    let lastBodyOpenLength = 0;
    let bodyOpenMatch: RegExpExecArray | null = null;
    while ((bodyOpenMatch = bodyOpenRegex.exec(source)) !== null) {
        lastBodyOpenIndex = bodyOpenMatch.index;
        lastBodyOpenLength = bodyOpenMatch[0].length;
    }

    const 提取正文片段 = (text: string): string => {
        const target = typeof text === 'string' ? text : '';
        if (!target) return '';
        return target.replace(bodyCloseRegex, '').trimStart();
    };

    if (lastBodyOpenIndex >= 0) {
        const afterThinking = source.slice(lastBodyOpenIndex + lastBodyOpenLength);
        return {
            是否思考中: false,
            正文内容: 提取正文片段(afterThinking),
            原始内容: source
        };
    }

    return {
        是否思考中: source.trim().length > 0,
        正文内容: '',
        原始内容: source
    };
};

const ChatList: React.FC<Props> = ({ history, loading, scrollRef: _scrollRef, onUpdateHistory, onPolishTurn, visualConfig, socialList, playerProfile, renderCount: _renderCount, suppressAutoScrollToken, forceScrollToken }) => {
    const chatStyle = 构建区域文字样式(visualConfig, '聊天');
    const 底部判定阈值 = 120;
    const [接近底部, set接近底部] = React.useState(true);
    const [显示快速置底, set显示快速置底] = React.useState(false);
    const 隐藏按钮计时器Ref = React.useRef<number | null>(null);
    const 待抑制自动滚动Ref = React.useRef(false);
    const 抑制滚动位置Ref = React.useRef<number | null>(null);
    const parentRef = React.useRef<HTMLDivElement>(null);
    const autoScrollRef = React.useRef(true);

    const 清理隐藏按钮计时器 = React.useCallback(() => {
        if (隐藏按钮计时器Ref.current !== null) {
            window.clearTimeout(隐藏按钮计时器Ref.current);
            隐藏按钮计时器Ref.current = null;
        }
    }, []);

    const 判断是否接近底部 = React.useCallback((el: HTMLDivElement): boolean => {
        const 剩余距离 = el.scrollHeight - el.scrollTop - el.clientHeight;
        return 剩余距离 <= 底部判定阈值;
    }, []);

    const 触发快速置底短暂浮现 = React.useCallback(() => {
        set显示快速置底(true);
        清理隐藏按钮计时器();
        隐藏按钮计时器Ref.current = window.setTimeout(() => {
            set显示快速置底(false);
            隐藏按钮计时器Ref.current = null;
        }, 1400);
    }, [清理隐藏按钮计时器]);

    // Turn anchors for structured responses
    const turnAnchors = React.useMemo(() => {
        const anchors: Array<{ index: number; turn: number }> = [];
        let turn = 0;
        history.forEach((msg, index) => {
            if (msg.role === 'assistant' && msg.structuredResponse) {
                anchors.push({ index, turn });
                turn += 1;
            }
        });
        return anchors;
    }, [history]);

    const turnNumberByIndex = React.useMemo(() => {
        const map = new Map<number, number>();
        turnAnchors.forEach(anchor => map.set(anchor.index, anchor.turn));
        return map;
    }, [turnAnchors]);

    const latestTurnAnchorIndex = React.useMemo(() => {
        if (turnAnchors.length === 0) return -1;
        return turnAnchors[turnAnchors.length - 1]!.index;
    }, [turnAnchors]);

    // Virtualizer: render all history, lazy-measure item heights
    const virtualizer = useVirtualizer({
        count: history.length,
        getScrollElement: () => parentRef.current,
        estimateSize: () => 320,
        overscan: 5,
        measureElement: (el) => el.getBoundingClientRect().height,
    });

    // Auto-scroll to bottom on new messages when near bottom
    React.useEffect(() => {
        if (autoScrollRef.current && history.length > 0) {
            virtualizer.scrollToIndex(history.length - 1, { align: 'end' });
        }
    }, [history.length, virtualizer]);

    // Force scroll handler
    React.useEffect(() => {
        if (!forceScrollToken) return;
        autoScrollRef.current = true;
        virtualizer.scrollToIndex(history.length - 1, { align: 'end' });
        set接近底部(true);
        清理隐藏按钮计时器();
        set显示快速置底(false);
    }, [forceScrollToken, history.length, virtualizer, 清理隐藏按钮计时器]);

    // Suppress auto-scroll
    React.useEffect(() => {
        if (!suppressAutoScrollToken) return;
        autoScrollRef.current = false;
        待抑制自动滚动Ref.current = true;
    }, [suppressAutoScrollToken]);

    const handleScroll = React.useCallback(() => {
        const el = parentRef.current;
        if (!el) return;
        const nearBottom = 判断是否接近底部(el);
        set接近底部(nearBottom);
        autoScrollRef.current = nearBottom;
        if (nearBottom) {
            清理隐藏按钮计时器();
            set显示快速置底(false);
        } else {
            触发快速置底短暂浮现();
        }
    }, [判断是否接近底部, 清理隐藏按钮计时器, 触发快速置底短暂浮现]);

    const 快速置底 = React.useCallback(() => {
        autoScrollRef.current = true;
        virtualizer.scrollToIndex(history.length - 1, { align: 'end' });
        set接近底部(true);
        清理隐藏按钮计时器();
        set显示快速置底(false);
    }, [history.length, virtualizer, 清理隐藏按钮计时器]);

    React.useEffect(() => {
        return () => { 清理隐藏按钮计时器(); };
    }, [清理隐藏按钮计时器]);

    if (history.length === 0) {
        return (
            <div className="relative flex-1 min-h-0">
                <div className="h-full overflow-y-auto px-4 md:px-12 py-6 bg-white/8 touch-pan-y" ref={parentRef}>
                    <div className="flex flex-col items-center justify-center h-full opacity-30" style={chatStyle}>
                        <div className="text-6xl text-ui-accent mb-4 select-none">江湖</div>
                        <div className="text-sm tracking-[0.5em] text-ui-text">等待侠士出招</div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="relative flex-1 min-h-0">
            <div
                className="h-full overflow-y-auto px-4 md:px-12 py-6 scroll-smooth custom-scrollbar bg-white/8 touch-pan-y"
                ref={parentRef}
                onScroll={handleScroll}
            >
                <div
                    style={{
                        height: `${virtualizer.getTotalSize()}px`,
                        width: '100%',
                        position: 'relative',
                    }}
                >
                    {virtualizer.getVirtualItems().map((virtualItem) => {
                        const absoluteIdx = virtualItem.index;
                        const msg = history[absoluteIdx]!;

                        // Structured Game Response
                        if (msg.role === 'assistant' && msg.structuredResponse) {
                            const turnNum = turnNumberByIndex.get(absoluteIdx) ?? 0;
                            return (
                                <div
                                    key={absoluteIdx}
                                    ref={virtualizer.measureElement}
                                    data-index={absoluteIdx}
                                    style={{
                                        position: 'absolute',
                                        top: 0,
                                        left: 0,
                                        width: '100%',
                                        transform: `translateY(${virtualItem.start}px)`,
                                    }}
                                >
                                    <TurnItem
                                        response={msg.structuredResponse}
                                        turnNumber={turnNum}
                                        isLatest={absoluteIdx === latestTurnAnchorIndex}
                                        rawJson={msg.rawJson}
                                        inputTokens={msg.inputTokens}
                                        responseDurationSec={msg.responseDurationSec}
                                        outputTokens={msg.outputTokens}
                                        onSaveEdit={(newJson) => onUpdateHistory ? onUpdateHistory(absoluteIdx, newJson) : null}
                                        onPolishTurn={() => onPolishTurn ? onPolishTurn(absoluteIdx) : null}
                                        fontSize={visualConfig?.字体大小}
                                        lineHeight={visualConfig?.段落间距}
                                        collapseThinkingStream={visualConfig?.AI思考流式折叠 !== false}
                                        visualConfig={visualConfig}
                                        socialList={socialList}
                                        playerProfile={playerProfile}
                                    />
                                </div>
                            );
                        }

                        // User Input
                        if (msg.role === 'user') {
                            return (
                                <div
                                    key={absoluteIdx}
                                    ref={virtualizer.measureElement}
                                    data-index={absoluteIdx}
                                    style={{
                                        position: 'absolute',
                                        top: 0,
                                        left: 0,
                                        width: '100%',
                                        transform: `translateY(${virtualItem.start}px)`,
                                    }}
                                    className="flex w-full justify-end animate-slide-in mb-8"
                                >
                                    <div className="relative max-w-[88%] sm:max-w-[80%] bg-ui-elevated text-ui-accent px-3 py-3 sm:p-4 clip-message-right shadow-lg border-r-2 border-ui-accent" style={chatStyle}>
                                        <p className="whitespace-pre-wrap leading-relaxed text-base sm:text-lg">{msg.content}</p>
                                        <div className="text-[9px] text-gray-500 mt-2 text-right font-mono">PLAYER ACTION</div>
                                    </div>
                                </div>
                            );
                        }

                        // Streaming assistant
                        if (msg.role === 'assistant') {
                            const shouldCollapseThinking = visualConfig?.AI思考流式折叠 !== false;
                            const streamDisplay = 解析流式草稿显示(msg.content || '');
                            const displayText = shouldCollapseThinking
                                ? (streamDisplay.正文内容 || (streamDisplay.是否思考中 ? '' : (msg.content || '...')))
                                : (msg.content || '...');

                            return (
                                <div
                                    key={absoluteIdx}
                                    ref={virtualizer.measureElement}
                                    data-index={absoluteIdx}
                                    style={{
                                        position: 'absolute',
                                        top: 0,
                                        left: 0,
                                        width: '100%',
                                        transform: `translateY(${virtualItem.start}px)`,
                                    }}
                                    className="flex w-full justify-center animate-slide-in mb-6"
                                >
                                    <div className="w-full max-w-3xl px-1 md:px-4">
                                        <div className="relative mx-auto max-w-[94%] md:max-w-[88%] rounded-2xl border border-ui-accent/40 bg-gradient-to-b from-ui-accent/10 via-black/55 to-black/65 px-4 py-3 shadow-[0_8px_28px_rgba(0,0,0,0.45)]">
                                            <span className="block text-[10px] tracking-[0.2em] text-ui-accent/90 font-mono mb-2">流式草稿</span>
                                            {shouldCollapseThinking && streamDisplay.是否思考中 && (
                                                <div className="mb-3 flex items-center gap-2 rounded-xl border border-ui-accent/30 bg-black/35 px-3 py-2 text-ui-accent/90 shadow-[inset_0_0_18px_rgba(255,215,110,0.08)]">
                                                    <span className="inline-flex items-center gap-1.5 text-[11px] font-mono tracking-[0.18em] uppercase">
                                                        <span className="relative flex h-2.5 w-2.5">
                                                            <span className="absolute inline-flex h-full w-full rounded-full bg-ui-accent/40 animate-ping"></span>
                                                            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-ui-accent/80"></span>
                                                        </span>
                                                        AI思考中
                                                    </span>
                                                </div>
                                            )}
                                            <p className="whitespace-pre-wrap leading-relaxed text-gray-100" style={chatStyle}>{displayText || '...'}</p>
                                            <div className="mt-2 flex items-center justify-between">
                                                <span className="text-[9px] text-ui-accent/75 font-mono tracking-[0.12em]">STREAMING</span>
                                                <span className="inline-flex items-center gap-1 text-ui-accent/70">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-ui-accent/70 animate-pulse"></span>
                                                    <span className="w-1.5 h-1.5 rounded-full bg-ui-accent/55 animate-pulse [animation-delay:120ms]"></span>
                                                    <span className="w-1.5 h-1.5 rounded-full bg-ui-accent/40 animate-pulse [animation-delay:240ms]"></span>
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        }

                        // System messages
                        if (msg.role === 'system') {
                            return (
                                <div
                                    key={absoluteIdx}
                                    ref={virtualizer.measureElement}
                                    data-index={absoluteIdx}
                                    style={{
                                        position: 'absolute',
                                        top: 0,
                                        left: 0,
                                        width: '100%',
                                        transform: `translateY(${virtualItem.start}px)`,
                                    }}
                                    className="flex w-full justify-center mb-4 opacity-90"
                                >
                                    <div className="bg-black/40 text-ui-accent/90 text-xs px-4 py-2 border border-ui-accent/30 font-mono rounded">{msg.content}</div>
                                </div>
                            );
                        }

                        // Fallback
                        return (
                            <div
                                key={absoluteIdx}
                                ref={virtualizer.measureElement}
                                data-index={absoluteIdx}
                                style={{
                                    position: 'absolute',
                                    top: 0,
                                    left: 0,
                                    width: '100%',
                                    transform: `translateY(${virtualItem.start}px)`,
                                }}
                                className="flex w-full justify-center mb-4 opacity-70"
                            >
                                <div className="bg-red-900/20 text-red-400 text-xs px-4 py-1 border border-red-900/50 font-mono">
                                    [{(msg.role as string).toUpperCase()}] {msg.content}
                                </div>
                            </div>
                        );
                    })}
                </div>

                {loading && (
                    <div className="flex justify-center mt-6 mb-10 w-full font-sans italic text-ui-accent">
                        <BookLoader text="乾坤推演中..." />
                    </div>
                )}
            </div>

            {!接近底部 && 显示快速置底 && (
                <button
                    type="button"
                    onClick={快速置底}
                    className="absolute right-4 md:right-8 bottom-4 md:bottom-6 z-20 w-10 h-10 flex items-center justify-center rounded-full border border-ui-accent/60 bg-black/75 text-ui-accent shadow-[0_6px_20px_rgba(0,0,0,0.55)] transition-all hover:border-ui-accent hover:text-ui-accent hover:bg-black/90"
                    title="快速置底"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                    </svg>
                </button>
            )}
        </div>
    );
};

export default React.memo(ChatList);
