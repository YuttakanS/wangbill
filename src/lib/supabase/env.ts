// Only the public URL and the publishable (anon) key are used by this app.
// The service role key must never be added here or to any NEXT_PUBLIC_ variable.

export function supabaseEnv(): { url: string; key: string } {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY. Copy .env.example to .env.local.",
    );
  }
  if (key.startsWith("sb_secret_") || legacyJwtRole(key) === "service_role") {
    throw new Error("A secret/service role key was configured as the public key. Use the publishable key.");
  }
  return { url, key };
}

/** Role claim of a legacy JWT-style key, or null if the key is not a JWT. */
function legacyJwtRole(key: string): string | null {
  const payload = key.split(".")[1];
  if (!payload) return null;
  try {
    const json = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { role?: unknown };
    return typeof json.role === "string" ? json.role : null;
  } catch {
    return null;
  }
}
