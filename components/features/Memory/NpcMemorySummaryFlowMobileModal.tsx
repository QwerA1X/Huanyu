import React from 'react';

type 阶段类型 = 'remind' | 'processing' | 'review';

interface 任务快照 {
    npcId: string;
    npcName: string;
    批次条数: number;
    起始索引: number;
    结束索引: number;
    起始时间: string;
    结束时间: string;
    触发方式?: 'auto' | 'manual';
    预留原始条数: number;
}

interface Props {
    open: boolean;
    stage: 阶段类型;
    task: 任务快照 | null;
    queueLength: number;
    draft: string;
    error?: string;
    onStart: () => void;
    onCancel: () => void;
    onBack: () => void;
    onDraftChange: (next: string) => void;
    onApply: () => void;
}

const NpcMemorySummaryFlowMobileModal: React.FC<Props> = ({
    open,
    stage,
    task,
    queueLength,
    draft,
    error,
    onStart,
    onCancel,
    onBack,
    onDraftChange,
    onApply
}) => {
    if (!open || !task) return null;

    return (
        <div className="fixed inset-0 z-[233] bg-ui-base/85 backdrop-blur-sm flex md:hidden">
            <div className="w-full h-full flex flex-col bg-ui-base/95">
                <div className="shrink-0 px-4 py-3 border-b border-ui-border/80 bg-ui-base/50 flex items-center justify-between">
                    <div className="text-ui-accent font-bold tracking-wider text-sm">NPC记忆总结（移动端）</div>
                    {stage !== 'processing' && (
                        <button
                            type="button"
                            onClick={onCancel}
                            className="px-2 py-1 text-[11px] rounded border border-gray-700 text-ui-text-muted"
                        >
                            关闭
                        </button>
                    )}
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4">
                    <div className="text-[11px] text-ui-text-muted leading-relaxed">
                        当前任务：{task.npcName}，索引 {task.起始索引} - {task.结束索引}，共 {task.批次条数} 条，时间范围 {task.起始时间} - {task.结束时间}。
                        {' '}保留后续 {task.预留原始条数} 条原始记忆。
                        {queueLength > 1 ? ` 队列剩余 ${queueLength - 1} 个 NPC。` : ''}
                    </div>

                    {stage === 'remind' && (
                        <div className="rounded-lg border border-ui-info/30 bg-ui-info/5 p-3 text-sm text-gray-200 leading-relaxed">
                            检测到 NPC 原始记忆达到总结条件，需要先沉淀旧记忆。
                        </div>
                    )}

                    {stage === 'processing' && (
                        <div className="h-full min-h-[220px] flex flex-col items-center justify-center gap-3">
                            <div className="w-10 h-10 border-2 border-ui-accent/40 border-t-ui-accent rounded-full animate-spin" />
                            <div className="text-sm text-ui-text-secondary">正在生成 NPC 总结记忆，请稍候...</div>
                            <div className="text-[11px] text-ui-text-muted">完成后将进入确认与修改阶段</div>
                        </div>
                    )}

                    {stage === 'review' && (
                        <>
                            {error && (
                                <div className="rounded border border-red-500/30 bg-red-950/20 p-3 text-[11px] text-red-200 whitespace-pre-wrap">
                                    {error}
                                </div>
                            )}
                            <textarea
                                value={draft}
                                onChange={(e) => onDraftChange(e.target.value)}
                                className="w-full h-[46vh] bg-ui-base/70 border border-gray-700 rounded-lg p-3 text-[11px] text-gray-200 leading-relaxed font-mono resize-none outline-none focus:border-ui-accent/50 no-scrollbar"
                                placeholder="这里是 NPC 总结记忆结果。你可以直接修改，然后点击“确认写入”。"
                            />
                        </>
                    )}
                </div>

                {stage !== 'processing' && (
                    <div className="shrink-0 border-t border-ui-border/80 bg-ui-base/60 px-3 py-3 pb-[calc(env(safe-area-inset-bottom)+12px)]">
                        {stage === 'remind' && (
                            <div className="grid grid-cols-2 gap-2">
                                <button
                                    type="button"
                                    onClick={onCancel}
                                    className="px-3 py-2 text-xs rounded border border-gray-700 text-ui-text-secondary"
                                >
                                    稍后处理
                                </button>
                                <button
                                    type="button"
                                    onClick={onStart}
                                    className="px-3 py-2 text-xs rounded border border-ui-accent/50 text-ui-accent"
                                >
                                    确认并开始
                                </button>
                            </div>
                        )}

                        {stage === 'review' && (
                            <div className="grid grid-cols-3 gap-2">
                                <button
                                    type="button"
                                    onClick={onBack}
                                    className="px-2 py-2 text-[11px] rounded border border-gray-700 text-ui-text-secondary"
                                >
                                    返回
                                </button>
                                <button
                                    type="button"
                                    onClick={onStart}
                                    className="px-2 py-2 text-[11px] rounded border border-ui-info/50 text-ui-info"
                                >
                                    重生
                                </button>
                                <button
                                    type="button"
                                    onClick={onApply}
                                    className="px-2 py-2 text-[11px] rounded border border-ui-accent/50 text-ui-accent"
                                >
                                    确认写入
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default NpcMemorySummaryFlowMobileModal;
