export class StorageError extends Error {
  readonly operation: string;
  readonly cause?: unknown;

  constructor(message: string, operation: string, cause?: unknown) {
    super(message);
    this.name = new.target.name;
    this.operation = operation;
    this.cause = cause;
  }
}

export class StorageUnavailableError extends StorageError {
  constructor(operation: string) {
    super("IndexedDB is not available in this environment.", operation);
  }
}

export class DatabaseOpenError extends StorageError {
  constructor(operation: string, cause?: unknown) {
    super("Could not open the local music database.", operation, cause);
  }
}

export class StorageOperationError extends StorageError {
  constructor(operation: string, cause?: unknown) {
    super(`Local storage operation failed: ${operation}.`, operation, cause);
  }
}

export class RecordNotFoundError extends StorageError {
  constructor(operation: string, message: string) {
    super(message, operation);
  }
}

export async function runStorageOperation<T>(
  operation: string,
  action: () => Promise<T>,
): Promise<T> {
  try {
    return await action();
  } catch (error) {
    if (error instanceof StorageError) {
      throw error;
    }
    throw new StorageOperationError(operation, error);
  }
}
