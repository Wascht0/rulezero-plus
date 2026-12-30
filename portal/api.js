import { CONFIG } from './config.js';
import { sorted } from './names.js';
import { previewCall } from './preview.js';

export const PREVIEW = !CONFIG.api;
const KEY = 'portal.session';

export class ApiError extends Error {
  constructor(code, set = null) { super(code); this.code = code; this.set = set; }
}

// ── Sitzung: nur im Tab, dauerhaft nur mit „angemeldet bleiben“ ─────────
const stores = [() => sessionStorage, () => localStorage];
const guarded = f => { try { return f(); } catch { return null; } };   // Speicher kann gesperrt sein
let token = stores.map(store => guarded(() => store().getItem(KEY))).find(Boolean) ?? null;

export const hasSession = () => token !== null;
export function keepSession(value, stay) {
  dropSession();
  token = value;
  guarded(() => (stay ? localStorage : sessionStorage).setItem(KEY, value));
}
/** Bleibt dieser Browser nach dem Schließen des Tabs angemeldet? */
export const stays = () => guarded(() => localStorage.getItem(KEY)) === token && token !== null;
export const setStays = on => { if (token) keepSession(token, on); };
export function dropSession() {
  token = null;
  for (const store of stores) guarded(() => store().removeItem(KEY));
}

export async function call(action, data = {}) {
  if (PREVIEW) return sorted(await previewCall(action, data));
  const mine = token;
  let response, body = null;
  try {
    response = await fetch(CONFIG.api, {
      method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(15000),
      headers: { 'content-type': 'application/json', ...(mine ? { 'x-web-session': mine } : {}) },
      body: JSON.stringify({ action, ...data }),
    });
    body = await response.json().catch(e => { if (e instanceof SyntaxError) return null; throw e; });
  } catch {
    throw new ApiError('offline');
  }
  if (response.ok && body && !body.error) return sorted(body);
  throw new ApiError(typeof body?.error === 'string' ? body.error : 'server_error', body?.set ?? null);   // bei „conflict“ der Stand vom Server
}

// ── Kopplung ────────────────────────────────────────────────────────────
const base64url = bytes => btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');

/** Das Geheimnis bleibt in dieser Seite, zum Server geht nur seine Prüfsumme. */
export async function newSecret() {
  const secret = base64url(crypto.getRandomValues(new Uint8Array(32)));
  const sum = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret)));
  return { secret, secretHash: Array.from(sum, b => b.toString(16).padStart(2, '0')).join('') };
}

/** 'phone', 'pad', 'tablet' oder null = Computer. */
export function thisHandheld() {
  const { device } = thisBrowser();
  return device === 'iPhone' ? 'phone' : device === 'iPad' ? 'pad' : device === 'Android' ? (navigator.userAgent.includes('Mobile') ? 'phone' : 'tablet') : null;
}

export function thisBrowser() {
  const ua = navigator.userAgent, has = x => ua.includes(x);
  const device = has('iPhone') ? 'iPhone' : has('iPad') || (has('Macintosh') && navigator.maxTouchPoints > 1) ? 'iPad' : has('Android') ? 'Android'
    : has('Windows') ? 'Windows' : has('Macintosh') ? 'Mac' : has('CrOS') ? 'Chromebook' : has('Linux') ? 'Linux' : '';
  const browser = has('Edg') ? 'Edge' : has('OPR/') ? 'Opera' : has('Firefox/') || has('FxiOS') ? 'Firefox' : has('SamsungBrowser') ? 'Samsung Internet'
    : has('Chrome/') || has('CriOS') ? 'Chrome' : has('Safari/') ? 'Safari' : '';
  return { device: device || 'Computer', browser: browser || 'Browser' };
}
