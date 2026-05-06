import React, { useState, useEffect } from 'react';
import type { InteractionProfile, StateTree, TurnDiagnostics } from '../core/profile-schema';
import type { RuntimeSettings, AIProvider } from '../transport/runtime-settings';
import { ConfigPanelRenderer } from './config-panel-renderer';

interface SessionListItem {
  key: string;
  updatedAt: number;
}

interface LayoutShellProps {
  bodyText: string;
  state: StateTree;
  loading: boolean;
  error: string | null;
  diagnostics: TurnDiagnostics | null;
  profile: InteractionProfile;
  sessionSaved: boolean | null;
  settings: RuntimeSettings;
  sessions: SessionListItem[];
  onSend: (input: string) => void;
  onNewSession: () => void;
  onLoadSession: (key: string) => void;
  onSaveSettings: (settings: RuntimeSettings) => void;
}

export function LayoutShell({
  bodyText, state, loading, error, diagnostics, profile,
  sessionSaved, settings, sessions,
  onSend, onNewSession, onLoadSession, onSaveSettings,
}: LayoutShellProps) {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'assistant'; content: string }>>([]);
  const [showSettings, setShowSettings] = useState(false);
  const [draftSettings, setDraftSettings] = useState<RuntimeSettings>(settings);

  useEffect(() => {
    setDraftSettings(settings);
  }, [settings]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || loading) return;
    setMessages((prev) => [...prev, { role: 'user', content: trimmed }]);
    setInput('');
    onSend(trimmed);
  };

  useEffect(() => {
    if (bodyText) {
      setMessages((prev) => {
        const last = prev[prev.length - 1];
        if (last?.role === 'assistant' && last.content === bodyText) return prev;
        return [...prev, { role: 'assistant', content: bodyText }];
      });
    }
  }, [bodyText]);

  const handleSaveSettings = () => {
    onSaveSettings(draftSettings);
    setShowSettings(false);
  };

  const handleProviderChange = (provider: AIProvider) => {
    const next = { ...draftSettings, provider };
    setDraftSettings(next);
    onSaveSettings(next);
  };

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="flex items-center gap-2 px-4 py-2 border-b border-gray-800 bg-gray-950 flex-shrink-0 flex-wrap">
        {/* Provider toggle */}
        <select
          value={settings.provider}
          onChange={(e) => handleProviderChange(e.target.value as AIProvider)}
          className="bg-gray-800 border border-gray-700 rounded px-2 py-1 text-xs text-gray-200 focus:outline-none focus:border-gray-600"
        >
          <option value="mock">Mock</option>
          <option value="openai-compatible">Real AI</option>
        </select>

        {/* Settings button */}
        <button
          type="button"
          onClick={() => setShowSettings((v) => !v)}
          className={`px-2 py-1 rounded text-xs transition-colors ${
            showSettings ? 'bg-gray-700 text-gray-200' : 'bg-gray-800 text-gray-400 hover:text-gray-200'
          }`}
        >
          Config
        </button>

        {/* Spacer */}
        <div className="flex-1" />

        {/* Save indicator */}
        {sessionSaved !== null && (
          <span className={`text-xs ${sessionSaved ? 'text-green-400' : 'text-red-400'}`}>
            {sessionSaved ? 'Saved' : 'Not saved'}
          </span>
        )}

        {/* New session */}
        <button
          type="button"
          onClick={() => { setMessages([]); onNewSession(); }}
          className="bg-gray-800 hover:bg-gray-700 text-gray-300 px-2 py-1 rounded text-xs transition-colors"
        >
          + New
        </button>

        {/* Load session */}
        {sessions.length > 0 && (
          <select
            value=""
            onChange={(e) => {
              const key = e.target.value;
              if (key) {
                setMessages([]);
                onLoadSession(key);
              }
            }}
            className="bg-gray-800 border border-gray-700 rounded px-2 py-1 text-xs text-gray-200 focus:outline-none focus:border-gray-600 max-w-[140px]"
          >
            <option value="" disabled>Load...</option>
            {sessions.map((s) => (
              <option key={s.key} value={s.key}>
                {s.key.replace('session:', '').slice(0, 8)} — {new Date(s.updatedAt).toLocaleTimeString()}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Settings panel (collapsible) */}
      {showSettings && (
        <div className="border-b border-gray-800 bg-gray-950 px-4 py-3 space-y-2 flex-shrink-0">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] text-gray-500 block">Base URL</label>
              <input
                type="text"
                value={draftSettings.baseUrl}
                onChange={(e) => setDraftSettings((s) => ({ ...s, baseUrl: e.target.value }))}
                className="w-full bg-gray-800 border border-gray-700 rounded px-2 py-1 text-xs text-gray-200 focus:outline-none focus:border-gray-600"
              />
            </div>
            <div>
              <label className="text-[10px] text-gray-500 block">Model</label>
              <input
                type="text"
                value={draftSettings.model}
                onChange={(e) => setDraftSettings((s) => ({ ...s, model: e.target.value }))}
                className="w-full bg-gray-800 border border-gray-700 rounded px-2 py-1 text-xs text-gray-200 focus:outline-none focus:border-gray-600"
              />
            </div>
            <div className="col-span-2">
              <label className="text-[10px] text-gray-500 block">API Key</label>
              <input
                type="password"
                value={draftSettings.apiKey}
                onChange={(e) => setDraftSettings((s) => ({ ...s, apiKey: e.target.value }))}
                placeholder="sk-..."
                className="w-full bg-gray-800 border border-gray-700 rounded px-2 py-1 text-xs text-gray-200 focus:outline-none focus:border-gray-600"
              />
            </div>
            <div>
              <label className="text-[10px] text-gray-500 block">Temperature</label>
              <input
                type="number"
                min={0}
                max={2}
                step={0.1}
                value={draftSettings.temperature}
                onChange={(e) => setDraftSettings((s) => ({ ...s, temperature: parseFloat(e.target.value) || 0 }))}
                className="w-full bg-gray-800 border border-gray-700 rounded px-2 py-1 text-xs text-gray-200 focus:outline-none focus:border-gray-600"
              />
            </div>
            <div>
              <label className="text-[10px] text-gray-500 block">Max Tokens</label>
              <input
                type="number"
                min={1}
                max={128000}
                step={1}
                value={draftSettings.maxTokens}
                onChange={(e) => setDraftSettings((s) => ({ ...s, maxTokens: parseInt(e.target.value, 10) || 0 }))}
                className="w-full bg-gray-800 border border-gray-700 rounded px-2 py-1 text-xs text-gray-200 focus:outline-none focus:border-gray-600"
              />
            </div>
          </div>
          <button
            type="button"
            onClick={handleSaveSettings}
            className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded text-xs font-medium transition-colors"
          >
            Save Settings
          </button>
        </div>
      )}

      {/* Main content */}
      <div className="flex flex-1 min-h-0">
        {/* Left: Chat */}
        <div className="flex-1 flex flex-col min-w-0 border-r border-gray-800">
          {/* Message list */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.length === 0 && (
              <p className="text-gray-500 text-center mt-8">输入消息开始交互...</p>
            )}
            {messages.map((msg, i) => (
              <div
                key={i}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] rounded-lg px-4 py-2 ${
                    msg.role === 'user'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-800 text-gray-100'
                  }`}
                >
                  <p className="whitespace-pre-wrap text-sm">{msg.content}</p>
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-gray-800 rounded-lg px-4 py-2 text-gray-400 text-sm">
                  思考中...
                </div>
              </div>
            )}
            {error && (
              <div className="flex justify-center">
                <div className="bg-red-900/50 text-red-300 rounded-lg px-4 py-2 text-sm">
                  {error}
                </div>
              </div>
            )}
            {diagnostics && (diagnostics.warnings.length > 0 || diagnostics.skippedCommands.length > 0 || diagnostics.parserFallbackUsed) && (
              <DiagnosticsPanel diagnostics={diagnostics} />
            )}
          </div>

          {/* Input area */}
          <form onSubmit={handleSubmit} className="border-t border-gray-800 p-4">
            <div className="flex gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="输入你的行动..."
                disabled={loading}
                className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-sm text-gray-100 placeholder-gray-500 focus:outline-none focus:border-gray-600 disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-6 py-2 rounded-lg text-sm font-medium transition-colors"
              >
                发送
              </button>
            </div>
          </form>
        </div>

        {/* Right: Config Panels */}
        <div className="w-80 flex-shrink-0 overflow-y-auto p-4 space-y-4 hidden md:block">
          <ConfigPanelRenderer profile={profile} state={state} />
        </div>
      </div>
    </div>
  );
}

function DiagnosticsPanel({ diagnostics }: { diagnostics: TurnDiagnostics }) {
  const [expanded, setExpanded] = useState(false);
  const warningCount = diagnostics.warnings.length;
  const skippedCount = diagnostics.skippedCommands.length;

  return (
    <div className="mx-4 mb-2">
      <button
        onClick={() => setExpanded((v) => !v)}
        className="flex items-center gap-2 text-xs text-gray-500 hover:text-gray-300 transition-colors w-full text-left"
      >
        <span className={`transform transition-transform ${expanded ? 'rotate-90' : ''}`}>▸</span>
        <span>
          Diagnostics
          {warningCount > 0 && (
            <span className="ml-1 px-1.5 py-0.5 rounded bg-yellow-900/50 text-yellow-400 text-[10px]">
              {warningCount} warning{warningCount > 1 ? 's' : ''}
            </span>
          )}
          {skippedCount > 0 && (
            <span className="ml-1 px-1.5 py-0.5 rounded bg-orange-900/50 text-orange-400 text-[10px]">
              {skippedCount} skipped
            </span>
          )}
          {diagnostics.parserFallbackUsed && (
            <span className="ml-1 px-1.5 py-0.5 rounded bg-blue-900/50 text-blue-400 text-[10px]">
              fallback
            </span>
          )}
        </span>
      </button>
      {expanded && (
        <div className="mt-2 space-y-1 text-[11px] font-mono">
          {diagnostics.warnings.map((w, i) => (
            <div key={i} className="text-yellow-400 bg-yellow-950/30 rounded px-2 py-1">
              [{w.code}] {w.message}
            </div>
          ))}
          {diagnostics.skippedCommands.map((s, i) => (
            <div key={i} className="text-orange-400 bg-orange-950/30 rounded px-2 py-1">
              <span className="text-gray-500">skipped:</span> {s.reason}
              <span className="text-gray-600 ml-2 truncate block">{s.raw}</span>
            </div>
          ))}
          {diagnostics.parserFallbackUsed && (
            <div className="text-blue-400 bg-blue-950/30 rounded px-2 py-1">
              Parser fallback was used this turn
            </div>
          )}
          {diagnostics.repairApplied && (
            <div className="text-blue-400 bg-blue-950/30 rounded px-2 py-1">
              JSON repair was applied this turn
            </div>
          )}
        </div>
      )}
    </div>
  );
}
