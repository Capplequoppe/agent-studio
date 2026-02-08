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

export class ConcurrentModificationError extends PersistenceError {
  constructor(
    public readonly entityType: string,
    public readonly entityId: string,
    public readonly expectedVersion: number,
    public readonly actualVersion: number,
  ) {
    super(
      `${entityType} with id "${entityId}" was modified concurrently (expected version ${expectedVersion}, found ${actualVersion})`,
    );
    this.name = 'ConcurrentModificationError';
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
