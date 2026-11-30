import { serveAdvent } from "../../../lib/advent-release.mjs";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  return serveAdvent(request) ?? new Response(null, { status: 404 });
}

export const HEAD = GET;
