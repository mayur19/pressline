// Every unfinished piece of Pressline throws NotImplementedError with the
// task that will build it, so a failing run points straight at
// docs/TASKS.md instead of at a stack trace.

export class NotImplementedError extends Error {
  readonly task: string;

  constructor(task: string, what: string) {
    super(`not implemented: ${what} (${task}, see docs/TASKS.md)`);
    this.name = "NotImplementedError";
    this.task = task;
  }
}

export function notImplemented(task: string, what: string): never {
  throw new NotImplementedError(task, what);
}

export function isNotImplemented(err: unknown): err is NotImplementedError {
  return err instanceof NotImplementedError;
}
