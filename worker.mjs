import app from 'vinext/server/fetch-handler';
import {serveAdvent} from './lib/advent-release.mjs';

export default {
  fetch(request, env, ctx) {
    return serveAdvent(request, env.ASSETS) ?? app.fetch(request, env, ctx);
  },
};
