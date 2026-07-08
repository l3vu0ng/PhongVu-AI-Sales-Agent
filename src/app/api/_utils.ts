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
        "Thiếu cấu hình Supabase. Hãy đặt SUPABASE_URL và SUPABASE_SERVICE_ROLE_KEY trong .env.local rồi khởi động lại dev server.",
    },
    { status: 503 },
  );
}

export function supabaseConfigurationResponseEnglish(): Response {
  return Response.json(
    {
      error: "supabase_not_configured",
      message:
        "Supabase is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY, then restart the server.",
    },
    { status: 503 },
  );
}
