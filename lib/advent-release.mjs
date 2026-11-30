import packs from './advent-packs.json' with {type: 'json'};

// Berlin observes CET throughout December 2026.
const firstMidnight = Date.UTC(2026, 10, 30, 23);
const dayLength = 24 * 60 * 60 * 1000;
const prefix = '/weihnachten26/';
const headers = {
  'Cache-Control': 'private, no-store',
  'X-Robots-Tag': 'noindex, nofollow, noarchive, noimageindex, unavailable_after: 25 Dec 2026 23:00:00 GMT',
  'Referrer-Policy': 'no-referrer',
};

export function releaseState(now) {
  const availableThrough = Math.max(0, Math.min(24, Math.floor((now - firstMidnight) / dayLength) + 1));
  return {
    availableThrough,
    serverNow: now,
    nextReleaseAt: availableThrough < 24 ? firstMidnight + availableThrough * dayLength : null,
  };
}

export function serveAdvent(request, now = Date.now()) {
  const path = new URL(request.url).pathname;
  const isState = path === prefix + 'freigaben' || path === prefix + 'freigaben/';
  if (!isState && !path.startsWith(prefix + 'tage/')) return null;
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response(null, {status: 405, headers: {...headers, Allow: 'GET, HEAD'}});
  }
  const state = releaseState(now);
  if (isState) {
    return new Response(request.method === 'HEAD' ? null : JSON.stringify(state), {
      headers: {...headers, 'Content-Type': 'application/json; charset=utf-8'},
    });
  }
  const match = /^\/weihnachten26\/tage\/(0[1-9]|1\d|2[0-4])\/([a-z0-9][a-z0-9.-]*)$/.exec(path);
  if (!match || Number(match[1]) > state.availableThrough) {
    return new Response(null, {status: 404, headers});
  }
  const location = prefix + 'archiv/' + packs[Number(match[1]) - 1] + '/' + match[2];
  return new Response(null, {status: 307, headers: {...headers, Location: location}});
}
