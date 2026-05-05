import React, { useEffect, useMemo, useState } from 'react';
import { 接口设置结构, 单接口配置结构, 功能模型占位配置结构 } from '../../../types';
import { Button, Toggle, Select } from '@/ui';
import { 规范化接口设置 } from '../../../utils/apiConfig';

interface Props {
    settings: 接口设置结构;
    onSave: (settings: 接口设置结构) => void;
}

const VariableModelSettings: React.FC<Props> = ({ settings, onSave }) => {
    const [form, setForm] = useState<接口设置结构>(() => 规范化接口设置(settings));
    const [modelOptions, setModelOptions] = useState<string[]>([]);
    const [loadingModels, setLoadingModels] = useState(false);
    const [message, setMessage] = useState('');
    const [showSuccess, setShowSuccess] = useState(false);

    useEffect(() => {
        const normalized = 规范化接口设置(settings);
        setForm(normalized);
        setModelOptions([]);
    }, [settings]);

    const activeConfig = useMemo<单接口配置结构 | null>(() => {
        if (!form.configs.length) return null;
        const selected = form.configs.find((cfg) => cfg.id === form.activeConfigId);
        return selected || form.configs[0] || null;
    }, [form.activeConfigId, form.configs]);

    const 主剧情解析模型 = useMemo(() => {
        return (activeConfig?.model || '').trim() || (form.功能模型占位.主剧情使用模型 || '').trim();
    }, [activeConfig?.model, form.功能模型占位.主剧情使用模型]);

    const 独立模型开启 = Boolean(form.功能模型占位.变量计算独立模型开关);
    const 独立API地址 = (form.功能模型占位.变量计算API地址 || '').trim();
    const 独立API密钥 = (form.功能模型占位.变量计算API密钥 || '').trim();

    const updatePlaceholder = <K extends keyof 功能模型占位配置结构>(key: K, value: 功能模型占位配置结构[K]) => {
        setForm((prev) => ({
            ...prev,
            功能模型占位: {
                ...prev.功能模型占位,
                [key]: value
            }
        }));
    };

    const fetchModelsFromCurrentConfig = async (): Promise<string[] | null> => {
        const resolvedBaseUrl = 独立模型开启 && 独立API地址
            ? 独立API地址
            : (activeConfig?.baseUrl || '');
        const resolvedApiKey = 独立模型开启 && 独立API密钥
            ? 独立API密钥
            : (activeConfig?.apiKey || '');
        if (!resolvedApiKey || !resolvedBaseUrl) {
            setMessage('请先填写可用的 API Key 与 Base URL（支持独立变量接口）。');
            return null;
        }
        try {
            const base = resolvedBaseUrl.replace(/\/+$/, '');
            const normalized = base.replace(/\/v1$/i, '');
            const candidateUrls = Array.from(new Set([
                `${normalized}/v1/models`,
                `${normalized}/models`,
                `${base}/models`
            ]));
            for (const url of candidateUrls) {
                const res = await fetch(url, {
                    headers: {
                        Authorization: `Bearer ${resolvedApiKey}`
                    }
                });
                if (!res.ok) continue;
                const data = await res.json();
                if (data && Array.isArray(data.data)) {
                    return data.data.map((m: any) => m?.id).filter(Boolean);
                }
            }
            setMessage('获取失败：返回格式错误。');
            return null;
        } catch (e: any) {
            setMessage(`获取失败：${e.message}`);
            return null;
        }
    };

    const handleFetchModels = async () => {
        setLoadingModels(true);
        setMessage('');
        const models = await fetchModelsFromCurrentConfig();
        if (models) {
            setModelOptions(models);
            setMessage('变量生成模型列表获取成功。');
        }
        setLoadingModels(false);
    };

    const handleToggleIndependent = (checked: boolean) => {
        setForm((prev) => {
            return {
                ...prev,
                功能模型占位: {
                    ...prev.功能模型占位,
                    变量计算独立模型开关: checked,
                    变量计算使用模型: (prev.功能模型占位.变量计算使用模型 || '').trim() || 主剧情解析模型 || ''
                }
            };
        });
    };

    const handleSave = () => {
        if (独立模型开启 && !(form.功能模型占位.变量计算使用模型 || '').trim()) {
            setMessage('已开启变量独立模型，请先获取列表并选择模型。');
            return;
        }
        const normalized = 规范化接口设置(form);
        onSave(normalized);
        setForm(normalized);
        setShowSuccess(true);
        setTimeout(() => setShowSuccess(false), 2000);
    };

    const variableModelValue = (form.功能模型占位.变量计算使用模型 || '').trim();
    const variableModelDisplay = 独立模型开启 ? variableModelValue : 主剧情解析模型;
    const selectOptions = Array.from(
        new Set(
            [
                ...modelOptions,
                variableModelValue,
                主剧情解析模型
            ]
                .map((item) => (item || '').trim())
                .filter(Boolean)
        )
    );

    return (
        <div className="space-y-6 text-sm animate-fadeIn">
            <div className="flex items-center justify-between border-b border-cyan-500/30 pb-3 mb-6">
                <div>
                    <h3 className="text-cyan-200 font-sans font-bold text-xl">变量生成</h3>
                    <div className="mt-1 text-xs text-ui-text-muted">统一管理变量生成总开关、模型与接口。这里的开关只影响本地确定性修正和独立变量生成链路，不再向主剧情正文上下文注入旧式变量命令协议。</div>
                </div>
            </div>

            <div className="rounded-md border border-cyan-500/20 bg-cyan-950/10 p-4 space-y-4">
                <div className="text-[11px] text-ui-text-muted">
                    当前启用接口配置：{activeConfig?.名称 || '未配置'}。开启后，会启用本地确定性修正与独立变量生成链路；关闭后，两者都会停用，但不会影响主剧情正文上下文。
                </div>

                <label className="flex items-center justify-between gap-3 text-xs text-ui-text-secondary">
                    <span>启用变量生成</span>
                    <Toggle
                        checked={独立模型开启}
                        onChange={handleToggleIndependent}
                                           />
                </label>

                <div className="flex gap-3 items-end">
                    <div className="flex-1 space-y-1">
                        <label className="text-xs text-ui-text-secondary">变量生成使用模型</label>
                        <Select
                            value={variableModelDisplay}
                            options={selectOptions.map((model) => ({
                                value: model,
                                label: model
                            }))}
                            onChange={(model) => updatePlaceholder('变量计算使用模型', model)}
                            disabled={!独立模型开启 || selectOptions.length === 0}
                            placeholder={!独立模型开启
                                ? `跟随主剧情模型：${主剧情解析模型 || '未设置'}`
                                : (selectOptions.length ? '请选择模型' : '请先点击获取列表')}
                        />
                    </div>
                    <Button
                        onClick={handleFetchModels}
                        variant="secondary"
                        className="px-4 py-2 text-xs"
                        disabled={loadingModels}
                    >
                        {loadingModels ? '...' : '获取列表'}
                    </Button>
                </div>

                <div className="space-y-1">
                    <label className="text-xs text-ui-text-secondary">变量独立 API 地址（可选）</label>
                    <input
                        type="text"
                        value={form.功能模型占位.变量计算API地址 || ''}
                        onChange={(e) => updatePlaceholder('变量计算API地址', e.target.value)}
                        placeholder={activeConfig?.baseUrl || '留空则复用主剧情 Base URL'}
                        disabled={!独立模型开启}
                        className={`w-full border p-2 text-ui-text rounded-md outline-none ${
                            独立模型开启
                                ? 'bg-ui-base/50 border-ui-border focus:border-cyan-400'
                                : 'bg-ui-base/30 border-ui-border text-ui-text-muted'
                        }`}
                    />
                    <div className="text-[11px] text-ui-text-muted">
                        留空则复用主剧情 Base URL；填写后仅变量生成请求改用此地址。
                    </div>
                </div>

                <div className="space-y-1">
                    <label className="text-xs text-ui-text-secondary">变量独立 API 密钥（可选）</label>
                    <input
                        type="password"
                        value={form.功能模型占位.变量计算API密钥 || ''}
                        onChange={(e) => updatePlaceholder('变量计算API密钥', e.target.value)}
                        placeholder={activeConfig?.apiKey ? '留空则复用主剧情 API Key' : 'sk-...'}
                        disabled={!独立模型开启}
                        className={`w-full border p-2 text-ui-text rounded-md outline-none ${
                            独立模型开启
                                ? 'bg-ui-base/50 border-ui-border focus:border-cyan-400'
                                : 'bg-ui-base/30 border-ui-border text-ui-text-muted'
                        }`}
                    />
                    <div className="text-[11px] text-ui-text-muted">
                        留空则复用主剧情 API Key；填写后变量生成请求优先使用该密钥。
                    </div>
                </div>

                <div className="rounded-md border border-cyan-500/20 bg-ui-base/25 p-3 text-[11px] leading-5 text-ui-text-muted">
                    返回内容只用于变量更新，不参与正文生成。变量模型失败时，会自动回退为“主剧情命令 + 本地变量修正”。
                </div>
            </div>

            {message && <p className="text-xs text-ui-info animate-pulse">{message}</p>}

            <div className="pt-6 border-t border-cyan-500/20 mt-8">
                <Button onClick={handleSave} variant="primary" className="w-full">
                    {showSuccess ? '✔ 配置已保存' : '保存设置'}
                </Button>
            </div>
        </div>
    );
};

export default VariableModelSettings;
