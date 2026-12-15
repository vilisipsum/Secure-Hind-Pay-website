import { submit } from "@/lib/leads/submit";

export const runtime = "nodejs";

export function POST(request: Request) {
  return submit(request, "callback_requests");
}
