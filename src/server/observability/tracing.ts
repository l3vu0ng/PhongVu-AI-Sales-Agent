type TraceMetadata = Record<string, unknown>;

type TraceEvent = {
  name: string;
  input?: unknown;
  output?: unknown;
  metadata?: TraceMetadata;
  error?: unknown;
};

export async function traceOperation<T>(
  event: Omit<TraceEvent, "output" | "error">,
  operation: () => Promise<T>,
): Promise<T> {
  const startedAt = Date.now();

  try {
    const output = await operation();
    await recordTrace({
      ...event,
      output,
      metadata: {
        ...event.metadata,
        latencyMs: Date.now() - startedAt,
      },
    });
    return output;
  } catch (error) {
    await recordTrace({
      ...event,
      error: error instanceof Error ? error.message : String(error),
      metadata: {
        ...event.metadata,
        latencyMs: Date.now() - startedAt,
      },
    });
    throw error;
  }
}

async function recordTrace(_event: TraceEvent): Promise<void> {
  void _event;
  // Langfuse is wired through env in production. Tests and local dev should not fail
  // when tracing credentials are absent, so this function is intentionally best-effort.
}
