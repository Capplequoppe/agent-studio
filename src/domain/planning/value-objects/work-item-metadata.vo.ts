import { ok, type Result } from '../../shared/result.js';
import { ValueObject } from '../../shared/value-object.base.js';

export interface WorkItemMetadataProps {
  readonly templateType: string;
  readonly data: Record<string, unknown>;
}

export class WorkItemMetadata extends ValueObject<WorkItemMetadataProps> {
  private constructor(props: WorkItemMetadataProps) {
    super(props);
  }

  get templateType(): string {
    return this.props.templateType;
  }

  get data(): Readonly<Record<string, unknown>> {
    return this.props.data;
  }

  static create(
    templateType: string,
    data: Record<string, unknown>,
  ): Result<WorkItemMetadata, never> {
    // Defensively copy the data object and any nested arrays
    const defensiveCopy: Record<string, unknown> = {};
    for (const key in data) {
      const value = data[key];
      // Deep copy arrays to prevent external mutation
      defensiveCopy[key] = Array.isArray(value) ? [...value] : value;
    }
    return ok(new WorkItemMetadata({ templateType, data: defensiveCopy }));
  }

  // Type-safe accessor for execution-plan metadata
  getExecutionPlanData():
    | {
        files?: string[];
        testCases?: string;
        additionalNotes?: string;
        architectureNotes?: string;
      }
    | undefined {
    if (this.templateType !== 'execution-plan') return undefined;
    return this.data as {
      files?: string[];
      testCases?: string;
      additionalNotes?: string;
      architectureNotes?: string;
    };
  }
}
