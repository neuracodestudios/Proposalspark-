/**
 * errors.ts
 *
 * Distinct error types so the UI can show the right state (retry banner vs.
 * "rephrase your brief" vs. generic failure) instead of one catch-all toast.
 */

export class AIServiceError extends Error {
  constructor(message: string, public readonly cause?: unknown) {
    super(message);
    this.name = "AIServiceError";
  }
}

/** The provider never returned a usable response after all retries. */
export class ModelUnavailableError extends AIServiceError {
  constructor(message = "The AI provider did not respond. Try again in a moment.", cause?: unknown) {
    super(message, cause);
    this.name = "ModelUnavailableError";
  }
}

/** The provider responded, but the payload could not be parsed as JSON even after repair. */
export class UnparsableResponseError extends AIServiceError {
  constructor(public readonly raw: string, cause?: unknown) {
    super("The AI response could not be parsed.", cause);
    this.name = "UnparsableResponseError";
  }
}

/** The payload parsed as JSON but failed schema validation (missing/wrong-typed fields). */
export class SchemaValidationError extends AIServiceError {
  constructor(public readonly issues: string[], public readonly raw: unknown) {
    super(`The AI response did not match the expected shape: ${issues.join("; ")}`);
    this.name = "SchemaValidationError";
  }
}

/** The brief itself is too short/empty to analyze — not a provider failure. */
export class InsufficientInputError extends AIServiceError {
  constructor(message = "Add a bit more detail to the brief before analyzing it.") {
    super(message);
    this.name = "InsufficientInputError";
  }
}

/** Caller hit the request cap for a given operation (see client.ts MAX_ATTEMPTS). */
export class RetryBudgetExceededError extends AIServiceError {
  constructor(public readonly attempts: number, cause?: unknown) {
    super(`Gave up after ${attempts} attempts.`, cause);
    this.name = "RetryBudgetExceededError";
  }
}
