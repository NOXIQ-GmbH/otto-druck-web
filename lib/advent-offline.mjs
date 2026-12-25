const live = "/weihnachten26";
const headers = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow, noarchive, noimageindex",
  "Referrer-Policy": "no-referrer",
};

/** Reversible retirement of the Live edition; no asset or archive is deleted. */
export function retiredAdventResponse(request) {
  const raw = new URL(request.url).pathname;
  let pathname = raw;
  try {
    pathname = decodeURIComponent(raw);
  } catch {
    // Keep an invalidly encoded suffix within the retired prefix blocked.
  }
  if (pathname !== live && !pathname.startsWith(live + "/")) return null;
  return new Response(null, { status: 410, headers });
}
