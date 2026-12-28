// Liest ein geteiltes Regelset aus dem Teil hinter dem #. Gleiche Regeln wie in der App (RuleSetShare.cs): im Zweifel ablehnen.
// Ergebnis: { result: "ok", set } oder { result: "none" | "damaged" | "newer" | "nopreview" }

const VERSION = 1, MAX_TEXT = 6000, MAX_BYTES = 16000, BY_ID = 255;
/** Hält in set-data.js nur ihre Nummer frei. Die App lehnt sie ebenso ab. */
const RETIRED = "fate_round";
export const PAYLOAD = /^[0-9]{1,3}\.[A-Za-z0-9_-]+$/;

class Newer extends Error {}
class Bad extends Error {}

export async function readSet(hash, data) {
  const payload = String(hash ?? "").replace(/^#/, "");
  if (payload === "") return { result: "none" };
  if (payload.length > MAX_TEXT || !PAYLOAD.test(payload)) return { result: "damaged" };
  const dot = payload.indexOf("."), version = Number(payload.slice(0, dot));
  if (version < 1) return { result: "damaged" };
  if (version > VERSION) return { result: "newer" };
  try {
    const plain = await unpack(payload.slice(dot + 1));
    return plain === null ? { result: "nopreview" } : { result: "ok", set: parse(plain, data) };
  } catch (e) {
    return { result: e instanceof Newer ? "newer" : "damaged" };
  }
}

function bytesOf(text) {
  if (text.length % 4 === 1) throw new Bad();
  const raw = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, c => c.charCodeAt(0));
}

async function unpack(text) {
  const body = bytesOf(text);
  if (body.length < 4 || body[0] > 1) throw new Bad();
  let plain = body.slice(3);
  if (body[0] === 1) {
    if (typeof DecompressionStream === "undefined") return null;   // älterer Browser: ohne Vorschau weiter
    let stream;
    try { stream = new DecompressionStream("deflate-raw"); } catch { return null; }
    const reader = new Blob([plain]).stream().pipeThrough(stream).getReader();
    const parts = [];
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > MAX_BYTES) { reader.cancel().catch(() => {}); throw new Bad(); }   // ein kleiner Link kann sich riesig entpacken
      parts.push(value);
    }
    plain = new Uint8Array(size);
    let at = 0;
    for (const p of parts) { plain.set(p, at); at += p.length; }
  }
  if ((body[1] | body[2] << 8) !== check(plain)) throw new Bad();
  return plain;
}

function check(data) {
  let crc = 0xffff;
  for (const b of data) {
    crc ^= b << 8;
    for (let i = 0; i < 8; i++) crc = (crc & 0x8000 ? crc << 1 ^ 0x1021 : crc << 1) & 0xffff;
  }
  return crc;
}

/** Eine Zeile sichtbarer Text: keine Steuerzeichen, nichts, was die Schreibrichtung umdreht. */
function tidy(text, max) {
  let out = "";
  for (const c of text) {
    if (/\s/u.test(c)) { if (out && !out.endsWith(" ")) out += " "; }
    else if (!/[\p{Cc}\p{Cf}\p{Co}\p{Cn}]/u.test(c) && out.length + c.length <= max) out += c;
  }
  return out.trim();
}

function parse(from, data) {
  let at = 0;
  const number = (min, max) => {
    let value = 0;
    for (let shift = 0; ; shift += 7) {
      if (at >= from.length || shift > 28) throw new Bad();
      const b = from[at++];
      value += (b & 127) * 2 ** shift;
      if (b < 128) break;
    }
    if (value < min || value > max) throw new Bad();
    return value;
  };
  const text = () => {
    const length = number(0, 400);
    if (length > from.length - at) throw new Bad();
    at += length;
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(from.subarray(at - length, at));
  };
  const id = list => {
    const i = number(0, BY_ID);
    if (i === BY_ID) return text();
    if (i >= list.length) throw new Newer();
    return list[i].id;
  };

  const name = tidy(text(), 40);
  text();   // Symbol
  const presetId = id(data.presets), preset = data.presets.find(p => p.id === presetId) ?? null;
  const rules = [], seen = new Set();
  for (let n = number(0, 500); n > 0; n--) {
    const ruleId = id(data.rules), rule = data.rules.find(r => r.id === ruleId);
    if (!rule || ruleId === RETIRED) throw new Newer();
    if (seen.has(ruleId)) throw new Bad();
    seen.add(ruleId);
    const points = number(1, 999);
    if (ruleId === "max_turn_duration") number(30, 3600);
    rules.push({ rule, points: rule.minus ? -points : points });
  }
  for (let n = number(0, 200); n > 0; n--) {
    const trigger = data.triggers[number(0, 0x7fffffff)];
    if (!trigger) throw new Newer();
    const minus = number(0, 1) === 1, points = number(1, 999) * (minus ? -1 : 1);
    let value = 0;
    if (trigger.threshold) value = number(1, 999);
    if (trigger.count) value = number(2, 10);
    const own = { trigger, value, name: tidy(text(), 60), points, when: {} };
    const kinds = new Set();
    for (let extras = number(0, 50); extras > 0; extras--) {
      const kind = number(0, 0x7fffffff);
      if (kinds.has(kind)) throw new Bad();
      kinds.add(kind);
      if (kind === 1) own.when.fromRound = number(2, 20);
      else if (kind === 2) own.when.perGame = number(1, 20);
      else if (kind === 3) own.when.perRound = number(1, 10);
      else if (kind === 4) { const who = number(1, 99); if (who > 2) throw new Newer(); own.when.only = who; }
      else throw new Newer();
    }
    rules.push(own);
  }
  if (at !== from.length || rules.length === 0) throw new Bad();
  return { name, preset, rules };
}
