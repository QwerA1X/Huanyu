export interface ModernCharacterExtension {
  occupation: string;
  socialRole: string;
  personalGoal: string;
}

export interface ModernWorldExtension {
  city: string;
  era: string;
  institutions: string[];
  socialNetwork: string[];
}

export interface ModernTemplateState {
  character: ModernCharacterExtension;
  world: ModernWorldExtension;
}
