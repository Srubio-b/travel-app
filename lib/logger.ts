type QueryErrorContext = {
  query: string;
  error: {
    name: string;
    message: string;
    code?: string;
    cause?: unknown;
  };
};

function redactSecrets(text: string): string {
  return text
    .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, "Bearer [REDACTED]")
    .replace(/eyJ[A-Za-z0-9_-]+\.eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g, "[REDACTED_JWT]")
    .replace(/\b(sbp_|sb_secret_|re_|prv_|pub_)[A-Za-z0-9_-]+/g, "$1[REDACTED]")
    .replace(/(password\s*[=:]\s*)[^\s&,;]+/gi, "$1[REDACTED]");
}

function serializeCause(cause: unknown): string {
  const raw =
    cause instanceof Error
      ? cause.message
      : typeof cause === "string"
        ? cause
        : (() => {
            try {
              return JSON.stringify(cause);
            } catch {
              return String(cause);
            }
          })();
  return redactSecrets(raw).slice(0, 500);
}

/**
 * Structured logger for query failures.
 *
 * Redacts common token/secret patterns before writing so credentials do not
 * leak into application logs.
 */
export function logQueryError(name: string, error: unknown): void {
  const rawMessage = error instanceof Error ? error.message : String(error);
  const context: QueryErrorContext = {
    query: name,
    error: {
      name: error instanceof Error ? error.name : "UnknownError",
      message: redactSecrets(rawMessage),
    },
  };

  if (error instanceof Error && "code" in error) {
    context.error.code = String((error as Error & { code: unknown }).code);
  }

  if (error instanceof Error && error.cause !== undefined) {
    context.error.cause = serializeCause(error.cause);
  }

  console.error("[query-error]", JSON.stringify(context));
}
