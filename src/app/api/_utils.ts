export function isSupabaseConfigurationError(error: unknown): boolean {
  return (
    error instanceof Error &&
    error.message === "Supabase environment is required"
  );
}

export function supabaseConfigurationResponse(): Response {
  return Response.json(
    {
      error: "supabase_not_configured",
      message:
        "Supabase is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local, then restart the dev server.",
    },
    { status: 503 },
  );
}
