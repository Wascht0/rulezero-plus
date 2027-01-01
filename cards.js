// Öffnet geteilte Karten in der App. Gezeigt und gespeichert werden sie erst dort; hier wird nur geprüft, ob der Link vollständig ist
// (Umschlag und Prüfsumme wie in RuleSetShare.Unpack). Alles kommt nur als Text auf die Seite, nie als HTML.
const STORE = "https://apps.apple.com/de/app/id6760972478", VERSION = 1, MAX_TEXT = 8000, MAX_BYTES = 16000;
const lang = (navigator.languages?.[0] ?? navigator.language ?? "de").toLowerCase().startsWith("de") ? "de" : "en";
const T = {
  de: {
    title: "Geteilte Karten – Voodra", badge: "Geteilte Karten", head: "Karten für Voodra",
    text: "Jemand teilt eigene Karten für die Schicksalsrunde oder den Geheimauftrag mit dir.",
    open: "In Voodra öffnen", openHint: "Die App zeigt dir die Karten. Erst wenn du dort auf „Hinzufügen“ tippst, werden sie gespeichert.",
    version: "Geht ab Version 1.2 auf iPhone und iPad.", nothing: "Es öffnet sich nichts?",
    nothingText: "Dann fehlt die App, oder sie ist älter als Version 1.2 und kennt geteilte Karten noch nicht. Lade die App oder das Update im App Store und tippe danach hier noch einmal auf den Knopf.",
    store: "Im App Store ansehen", safe: "Die Karten stehen im Link selbst. Dein Browser liest ihn hier auf dem Gerät, es wird nichts davon übertragen.",
    none: ["In diesem Link stecken keine Karten", "Vielleicht ging beim Kopieren etwas verloren. Bitte dir den Link noch einmal ganz schicken lassen."],
    damaged: ["Dieser Link ist unvollständig oder beschädigt", "Bitte dir die Karten noch einmal schicken lassen, am besten mit dem QR-Code aus der App."],
    newer: ["Diese Karten sind aus einer neueren App", "Mit der neuesten Version von Voodra lassen sie sich öffnen."],
    foot: [["impressum.html", "Impressum"], ["datenschutz.html", "Datenschutz"], ["support.html", "Support"]]
  },
  en: {
    title: "Shared cards – Voodra", badge: "Shared cards", head: "Cards for Voodra",
    text: "Someone is sharing cards for Fate Rounds or secret missions with you.",
    open: "Open in Voodra", openHint: "The app shows you the cards. They are only saved when you tap “Add” there.",
    version: "Works from version 1.2 on iPhone and iPad.", nothing: "Nothing opens?",
    nothingText: "Then the app is missing, or it is older than version 1.2 and does not know shared cards yet. Get the app or the update from the App Store, then tap the button here again.",
    store: "View in the App Store", safe: "The cards are in the link itself. Your browser reads it here on your device, none of it is transmitted.",
    none: ["There are no cards in this link", "Part of it may have been lost while copying. Please ask for the complete link again."],
    damaged: ["This link is incomplete or damaged", "Please ask for the cards again, ideally with the QR code from the app."],
    newer: ["These cards come from a newer app", "The latest version of Voodra can open them."],
    foot: [["impressum.html", "Legal notice (German)"], ["privacy.html", "Privacy"], ["support-en.html", "Support"]]
  }
}[lang];

function crc(bytes) {
  let sum = 0xffff;
  for (const b of bytes) {
    sum ^= b << 8;
    for (let i = 0; i < 8; i++) sum = (sum & 0x8000 ? sum << 1 ^ 0x1021 : sum << 1) & 0xffff;
  }
  return sum;
}

async function inflate(bytes) {
  const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader(), all = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return new Uint8Array(await new Blob(all).arrayBuffer());
    if ((size += value.length) > MAX_BYTES) { await reader.cancel(); throw new Error("zu groß"); }   // ein kleiner Code kann sich riesig entpacken
    all.push(value);
  }
}

/** "ok", "none", "damaged" oder "newer". */
async function check(payload) {
  if (payload === "") return "none";
  const match = /^([1-9][0-9]{0,2})\.([A-Za-z0-9_-]+)$/.exec(payload);
  if (!match || payload.length > MAX_TEXT) return "damaged";
  if (Number(match[1]) > VERSION) return "newer";
  try {
    const body = Uint8Array.from(atob(match[2].replaceAll("-", "+").replaceAll("_", "/")), c => c.charCodeAt(0));
    if (body.length < 4 || body[0] > 1) return "damaged";
    if (body[0] === 1 && typeof DecompressionStream === "undefined") return "ok";   // älterer Browser: Die App prüft selbst
    const plain = body[0] === 1 ? await inflate(body.slice(3)) : body.slice(3);
    return crc(plain) === (body[1] | body[2] << 8) && plain[0] > 0 ? "ok" : "damaged";
  } catch { return "damaged"; }
}

function el(tag, text, cls) {
  const e = document.createElement(tag);
  if (text !== undefined) e.textContent = text;
  if (cls) e.className = cls;
  return e;
}

function link(href, text, cls) {
  const a = el("a", text, cls);
  a.href = href;
  return a;
}

function openPart(payload) {
  // payload besteht nachweislich nur aus Ziffern, Buchstaben, Punkt, - und _
  const box = document.createDocumentFragment(), p = el("p"), store = el("p", T.version + " ", "muted"), help = el("details");
  p.append(link(`rulezeroplus://cards#${payload}`, T.open, "button"));
  store.append(link(STORE, T.store));
  help.append(el("summary", T.nothing), el("p", T.nothingText));
  box.append(p, store, el("p", T.openHint, "muted"), help);
  return box;
}

let turn = 0;

async function show() {
  const mine = ++turn, payload = location.hash.slice(1), result = await check(payload);
  if (mine !== turn) return;   // inzwischen steht ein anderer Link in der Adresse
  const page = document.createDocumentFragment();
  if (result === "ok") page.append(el("span", T.badge, "badge"), el("h1", T.head), el("p", T.text, "lead"), openPart(payload));
  else {
    page.append(el("h1", T[result][0]), el("p", T[result][1], "lead"));
    if (result === "newer") page.append(openPart(payload));
    else { const p = el("p"); p.append(link(STORE, T.store)); page.append(p); }
  }
  page.append(el("p", T.safe, "muted"));
  document.getElementById("cards").replaceChildren(page);
}

document.documentElement.lang = lang;
document.title = T.title;
document.getElementById("foot").replaceChildren(...T.foot.map(([href, text]) => link(href, text)));
addEventListener("hashchange", show);
show();
