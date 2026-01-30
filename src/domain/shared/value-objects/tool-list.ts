import {
  DuplicateEntryError,
  InvalidFormatError,
} from '../errors/domain-errors.js';
import { err, ok, type Result } from '../result.js';
import { ValueObject } from '../value-object.base.js';

const TOOL_PATTERN_REGEX = /^[a-zA-Z*][a-zA-Z0-9_*-]*(?:\([^)]*\))?$/;

interface ToolListProps {
  tools: readonly string[];
}

export class ToolList extends ValueObject<ToolListProps> {
  private constructor(props: ToolListProps) {
    super(props);
  }

  get tools(): readonly string[] {
    return this.props.tools;
  }

  get isEmpty(): boolean {
    return this.props.tools.length === 0;
  }

  get count(): number {
    return this.props.tools.length;
  }

  static create(
    tools: string[],
    fieldName = 'tools',
  ): Result<ToolList, InvalidFormatError | DuplicateEntryError> {
    const seen = new Set<string>();

    for (const tool of tools) {
      const trimmed = tool.trim();

      if (!TOOL_PATTERN_REGEX.test(trimmed)) {
        return err(
          new InvalidFormatError(
            fieldName,
            'valid tool pattern (e.g., "Bash", "Read", "Bash(git*)", "*")',
            trimmed,
          ),
        );
      }

      if (seen.has(trimmed)) {
        return err(new DuplicateEntryError(fieldName, trimmed));
      }

      seen.add(trimmed);
    }

    return ok(new ToolList({ tools: Object.freeze([...seen]) }));
  }

  static empty(): ToolList {
    return new ToolList({ tools: Object.freeze([]) });
  }

  static wildcard(): ToolList {
    return new ToolList({ tools: Object.freeze(['*']) });
  }

  contains(tool: string): boolean {
    if (this.props.tools.includes('*')) {
      return true;
    }
    return this.props.tools.includes(tool);
  }

  matches(toolName: string): boolean {
    for (const pattern of this.props.tools) {
      if (pattern === '*') {
        return true;
      }
      if (pattern === toolName) {
        return true;
      }
      if (pattern.includes('*')) {
        const regexPattern = pattern
          .replace(/[.+^${}()|[\]\\]/g, '\\$&')
          .replace(/\*/g, '.*');
        const regex = new RegExp(`^${regexPattern}$`);
        if (regex.test(toolName)) {
          return true;
        }
      }
    }
    return false;
  }

  override toString(): string {
    return this.props.tools.join(', ');
  }
}
