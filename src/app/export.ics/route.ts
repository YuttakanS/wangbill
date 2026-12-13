import { listSubscriptions } from "@/lib/data/subscriptions";
import { buildCalendar } from "@/lib/ics";
import { requireUser } from "@/lib/supabase/server";

/** GET /export.ics — the signed-in user's billing dates as an iCalendar file. */
export async function GET() {
  const { supabase, userId } = await requireUser();
  const subs = await listSubscriptions(supabase, userId);
  return new Response(buildCalendar(subs), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="wangbill.ics"',
      "Cache-Control": "private, no-store",
    },
  });
}
