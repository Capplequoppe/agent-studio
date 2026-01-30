export class PersistenceError extends Error {
  constructor(message: string, cause?: unknown) {
    super(message, { cause });
    this.name = 'PersistenceError';
  }
}

export class EntityNotFoundError extends PersistenceError {
  constructor(
    public readonly entityType: string,
    public readonly entityId: string,
  ) {
    super(`${entityType} with id "${entityId}" not found`);
    this.name = 'EntityNotFoundError';
  }
}

export class MappingError extends PersistenceError {
  constructor(
    public readonly entityType: string,
    message: string,
    cause?: unknown,
  ) {
    super(`Failed to map ${entityType}: ${message}`, cause);
    this.name = 'MappingError';
  }
}
