import { langfuse } from "@/infrastructues/langfuse";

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

async function recordTrace(event: TraceEvent): Promise<void> {
  if (!process.env.LANGFUSE_SECRET_KEY || !process.env.LANGFUSE_PUBLIC_KEY) {
    return;
  }

  try {
    const client = langfuse as unknown as {
      span: (params: {
        name: string;
        input?: unknown;
        metadata?: TraceMetadata;
      }) => {
        end: (params: {
          output?: unknown;
          statusMessage?: string;
          level?: "ERROR";
        }) => void;
      };
      flushAsync?: () => Promise<void>;
    };

    const span = client.span({
      name: event.name,
      input: event.input,
      metadata: {
        ...event.metadata,
        error: event.error,
      },
    });
    span.end(
      event.error
        ? { statusMessage: String(event.error), level: "ERROR" }
        : { output: event.output },
    );
    await client.flushAsync?.();
  } catch {
    // Langfuse is best-effort; observability must not break shopper flows.
  }
}
