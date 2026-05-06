import React, { useState, useCallback, useRef, useEffect } from 'react';
import type { InteractionProfile, Session, TurnResult, TurnDiagnostics, OrchestratorDeps } from '../core/profile-schema';
import { createSession, loadSession } from '../engine/session-lifecycle';
import { listSessions } from '../engine/session-lifecycle';
import { processTurn } from '../engine/message-orchestrator';
import { createFrameworkDB } from '../transport/framework-db';
import { createAIClient } from '../transport/ai-client';
import { loadSettings, saveSettings } from '../transport/runtime-settings';
import type { RuntimeSettings } from '../transport/runtime-settings';
import { createDefaultSettings } from '../transport/runtime-settings';
import { LayoutShell } from './layout-shell';
import profileData from '../__tests__/fixtures/minimal-demo.json';

interface SessionListItem {
  key: string;
  updatedAt: number;
}

export function FrameworkApp() {
  const profile = profileData as InteractionProfile;
  const [session, setSession] = useState<Session>(() => createSession(profile));
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const [bodyText, setBodyText] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [diagnostics, setDiagnostics] = useState<TurnDiagnostics | null>(null);
  const [sessionSaved, setSessionSaved] = useState<boolean | null>(null);
  const [sessions, setSessions] = useState<SessionListItem[]>([]);
  const [settings, setSettings] = useState<RuntimeSettings>(createDefaultSettings);

  const dbRef = useRef(createFrameworkDB());
  const aiClientRef = useRef(createAIClient(settings));
  aiClientRef.current = createAIClient(settings);

  // Load settings and session list on mount
  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        const stored = await loadSettings(dbRef.current);
        if (!cancelled) setSettings(stored);
      } catch {
        // settings remain at defaults
      }
      try {
        const list = await listSessions(dbRef.current);
        if (!cancelled) setSessions(list);
      } catch {
        // sessions remain empty
      }
    }
    init();
    return () => { cancelled = true; };
  }, []);

  const refreshSessionList = useCallback(async () => {
    try {
      const list = await listSessions(dbRef.current);
      setSessions(list);
    } catch {
      // ignore
    }
  }, []);

  const handleSend = useCallback(async (userInput: string) => {
    setLoading(true);
    setError(null);
    setSessionSaved(null);

    const deps: OrchestratorDeps = {
      aiClient: aiClientRef.current,
      db: dbRef.current,
    };

    try {
      const result: TurnResult = await processTurn(
        userInput,
        sessionRef.current,
        profile,
        deps,
      );
      setBodyText(result.bodyText);
      setDiagnostics(result.diagnostics);
      setSessionSaved(result.sessionSaved);
      setSession((prev) => ({ ...prev, state: result.state }));
      refreshSessionList();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, [profile, refreshSessionList]);

  const handleNewSession = useCallback(() => {
    const newSession = createSession(profile);
    setSession(newSession);
    sessionRef.current = newSession;
    setBodyText('');
    setDiagnostics(null);
    setSessionSaved(null);
    refreshSessionList();
  }, [profile, refreshSessionList]);

  const handleLoadSession = useCallback(async (key: string) => {
    try {
      const loaded = await loadSession(key.replace('session:', ''), dbRef.current);
      if (loaded) {
        setSession(loaded);
        sessionRef.current = loaded;
        setBodyText('');
        setDiagnostics(null);
        setSessionSaved(null);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, []);

  const handleSaveSettings = useCallback(async (newSettings: RuntimeSettings) => {
    setSettings(newSettings);
    try {
      await saveSettings(dbRef.current, newSettings);
    } catch {
      // settings applied in memory even if persist fails
    }
  }, []);

  return (
    <LayoutShell
      bodyText={bodyText}
      state={session.state}
      loading={loading}
      error={error}
      diagnostics={diagnostics}
      profile={profile}
      sessionSaved={sessionSaved}
      settings={settings}
      sessions={sessions}
      onSend={handleSend}
      onNewSession={handleNewSession}
      onLoadSession={handleLoadSession}
      onSaveSettings={handleSaveSettings}
    />
  );
}
