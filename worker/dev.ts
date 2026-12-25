// Only the sudokui-dev Worker uses this entry point. Pass only this build's
// assets, even if someone later adds a production binding in the dashboard.
import app, { type Context, type Env } from './index';

export default {
  async fetch(request: Request, env: Pick<Env, 'ASSETS'>, ctx: Context) {
    const response = await app.fetch(request, { ASSETS: env.ASSETS }, ctx);
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
    response.headers.set('X-SudokUI-Environment', 'dev');
    return response;
  }
};
