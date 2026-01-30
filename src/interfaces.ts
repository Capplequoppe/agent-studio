export interface Skill extends Id {
  name: string;
  description: string;
  content: string;
  context?: string;
  disableModelInvocation?: boolean;
  allowedTools?: string[];
  model?: Model;
  agent?: SubAgent;
  hooks?: Hook[];
  userInvocable?: boolean;
}

export interface SubAgent extends Id {
  name: string;
  description: string;
  content: string;
  allowedTools?: string[];
  model?: Model;
  permissionMode?:
    | 'default'
    | 'acceptEdits'
    | 'dontAsk'
    | 'bypassPermissions'
    | 'plan';
  skills?: Skill[];
  hooks?: Hook[];
  disallowedTools?: string[];
}

export interface Identity extends Id {
  name: string;
  description: string;
  content: string;
  subagents?: SubAgent[];
  skills?: Skill[];
}

export interface Hook extends Id {
  location:
    | 'SessionStart'
    | 'UserPromptSubmit'
    | 'PreToolUse'
    | 'PermissionRequest'
    | 'PostToolUse'
    | 'PostToolUseFailure'
    | 'SubagentStart'
    | 'SubagentStop'
    | 'Stop'
    | 'PreCompact'
    | 'SessionEnd'
    | 'Notification';
  type: 'prompt' | 'command';
  command?: string;
  prompt?: string;
}

export interface Model extends Id {
  name: string;
  version?: string;
}

export interface Id {
  id: string;
}
