/** Error whose message is safe to show to the user. */
export class UserError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'UserError';
  }
}

export function describeError(error: unknown, fallback: string): string {
  if (error instanceof UserError) {
    return error.message;
  }
  return fallback;
}
