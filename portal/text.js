import { CONFIG } from './config.js';
import { WORDS } from './words.js';

const de = {
  start: 'Start', stats: 'Statistik', profile: 'Profil', logout: 'Abmelden', help: 'Hilfe', privacy: 'Datenschutz', imprint: 'Impressum', nav: 'Bereiche',
  previewBanner: 'Vorschau mit Beispieldaten', previewTitle: 'Dein Konto am großen Bildschirm', previewLead: 'Statistik, wartende Spiele und dein Profil im Browser.',
  previewButton: 'Vorschau ansehen', previewNote: 'Die Anmeldung mit dem Handy kommt mit einer neuen Version der App. Bis dahin siehst du hier erfundene Beispiele. Änderungen werden nicht gespeichert.',
  loginTitle: 'Mit dem Handy anmelden', loginLead: 'Statistik, wartende Spiele und dein Profil am großen Bildschirm.',
  step1: 'App öffnen', step1b: 'Auf dem Handy, auf dem du angemeldet bist.', step2: '„Im Browser anmelden“ wählen', step2b: 'Unter Profil, Konto, „Angemeldete Browser“.',
  step3: 'Code scannen und bestätigen', step3b: 'Kein Passwort nötig.',
  stay: 'Auf diesem Computer angemeldet bleiben', stayOff: 'Aus: abgemeldet, sobald du den Tab schließt', stayOn: 'An: nur auf deinem eigenen Gerät. Endet nach 30 Tagen ohne Nutzung',
  words: 'Deine 12 Wörter fragen wir hier nie ab. Gib sie auf keiner Webseite ein.', qrLabel: 'QR-Code zum Anmelden',
  validFor: 'Gilt noch', thenNew: 'Danach erscheint ein neuer Code.', codeLoading: 'Code wird geholt', newCode: 'Neuen Code zeigen', paused: 'Der Code ist abgelaufen.',
  scannedTitle: 'Code gescannt', scannedText: 'Bestätige jetzt auf deinem Handy. Dort muss dieselbe Zahl stehen:', cancel: 'Abbrechen',
  deniedTitle: 'Auf dem Handy abgelehnt', deniedText: 'Dieser Browser wurde nicht angemeldet.', late: 'Das hat zu lange gedauert. Hier ist ein neuer Code.', stillTrying: 'Keine Verbindung. Wir versuchen es weiter.', otherScreen: 'Scanne diesen Code mit einem anderen Gerät, auf dem du in der App angemeldet bist.', back: 'Zurück',
  phone: 'Handy', pad: 'iPad', tablet: 'Tablet', hereTitle: 'In der App anfangen', hereLead: 'Von dort öffnest du diese Seite und bist gleich angemeldet.', openApp: 'App öffnen',
  here1: 'Profil öffnen', here1b: 'Du musst in der App angemeldet sein.', here2: '„Angemeldete Browser“ wählen', here2b: 'Unter Konto.', here3: '„Auf diesem {where} öffnen“ antippen', here3b: 'Kein Passwort nötig.', hereMissing: 'Den Knopf gibt es nicht? Dann aktualisiere die App.', otherDevice: 'Mit einem anderen Gerät scannen',
  stayHere: 'Auf diesem Gerät angemeldet bleiben', entering: 'Du wirst angemeldet', enteredAs: 'Angemeldet als {name}',
  switchTitle: 'Konto wechseln?', switchText: 'Hier ist {current} angemeldet. Aus der App kommst du als {name}.', switchYes: 'Als {name} anmelden', switchNo: 'Bei {name} bleiben', switchHint: 'Hast du das nicht selbst in der App geöffnet? Dann bleib beim bisherigen Konto.',
  scanTitle: 'Diesen Code scannst du in der App', scanText: 'Öffne {app}, geh auf Profil, Konto, „Angemeldete Browser“ und wähle „Im Browser anmelden“. Scanne den Code dort noch einmal.', toPage: 'Zur Anmeldung',
  hello: 'Hallo {name}', games: 'Spiele', wins: 'Siege', losses: 'Niederlagen', win: 'Sieg', loss: 'Niederlage', rate: 'Siegquote', kills: 'Kills', average: 'Std. im Schnitt', hours: 'Std.', game1: 'Spiel', win1: 'Sieg',
  recent: 'Letzte Spiele', all: 'Alle Spiele', more: 'Mehr laden', against: 'gegen {names}', rounds: '{n} Runden', round1: '1 Runde', noCommander: 'Ohne Commander', guests: '„Mitspieler“ ist, wer ohne Konto dabei war.',
  waiting1: 'Ein Spiel wartet auf dich', waitingN: '{n} Spiele warten auf dich', waitingHint: 'Sie zählen erst für dich, wenn du sie übernimmst.', with: 'mit {names}', accept: 'Übernehmen', decline: 'Ablehnen',
  sure: 'Wirklich ablehnen? Das Spiel zählt dann nicht für dich.', accepted: 'Spiel übernommen', declined: 'Spiel abgelehnt',
  months: 'Spiele und Siege', noGames: 'Noch keine Spiele', noGamesText: 'Sobald in deinem Konto ein Spiel endet, steht es hier.', nothingWaits: 'Gerade wartet kein Spiel auf dich.',
  statsTitle: 'Deine Statistik', allYears: 'Alle Jahre', allCommanders: 'Alle Commander', allTables: 'Alle Spielerzahlen', filterYear: 'Jahr', filterCommander: 'Commander', filterTable: 'Spielerzahl', noMatch: 'Keine Spiele mit dieser Auswahl', reset: 'Auswahl zurücksetzen',
  streak1: 'Beste Serie: 1 Sieg', streakN: 'Beste Serie: {n} Siege', damage: 'Schaden je Spiel', dealt: 'Ausgeteilt', taken: 'Erhalten', last1: 'letztes Spiel', lastN: 'letzte {n} Spiele', latest: 'zuletzt', commanders: 'Commander', wonOf: '{wins} von {games} gewonnen',
  opponents: 'Gegen wen', tables: 'Am Tisch', table2: 'Zu zweit', table3: 'Zu dritt', table4: 'Zu viert', tableN: 'Zu {n}', quota: 'Quote', sums: 'Summen', roundsPlayed: 'Runden', playtime: 'Spielzeit',
  name: 'Name', colors: 'Farben', field: 'Hintergrund, Rahmen', text: 'Lebenspunkte, Name', chip: 'Zählerfelder', chipText: 'Zahlen in den Zählerfeldern', standard: 'Standard', toStandard: '{part} auf Standard',
  look: 'So sieht dein Feld am Tisch aus', lookCard: 'Hast du ein Kartenbild gewählt, liegt es am Tisch zusätzlich im Hintergrund.', goodRead: 'Gut lesbar', lighter: 'Die Schrift wird etwas heller, damit man sie lesen kann.', darker: 'Die Schrift wird etwas dunkler, damit man sie lesen kann.',
  save: 'Speichern', discard: 'Verwerfen', unsaved: 'Noch nicht gespeichert', saved: 'Gespeichert', savedPreview: 'In der Vorschau wird nichts gespeichert', everywhere: 'Name und Farben gelten auf allen deinen Geräten.', session: 'Dieser Browser', since: 'Angemeldet seit {date}',
  remote: 'Du kannst ihn auch am Handy abmelden.', loading: 'Wird geladen', retry: 'Noch einmal', offlineTitle: 'Keine Verbindung', offlineText: 'Prüfe dein Internet und versuche es noch einmal.', failTitle: 'Das hat nicht geklappt',
  loggedOut: 'Du bist abgemeldet', loggedOutOffline: 'Hier abgemeldet, aber ohne Verbindung zum Server. Melde den Browser zur Sicherheit auch am Handy ab.', ended: 'Deine Anmeldung ist abgelaufen oder wurde am Handy beendet. Melde dich neu an.',
  e_offline: 'Keine Verbindung. Versuche es noch einmal.', e_rate_limited: 'Zu viele Versuche. Warte kurz.', e_account_blocked: 'Dieses Konto ist gesperrt.', e_name_empty: 'Bitte gib einen Namen ein.', e_name_too_long: 'Der Name ist zu lang.',
  e_name_blocked: 'Dieser Name ist nicht erlaubt.', e_color_invalid: 'Diese Farbe geht nicht.', e_not_found: 'Das gibt es nicht mehr.', e_link_invalid: 'Dieser Link gilt nicht mehr. Öffne die Seite in der App noch einmal.', e_other: 'Das hat nicht geklappt. Versuche es später noch einmal.',
  // Ausbau: Start, Rückblick, Commander-Labor, Rivalen, Profil
  gamesNav: 'Spiele', rivals: 'Rivalen', commandersNav: 'Commander', yearNav: 'Rückblick', account: 'Profil',
  h_comeback: 'Von {n} Leben zum Sieg', h_comeback1: 'Mit 1 Leben zum Sieg', h_untouched: 'Ohne einen Kratzer', h_win: 'Dieser Abend gehörte dir', h_close: 'Bis zum Schluss gekämpft', h_loss: 'Diesmal ging es daneben',
  yourLife: 'Deine Lebenspunkte im Lauf des Spiels', lowPoint: 'Runde {round}: noch {life} Leben', lowPoint1: 'Runde {round}: noch 1 Leben', relive: 'Spiel nacherleben', yourYear: 'Dein Jahr auf der Bühne', youAgainst: 'Du gegen {name}', yourCommanders: 'Deine Commander', strongest: 'Welcher ist wirklich stark?', inYear: 'in {year}', statsHint: 'Alle Zahlen mit Filtern', credits: 'Kartenbilder: {names} · ™ & © Wizards of the Coast',
  yearEmpty: '{year} ist noch leer', yearTitle: '{name}, das war dein {year}', yearGames: 'Spiele, {wins} gewonnen', yearGames1: 'Spiel, {wins} gewonnen', favourite: 'Dein Lieblings-Commander', nemesis: 'Dein Angstgegner', toughest: 'Dein härtester Gegner', to: 'zu', sharedGames: 'Siege in {n} gemeinsamen Spielen', sharedGames1: 'Siege in 1 gemeinsamen Spiel', longest: 'Längstes Spiel', hoursOn: 'Stunden, am {date}', usually: 'Sonst im Schnitt {time}',
  m_comeback: 'Größte Aufholjagd', comebackText: 'Leben übrig und trotzdem gewonnen, am {date}', m_streak: 'Beste Serie', streakText: 'Siege hintereinander', m_hit: 'Härtester Treffer', hitText: 'Schaden auf einmal, am {date}', bestMonth: 'Dein Monat', yearOf: '{name}: {year}', sharePicture: 'Bild teilen', shareNote: 'Nur deine Zahlen, keine Namen anderer.', monthShort: 'Bester Monat {month}', longestShort: 'Längstes Spiel {time} Std.', pictureSaved: 'Bild gespeichert', next: 'Weiter',
  lab: 'Commander-Labor', labEmpty: 'Noch kein Commander', labEmptyText: 'Wähle in deinem Profil einen Commander. Nach dem nächsten Spiel steht er hier.', compareWith: 'Vergleichen mit', noCompare: 'Ohne Vergleich', winsIn: '{wins} in {n} Spielen', winsIn1: '{wins} in 1 Spiel', neverPlayed: 'noch nie', damagePerRound: 'Schaden je Runde', strongIn: 'Stark in Runde {round}',
  rivalsEmpty: 'Noch keine Rivalen', rivalsEmptyText: 'Hier erscheinen Mitspieler mit Konto, sobald ihr zusammen gespielt habt.', rivalsHint: 'Dicke Linie, viel Schaden. Die Farbe zeigt, wer vorne liegt.', rivalsNoDamage: 'Linien erscheinen, sobald der Tisch weiß, wer wem Schaden macht.', damageWord: 'Schaden', knockouts: 'Ausgeschaltet', biggestHit: 'Größter Treffer', lastWon: 'Zuletzt gewonnen:',
  record: 'Spielakte', roundWord: 'Runde', roundNow: 'Runde {n}', gameStart: 'Beginn', play: 'Abspielen', pause: 'Anhalten', lifeOf: 'Lebenspunkte aller Spieler im Lauf des Spiels', turningPoint: 'Wendepunkt, Runde {round}', turnHit: '{from} trifft {to}', turnHitCommander: '{from} trifft {to} mit dem Commander', turnFall: '{to} fällt von {before} auf {after}', turnOut: '{to} scheidet aus',
  e_hit: '{from} trifft {to}: {n}', e_out: '{name} scheidet aus', e_outBy: '{name} scheidet aus, durch {by}', e_crown: '{name} hat jetzt die Krone', e_quiet: 'Keine großen Treffer', wins1: '{name} siegt', whoHit: 'Wer hat wen getroffen?', noAttackers: 'Bei diesem Spiel wurde nicht aufgezeichnet, wer wem Schaden gemacht hat.', noCurve: 'Für dieses Spiel gibt es keine Lebenskurve. Neue Spiele zeichnen sie auf, sobald deine App aktuell ist.', atTable: 'Am Tisch',
  f_out: 'Raus in Runde {n}', f_low: 'Tiefster Stand {n}', f_kills: '{n} ausgeschaltet', f_dealt: '{n} Schaden ausgeteilt', f_points: '{n} Punkte', f_conceded: 'Aufgegeben', winnerWord: 'Sieger', lifeEnd: 'Leben am Ende', toTv: 'Auf den Fernseher', toTvHint: 'Das laufende Spiel für alle im Raum', onlyInAppShort: 'Tischpass, blockierte Nutzer und Konto löschen findest du in der App unter Profil. Effekte und Sprache stellst du auf jedem Gerät selbst ein.',
  onlyInApp: 'In der App', onlyInAppText: 'Datenschutz, Tischpass und Konto löschen findest du in der App unter Profil. Effekte und Sprache stellst du auf jedem Gerät selbst ein.', changedElsewhere: 'Auf einem anderen Gerät geändert. Hier ist der neue Stand.',
  e_conflict: 'Auf einem anderen Gerät geändert. Versuche es noch einmal.', e_limit: 'Mehr gehen nicht. Lösche zuerst etwas.', e_cards_unavailable: 'Die Kartensuche antwortet gerade nicht. Versuche es gleich noch einmal.', e_partner_same: 'Diese Karte ist schon dein erster Commander.',
};

const en = {
  start: 'Home', stats: 'Statistics', profile: 'Profile', logout: 'Sign out', help: 'Help', privacy: 'Privacy', imprint: 'Legal notice', nav: 'Sections',
  previewBanner: 'Preview with sample data', previewTitle: 'Your account on the big screen', previewLead: 'Statistics, waiting games and your profile in the browser.',
  previewButton: 'Open preview', previewNote: 'Signing in with your phone comes with a new version of the app. Until then you see made-up examples here. Changes are not saved.',
  loginTitle: 'Sign in with your phone', loginLead: 'Statistics, waiting games and your profile on the big screen.',
  step1: 'Open the app', step1b: 'On the phone you are signed in on.', step2: 'Choose “Sign in to a browser”', step2b: 'Under Profile, Account, “Signed-in browsers”.',
  step3: 'Scan the code and confirm', step3b: 'No password needed.',
  stay: 'Stay signed in on this computer', stayOff: 'Off: signed out as soon as you close the tab', stayOn: 'On: only on your own device. Ends after 30 days without use',
  words: 'We never ask for your 12 words here. Do not enter them on any website.', qrLabel: 'QR code for signing in',
  validFor: 'Valid for', thenNew: 'Then a new code appears.', codeLoading: 'Getting a code', newCode: 'Show a new code', paused: 'The code has expired.',
  scannedTitle: 'Code scanned', scannedText: 'Now confirm on your phone. It must show the same number:', cancel: 'Cancel',
  deniedTitle: 'Declined on the phone', deniedText: 'This browser was not signed in.', late: 'That took too long. Here is a new code.', stillTrying: 'No connection. We keep trying.', otherScreen: 'Scan this code with another device where you are signed in to the app.', back: 'Back',
  phone: 'phone', pad: 'iPad', tablet: 'tablet', hereTitle: 'Start in the app', hereLead: 'Open this page from there and you are signed in right away.', openApp: 'Open app',
  here1: 'Open your profile', here1b: 'You need to be signed in to the app.', here2: 'Choose “Signed-in browsers”', here2b: 'Under Account.', here3: 'Tap “Open on this {where}”', here3b: 'No password needed.', hereMissing: 'No such button? Then update the app.', otherDevice: 'Scan with another device',
  stayHere: 'Stay signed in on this device', entering: 'Signing you in', enteredAs: 'Signed in as {name}',
  switchTitle: 'Switch account?', switchText: '{current} is signed in here. From the app you come as {name}.', switchYes: 'Sign in as {name}', switchNo: 'Stay with {name}', switchHint: 'Did you not open this from the app yourself? Then keep the current account.',
  scanTitle: 'Scan this code in the app', scanText: 'Open {app}, go to Profile, Account, “Signed-in browsers” and choose “Sign in to a browser”. Then scan the code there again.', toPage: 'Go to sign-in',
  hello: 'Hello {name}', games: 'Games', wins: 'Wins', losses: 'Losses', win: 'Win', loss: 'Loss', rate: 'Win rate', kills: 'Kills', average: 'hrs on average', hours: 'hrs', game1: 'Game', win1: 'Win',
  recent: 'Recent games', all: 'All games', more: 'Load more', against: 'against {names}', rounds: '{n} rounds', round1: '1 round', noCommander: 'No commander', guests: '“Player” is someone who joined without an account.',
  waiting1: 'One game is waiting for you', waitingN: '{n} games are waiting for you', waitingHint: 'They only count for you once you accept them.', with: 'with {names}', accept: 'Accept', decline: 'Decline',
  sure: 'Really decline? The game will not count for you.', accepted: 'Game accepted', declined: 'Game declined',
  months: 'Games and wins', noGames: 'No games yet', noGamesText: 'As soon as a game ends in your account, it shows up here.', nothingWaits: 'No game is waiting for you right now.',
  statsTitle: 'Your statistics', allYears: 'All years', allCommanders: 'All commanders', allTables: 'All table sizes', filterYear: 'Year', filterCommander: 'Commander', filterTable: 'Table size', noMatch: 'No games match this selection', reset: 'Reset selection',
  streak1: 'Best streak: 1 win', streakN: 'Best streak: {n} wins', damage: 'Damage per game', dealt: 'Dealt', taken: 'Taken', last1: 'last game', lastN: 'last {n} games', latest: 'latest', commanders: 'Commanders', wonOf: '{wins} of {games} won',
  opponents: 'Opponents', tables: 'At the table', table2: 'Two players', table3: 'Three players', table4: 'Four players', tableN: '{n} players', quota: 'Rate', sums: 'Totals', roundsPlayed: 'Rounds', playtime: 'Play time',
  name: 'Name', colors: 'Colours', field: 'Background, border', text: 'Life total, name', chip: 'Counter fields', chipText: 'Numbers in the counter fields', standard: 'Default', toStandard: 'Reset {part} to default',
  look: 'How your field looks at the table', lookCard: 'If you chose a card image, it also lies in the background at the table.', goodRead: 'Easy to read', lighter: 'The text gets a little lighter so it can be read.', darker: 'The text gets a little darker so it can be read.',
  save: 'Save', discard: 'Discard', unsaved: 'Not saved yet', saved: 'Saved', savedPreview: 'Nothing is saved in the preview', everywhere: 'Name and colours apply on all your devices.', session: 'This browser', since: 'Signed in since {date}',
  remote: 'You can also sign it out on your phone.', loading: 'Loading', retry: 'Try again', offlineTitle: 'No connection', offlineText: 'Check your internet connection and try again.', failTitle: 'That did not work',
  loggedOut: 'You are signed out', loggedOutOffline: 'Signed out here, but without reaching the server. To be safe, sign this browser out on your phone too.', ended: 'Your sign-in has expired or was ended on your phone. Please sign in again.',
  e_offline: 'No connection. Please try again.', e_rate_limited: 'Too many attempts. Please wait a moment.', e_account_blocked: 'This account is blocked.', e_name_empty: 'Please enter a name.', e_name_too_long: 'The name is too long.',
  e_name_blocked: 'This name is not allowed.', e_color_invalid: 'This colour does not work.', e_not_found: 'This no longer exists.', e_link_invalid: 'This link is no longer valid. Open the page from the app again.', e_other: 'That did not work. Please try again later.',
  gamesNav: 'Games', rivals: 'Rivals', commandersNav: 'Commanders', yearNav: 'Year in review', account: 'Profile',
  h_comeback: 'From {n} life to victory', h_comeback1: 'From 1 life to victory', h_untouched: 'Without a scratch', h_win: 'This night was yours', h_close: 'Fought to the very end', h_loss: 'Not your night',
  yourLife: 'Your life total over the game', lowPoint: 'Round {round}: {life} life left', lowPoint1: 'Round {round}: 1 life left', relive: 'Relive the game', yourYear: 'Your year on stage', youAgainst: 'You against {name}', yourCommanders: 'Your commanders', strongest: 'Which one is really strong?', inYear: 'in {year}', statsHint: 'All numbers with filters', credits: 'Card art: {names} · ™ & © Wizards of the Coast',
  yearEmpty: '{year} is still empty', yearTitle: '{name}, that was your {year}', yearGames: 'games, {wins} won', yearGames1: 'game, {wins} won', favourite: 'Your favourite commander', nemesis: 'Your nemesis', toughest: 'Your toughest opponent', to: 'to', sharedGames: 'Wins in {n} games together', sharedGames1: 'Wins in 1 game together', longest: 'Longest game', hoursOn: 'hours, on {date}', usually: 'Usually {time} on average',
  m_comeback: 'Greatest comeback', comebackText: 'life left and still won, on {date}', m_streak: 'Best streak', streakText: 'wins in a row', m_hit: 'Hardest hit', hitText: 'damage at once, on {date}', bestMonth: 'Your month', yearOf: '{name}: {year}', sharePicture: 'Share picture', shareNote: 'Only your numbers, no names of others.', monthShort: 'Best month {month}', longestShort: 'Longest game {time} hrs', pictureSaved: 'Picture saved', next: 'Next',
  lab: 'Commander lab', labEmpty: 'No commander yet', labEmptyText: 'Choose a commander in your profile. After your next game it shows up here.', compareWith: 'Compare with', noCompare: 'No comparison', winsIn: '{wins} in {n} games', winsIn1: '{wins} in 1 game', neverPlayed: 'never', damagePerRound: 'Damage per round', strongIn: 'Strong in round {round}',
  rivalsEmpty: 'No rivals yet', rivalsEmptyText: 'Players with an account appear here once you have played together.', rivalsHint: 'Thick line, much damage. The colour shows who is ahead.', rivalsNoDamage: 'Lines appear once the table knows who damages whom.', damageWord: 'Damage', knockouts: 'Knocked out', biggestHit: 'Biggest hit', lastWon: 'Latest winners:',
  record: 'Game record', roundWord: 'Round', roundNow: 'Round {n}', gameStart: 'Start', play: 'Play', pause: 'Pause', lifeOf: 'Life totals of all players over the game', turningPoint: 'Turning point, round {round}', turnHit: '{from} hits {to}', turnHitCommander: '{from} hits {to} with the commander', turnFall: '{to} drops from {before} to {after}', turnOut: '{to} is out',
  e_hit: '{from} hits {to}: {n}', e_out: '{name} is out', e_outBy: '{name} is out, by {by}', e_crown: '{name} now has the crown', e_quiet: 'No big hits', wins1: '{name} wins', whoHit: 'Who hit whom?', noAttackers: 'This game did not record who damaged whom.', noCurve: 'There is no life curve for this game. New games record it once your app is up to date.', atTable: 'At the table',
  f_out: 'Out in round {n}', f_low: 'Lowest life {n}', f_kills: '{n} knocked out', f_dealt: '{n} damage dealt', f_points: '{n} points', f_conceded: 'Conceded', winnerWord: 'Winner', lifeEnd: 'Life at the end', toTv: 'On the TV', toTvHint: 'The running game for everyone in the room', onlyInAppShort: 'Seat pass, blocked users and deleting your account are in the app under Profile. Effects and language are set on each device.',
  onlyInApp: 'In the app', onlyInAppText: 'Privacy, seat pass and deleting your account are in the app under Profile. Effects and language are set on each device.', changedElsewhere: 'Changed on another device. This is the latest version.',
  e_conflict: 'Changed on another device. Please try again.', e_limit: 'That is the maximum. Delete something first.', e_cards_unavailable: 'The card search is not answering. Please try again in a moment.', e_partner_same: 'This card is already your first commander.',
};

const TEXTS = { de: { ...WORDS.de, ...de }, en: { ...WORDS.en, ...en } }, KEY = 'portal.lang';
const remembered = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
let lang = TEXTS[remembered()] ? remembered() : (navigator.language ?? 'de').startsWith('de') ? 'de' : 'en';

export const language = () => lang;
export function setLanguage(next) {
  lang = next;
  try { localStorage.setItem(KEY, next); } catch { /* gilt dann nur bis zum Neuladen */ }
}
export const t = (key, values = {}) => TEXTS[lang][key].replace(/\{(\w+)\}/g, (all, k) => k === 'app' ? CONFIG.name : k in values ? values[k] : all);
export const errorText = code => TEXTS[lang]['e_' + code] ?? TEXTS[lang].e_other;

export const number = n => new Intl.NumberFormat(lang).format(n);
export const percent = (part, all) => `${all ? Math.round(100 * part / all) : 0}\u00a0%`;
export const clock = seconds => `${Math.floor(Math.round(seconds / 60) / 60)}:${String(Math.round(seconds / 60) % 60).padStart(2, '0')}`;
export const day = iso => {
  const date = new Date(iso), other = date.getFullYear() !== new Date().getFullYear();
  return new Intl.DateTimeFormat(lang, { weekday: 'short', day: 'numeric', month: 'short', ...(other ? { year: 'numeric' } : {}) }).format(date);
};
export const month = key => new Intl.DateTimeFormat(lang, { month: 'short', timeZone: 'UTC' }).format(new Date(key + '-01T00:00:00Z')).replace('.', '').slice(0, 3);
/** „Mitspieler“ steht in den Daten immer deutsch, wie in der App. */
export const person = name => lang === 'en' ? name.replace(/^Mitspieler(?= [2-4]$|$)/, 'Player') : name;
export const people = names => names.map(person).join(', ');
