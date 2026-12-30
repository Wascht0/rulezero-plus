// Vorschau eines geteilten Regelsets. Alles Fremde kommt nur als Text auf die Seite (textContent), nie als HTML.
import { readSet, PAYLOAD } from "./set-read.js";
import data from "./set-data.js";

const STORE = "https://apps.apple.com/de/app/id6760972478";
const de = (navigator.languages?.[0] ?? navigator.language ?? "de").toLowerCase().startsWith("de");
const lang = de ? "de" : "en";
const T = {
  de: {
    title: "Regelset – Voodra", badge: "Geteiltes Regelset", unnamed: "Geteiltes Regelset", count: n => n === 1 ? "1 Regel" : `${n} Regeln`,
    open: "In Voodra öffnen", openHint: "Die App zeigt dir das Regelset noch einmal. Erst wenn du dort auf „Hinzufügen“ tippst, wird es gespeichert.",
    version: "Geht ab Version 1.1 auf iPhone und iPad.", nothing: "Es öffnet sich nichts?", nothingText: "Dann fehlt die App, oder sie ist älter als Version 1.1 und kennt geteilte Regelsets noch nicht. Voodra hieß bisher Rule Zero Plus und steht im App Store vielleicht noch unter diesem Namen. Lade die App oder das Update im App Store und tippe danach hier noch einmal auf den Knopf.",
    store: "Im App Store ansehen", safe: "Das Regelset steht im Link selbst. Dein Browser liest es hier auf dem Gerät, es wird nichts davon übertragen.",
    none: ["In diesem Link steckt kein Regelset", "Vielleicht ging beim Kopieren etwas verloren. Bitte dir den Link noch einmal ganz schicken lassen."],
    damaged: ["Dieser Link ist unvollständig oder beschädigt", "Bitte dir das Regelset noch einmal schicken lassen, am besten mit dem QR-Code aus der App."],
    newer: ["Dieses Regelset ist zu neu für die Vorschau", "Es enthält Regeln, die diese Seite noch nicht kennt. Mit der neuesten Version der App lässt es sich öffnen."],
    nopreview: ["Hier gibt es keine Vorschau", "Dein Browser kann das Regelset nicht entpacken. In der App lässt es sich trotzdem öffnen."],
    from: n => `ab Runde ${n}`, game: n => n === 1 ? "einmal im Spiel" : `höchstens ${n}-mal im Spiel`, round: n => n === 1 ? "einmal je Runde" : `höchstens ${n}-mal je Runde`,
    last: "nur für den Letzten nach Punkten", leader: "nur für den Führenden nach Punkten",
    foot: [["impressum.html", "Impressum"], ["datenschutz.html", "Datenschutz"], ["support.html", "Support"]]
  },
  en: {
    title: "Rule set – Voodra", badge: "Shared rule set", unnamed: "Shared rule set", count: n => n === 1 ? "1 rule" : `${n} rules`,
    open: "Open in Voodra", openHint: "The app shows you the rule set once more. It is only saved when you tap “Add” there.",
    version: "Works from version 1.1 on iPhone and iPad.", nothing: "Nothing opens?", nothingText: "Then the app is missing, or it is older than version 1.1 and does not know shared rule sets yet. Voodra was previously called Rule Zero Plus and may still be listed in the App Store under that name. Get the app or the update from the App Store, then tap the button here again.",
    store: "View in the App Store", safe: "The rule set is in the link itself. Your browser reads it here on your device, none of it is transmitted.",
    none: ["There is no rule set in this link", "Part of it may have been lost while copying. Please ask for the complete link again."],
    damaged: ["This link is incomplete or damaged", "Please ask for the rule set again, ideally with the QR code from the app."],
    newer: ["This rule set is too new for the preview", "It contains rules this page does not know yet. The latest version of the app can open it."],
    nopreview: ["No preview available here", "Your browser cannot unpack the rule set. You can still open it in the app."],
    from: n => `from round ${n}`, game: n => n === 1 ? "once per game" : `up to ${n} times per game`, round: n => n === 1 ? "once per round" : `up to ${n} times per round`,
    last: "only for whoever is last on points", leader: "only for whoever leads on points",
    foot: [["impressum.html", "Legal notice (German)"], ["privacy.html", "Privacy"], ["support-en.html", "Support"]]
  }
}[lang];

function el(tag, text, cls) {
  const e = document.createElement(tag);
  if (text !== undefined) e.textContent = text;
  if (cls) e.className = cls;
  return e;
}

function conditions(w) {
  const parts = [];
  if (w.fromRound) parts.push(T.from(w.fromRound));
  if (w.perGame) parts.push(T.game(w.perGame));
  if (w.perRound) parts.push(T.round(w.perRound));
  if (w.only) parts.push(w.only === 1 ? T.last : T.leader);
  const text = parts.join(", ");
  return text && text[0].toUpperCase() + text.slice(1);
}

function ruleRow(r) {
  const li = el("li"), texts = el("span");
  texts.append(el("span", r.rule ? r.rule[lang] : r.name || r.trigger[lang].replace("{0}", r.value)));
  const when = r.when ? conditions(r.when) : "";
  if (when) texts.append(el("small", when));
  li.append(texts);
  if (r.points !== 0) li.append(el("b", r.points > 0 ? `+${r.points}` : `\u2212${-r.points}`, r.points > 0 ? "" : "minus"));
  return li;
}

function link(href, text, cls) {
  const a = el("a", text, cls);
  a.href = href;
  return a;
}

function openPart(payload) {
  // payload besteht nachweislich nur aus Ziffern, Buchstaben, Punkt, - und _
  const box = document.createDocumentFragment();
  const p = el("p");
  p.append(link(`rulezeroplus://set#${payload}`, T.open, "button"));
  const help = el("details"), store = el("p", T.version + " ", "muted");
  store.append(link(STORE, T.store));
  help.append(el("summary", T.nothing), el("p", T.nothingText));
  box.append(p, store, el("p", T.openHint, "muted"), help);
  return box;
}

let turn = 0;

async function show() {
  const mine = ++turn, payload = location.hash.slice(1), { result, set } = await readSet(payload, data);
  if (mine !== turn) return;   // inzwischen steht ein anderer Link in der Adresse
  const page = document.createDocumentFragment();
  if (result === "ok") {
    const card = el("div", undefined, "card accent"), list = el("ul", undefined, "rules");
    for (const r of set.rules) list.append(ruleRow(r));
    if (set.preset) card.append(el("p", set.preset[lang + "Text"], "muted"));
    card.append(list);
    page.append(el("span", T.badge, "badge"), el("h1", set.name || T.unnamed), el("p", T.count(set.rules.length), "lead"), openPart(payload), card);
  } else {
    page.append(el("h1", T[result][0]), el("p", T[result][1], "lead"));
    if ((result === "newer" || result === "nopreview") && PAYLOAD.test(payload)) page.append(openPart(payload));
    else { const p = el("p"); p.append(link(STORE, T.store)); page.append(p); }
  }
  page.append(el("p", T.safe, "muted"));
  document.getElementById("set").replaceChildren(page);
}

document.documentElement.lang = lang;
document.title = T.title;
document.getElementById("foot").replaceChildren(...T.foot.map(([href, text]) => link(href, text)));
addEventListener("hashchange", show);
show();
