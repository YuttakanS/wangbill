"use server";

import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";

export interface LoginState {
  status?: "sent" | "error";
  message?: string;
  email?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function siteOrigin(h: Headers): string {
  // Prefer a configured site URL so magic links never point at a spoofed Host header.
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (configured) return configured.replace(/\/+$/, "");
  if (process.env.NODE_ENV === "production") {
    throw new Error("NEXT_PUBLIC_SITE_URL must be set in production.");
  }
  const origin = h.get("origin");
  if (origin) return origin;
  return `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
}

export async function sendMagicLinkAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const raw = formData.get("email");
  const email = typeof raw === "string" ? raw.trim().toLowerCase() : "";
  if (!EMAIL_RE.test(email) || email.length > 254) {
    return { status: "error", message: "กรุณากรอกอีเมลให้ถูกต้อง", email };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${siteOrigin(await headers())}/auth/confirm` },
  });
  if (error) {
    const tooMany = error.status === 429;
    return {
      status: "error",
      message: tooMany ? "ขอลิงก์บ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่" : "ส่งลิงก์ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง",
      email,
    };
  }
  return { status: "sent", email };
}
