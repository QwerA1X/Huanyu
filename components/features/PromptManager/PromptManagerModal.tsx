import React, { useState } from 'react';
import { 提示词结构 } from '../../../types';
import { Button } from '@/ui';
import { 构建区域文字样式 } from '../../../utils/visualSettings';

interface Props {
    prompts: 提示词结构[];
    onUpdatePrompts: (prompts: 提示词结构[]) => void;
    onClose: () => void;
}

const PromptManagerModal: React.FC<Props> = ({ prompts, onUpdatePrompts, onClose }) => {
    const [filter, setFilter] = useState<string>('全部');
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editContent, setEditContent] = useState('');
    const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
    const pushNotice = (type: 'success' | 'error', text: string) => {
        setNotice({ type, text });
        setTimeout(() => setNotice(null), 2200);
    };

    const categories = ['全部', '核心设定', '数值设定', '难度设定', '写作设定', '自定义'];
    const filteredPrompts = filter === '全部' 
        ? prompts 
        : prompts.filter(p => p.类型 === filter);

    const handleToggleEnable = (id: string) => {
        const updated = prompts.map(p => 
            p.id === id ? { ...p, 启用: !p.启用 } : p
        );
        onUpdatePrompts(updated);
    };

    const handleEdit = (id: string, content: string) => {
        setEditingId(id);
        setEditContent(content);
    };

    const handleSaveEdit = () => {
        if (!editingId) return;
        const updated = prompts.map(p => 
            p.id === editingId ? { ...p, 内容: editContent } : p
        );
        onUpdatePrompts(updated);
        setEditingId(null);
    };

    const handleCancelEdit = () => {
        setEditingId(null);
    };

    const handleImport = () => {
        pushNotice('error', '导入功能待实现');
    };

    const handleExport = () => {
        pushNotice('error', '导出功能待实现');
    };

    const handleAddNew = () => {
        const newPrompt: 提示词结构 = {
            id: `custom_${Date.now()}`,
            标题: '新提示词',
            内容: '',
            类型: '自定义',
            启用: true,
        };
        onUpdatePrompts([...prompts, newPrompt]);
        setEditingId(newPrompt.id);
        setEditContent('');
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ui-base/70 backdrop-blur-sm">
            <div className="relative w-full max-w-6xl h-5/6 rounded-2xl border border-ui-accent/30 bg-ui-base overflow-hidden bg-ui-elevated">
                <div className="absolute inset-0 opacity-10 pointer-events-none bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-accent via-transparent to-transparent"></div>
                
                {/* 标题栏 */}
                <div className="relative p-6 border-b border-ui-accent/20 flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-black tracking-wider text-ui-accent">提示词管理系统</h1>
                        <p className="text-ui-text-muted mt-1">管理所有系统提示词，调整内容与开关</p>
                    </div>
                    <div className="flex gap-3">
                        <Button variant="secondary" onClick={handleImport}>导入</Button>
                        <Button variant="secondary" onClick={handleExport}>导出</Button>
                        <Button variant="primary" onClick={handleAddNew}>新增</Button>
                        <Button variant="secondary" onClick={onClose}>关闭</Button>
                    </div>
                </div>

                {notice && (
                    <div className={`relative mx-6 mt-3 text-xs px-3 py-2 border rounded ${
                        notice.type === 'success'
                            ? 'border-green-500/40 bg-green-900/20 text-green-300'
                            : 'border-ui-danger/40 bg-red-900/20 text-red-300'
                    }`}>
                        {notice.text}
                    </div>
                )}

                {/* 过滤栏 */}
                <div className="relative p-4 border-b border-ui-accent/10 flex items-center gap-4">
                    <span className="text-ui-text-secondary">分类:</span>
                    <div className="flex gap-2">
                        {categories.map(cat => (
                            <button
                                key={cat}
                                className={`px-4 py-2 rounded-full border text-sm transition-colors ${filter === cat 
                                    ? 'border-ui-accent bg-accent/10 text-ui-accent' 
                                    : 'border-gray-700 text-ui-text-muted hover:border-ui-accent/60 hover:text-ui-text'
                                }`}
                                onClick={() => setFilter(cat)}
                            >
                                {cat}
                            </button>
                        ))}
                    </div>
                    <div className="ml-auto text-sm text-ui-text-muted">
                        共 {filteredPrompts.length} 条提示词
                    </div>
                </div>

                {/* 内容区域 */}
                <div className="relative h-full overflow-y-auto p-6">
                    <div className="grid grid-cols-1 gap-4">
                        {filteredPrompts.map(prompt => (
                            <div 
                                key={prompt.id} 
                                className={`rounded-xl border p-5 transition-all ${prompt.启用 
                                    ? 'border-ui-accent/40 bg-accent/5' 
                                    : 'border-ui-border bg-ui-base/30'
                                }`}
                            >
                                <div className="flex items-center justify-between mb-3">
                                    <div className="flex items-center gap-3">
                                        <button 
                                            className={`w-6 h-6 rounded-full border flex items-center justify-center ${prompt.启用 
                                                ? 'border-ui-accent bg-accent' 
                                                : 'border-gray-600 bg-transparent'
                                            }`}
                                            onClick={() => handleToggleEnable(prompt.id)}
                                        >
                                            {prompt.启用 && (
                                                <svg className="w-3 h-3 text-ui-text" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                                                </svg>
                                            )}
                                        </button>
                                        <span className="font-bold text-lg text-ui-text">{prompt.标题}</span>
                                        <span className="px-3 py-1 rounded-full text-xs border border-ui-accent/40 text-ui-accent">
                                            {prompt.类型}
                                        </span>
                                    </div>
                                    <div className="flex gap-2">
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => handleEdit(prompt.id, prompt.内容)}
                                        >
                                            编辑
                                        </Button>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => navigator.clipboard.writeText(prompt.内容)}
                                        >
                                            复制
                                        </Button>
                                    </div>
                                </div>

                                {editingId === prompt.id ? (
                                    <div className="mt-4">
                                        <textarea 
                                            className="w-full h-64 p-4 rounded-lg border border-ui-accent/30 bg-ui-base/50 text-ui-text font-mono text-sm"
                                            value={editContent}
                                            onChange={(e) => setEditContent(e.target.value)}
                                            placeholder="输入提示词内容..."
                                        />
                                        <div className="flex gap-3 mt-4">
                                            <Button variant="primary" onClick={handleSaveEdit}>保存</Button>
                                            <Button variant="secondary" onClick={handleCancelEdit}>取消</Button>
                                        </div>
                                    </div>
                                ) : (
                                    <pre className="whitespace-pre-wrap break-words font-mono text-sm text-ui-text-secondary bg-ui-base/30 p-4 rounded-lg max-h-60 overflow-y-auto">
                                        {prompt.内容}
                                    </pre>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PromptManagerModal;