import React from 'react';
import type { InteractionProfile, StateTree, FieldDefinition } from '../core/profile-schema';

interface ConfigPanelRendererProps {
  profile: InteractionProfile;
  state: StateTree;
}

function formatValue(value: unknown, _def: FieldDefinition): string {
  if (value === null || value === undefined) return '—';
  if (typeof value === 'boolean') return value ? '是' : '否';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

function FieldRow({ name, def, value }: { name: string; def: FieldDefinition; value: unknown }) {
  const displayValue = formatValue(value, def);

  return (
    <div className="flex items-center justify-between py-1.5 border-b border-gray-800 last:border-0">
      <span className="text-xs text-gray-400">{def.ui?.label ?? name}</span>
      <span className="text-sm text-gray-200 font-medium tabular-nums">{displayValue}</span>
    </div>
  );
}

function PanelCard({ label, panelKey, schema, stateObj }: {
  label: string;
  panelKey: string;
  schema: Record<string, FieldDefinition>;
  stateObj: Record<string, unknown>;
}) {
  const topDef = schema[panelKey];
  const panelState = stateObj[panelKey];

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden">
      <div className="px-3 py-2 bg-gray-800/50 border-b border-gray-800">
        <h3 className="text-sm font-semibold text-gray-200">{label}</h3>
      </div>
      <div className="px-3 py-2">
        {topDef?.type === 'object' && topDef.properties && panelState && typeof panelState === 'object' && !Array.isArray(panelState) ? (
          Object.entries(topDef.properties).map(([propName, propDef]) => (
            <FieldRow
              key={propName}
              name={propName}
              def={propDef}
              value={(panelState as Record<string, unknown>)[propName]}
            />
          ))
        ) : (
          <p className="text-xs text-gray-500">无数据</p>
        )}
      </div>
    </div>
  );
}

export function ConfigPanelRenderer({ profile, state }: ConfigPanelRendererProps) {
  const allPanels = [
    ...(profile.ui.panels.left ?? []),
    ...(profile.ui.panels.right ?? []),
  ];

  return (
    <div className="space-y-4">
      {allPanels.map((panelKey) => {
        const def = profile.schema[panelKey];
        if (!def) return null;
        return (
          <PanelCard
            key={panelKey}
            label={def.ui?.label ?? panelKey}
            panelKey={panelKey}
            schema={profile.schema}
            stateObj={state as Record<string, unknown>}
          />
        );
      })}
    </div>
  );
}
