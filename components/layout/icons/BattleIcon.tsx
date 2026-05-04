import React from 'react';

export const BattleIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8"><path d="m7 5 4.5 4.5L8 13l-3.5-3.5L7 5Z" /><path d="m17 5-4.5 4.5L16 13l3.5-3.5L17 5Z" /><path d="M9 15h6M8 19h8" /></svg>
);
