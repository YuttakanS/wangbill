import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

const OTP_TYPES: EmailOtpType[] = ["email", "magiclink", "signup", "invite", "recovery", "email_change"];

/**
 * Magic-link landing route. Supports both:
 * - token_hash + type (works when the link is opened in a different browser,
 *   e.g. the mail app on a phone; needs the email template in the README), and
 * - code (PKCE default; only works in the browser that requested the link).
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const code = searchParams.get("code");

  const supabase = await createClient();
  let ok = false;
  if (tokenHash && type && OTP_TYPES.includes(type)) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    ok = !error;
  } else if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    ok = !error;
  }

  // Always redirect to a fixed same-origin path (no open redirect via a `next` param).
  const to = request.nextUrl.clone();
  to.search = "";
  to.pathname = ok ? "/" : "/login";
  if (!ok) to.searchParams.set("error", "link");
  return NextResponse.redirect(to);
}
