import {
  InvalidEnumValueError,
  InvalidFormatError,
} from '../errors/domain-errors.js';
import { err, ok, type Result } from '../result.js';
import { ValueObject } from '../value-object.base.js';

export const MODEL_NAMES = ['sonnet', 'opus', 'haiku', 'inherit'] as const;
export type ModelName = (typeof MODEL_NAMES)[number];

const SEMVER_REGEX = /^\d+\.\d+\.\d+(?:-[\w.]+)?(?:\+[\w.]+)?$/;

interface ModelProps {
  name: ModelName;
  version: string | undefined;
}

export class Model extends ValueObject<ModelProps> {
  private constructor(props: ModelProps) {
    super(props);
  }

  get name(): ModelName {
    return this.props.name;
  }

  get version(): string | undefined {
    return this.props.version;
  }

  static create(
    name: string,
    version?: string,
  ): Result<Model, InvalidEnumValueError | InvalidFormatError> {
    if (!MODEL_NAMES.includes(name as ModelName)) {
      return err(new InvalidEnumValueError('model.name', name, MODEL_NAMES));
    }

    if (version !== undefined && !SEMVER_REGEX.test(version)) {
      return err(
        new InvalidFormatError(
          'model.version',
          'semver (e.g., 1.0.0)',
          version,
        ),
      );
    }

    return ok(new Model({ name: name as ModelName, version }));
  }

  static inherit(): Model {
    return new Model({ name: 'inherit', version: undefined });
  }

  static sonnet(version?: string): Result<Model, InvalidFormatError> {
    if (version !== undefined && !SEMVER_REGEX.test(version)) {
      return err(
        new InvalidFormatError(
          'model.version',
          'semver (e.g., 1.0.0)',
          version,
        ),
      );
    }
    return ok(new Model({ name: 'sonnet', version }));
  }

  static opus(version?: string): Result<Model, InvalidFormatError> {
    if (version !== undefined && !SEMVER_REGEX.test(version)) {
      return err(
        new InvalidFormatError(
          'model.version',
          'semver (e.g., 1.0.0)',
          version,
        ),
      );
    }
    return ok(new Model({ name: 'opus', version }));
  }

  static haiku(version?: string): Result<Model, InvalidFormatError> {
    if (version !== undefined && !SEMVER_REGEX.test(version)) {
      return err(
        new InvalidFormatError(
          'model.version',
          'semver (e.g., 1.0.0)',
          version,
        ),
      );
    }
    return ok(new Model({ name: 'haiku', version }));
  }

  override toString(): string {
    return this.props.version
      ? `${this.props.name}@${this.props.version}`
      : this.props.name;
  }
}
