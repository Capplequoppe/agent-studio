import { ok, type Result } from '../../shared/result.js';
import { ValueObject } from '../../shared/value-object.base.js';

export interface WorkItemBodyProps {
  readonly content: string;
}

export class WorkItemBody extends ValueObject<WorkItemBodyProps> {
  private constructor(props: WorkItemBodyProps) {
    super(props);
  }

  get content(): string {
    return this.props.content;
  }

  static create(content: string): Result<WorkItemBody, never> {
    return ok(new WorkItemBody({ content }));
  }

  static empty(): WorkItemBody {
    return new WorkItemBody({ content: '' });
  }
}
