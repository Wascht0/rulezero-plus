// Alles, was sich ändern kann, steht hier: Name, Adresse, Server.
export const CONFIG = {
  name: 'Voodra',
  // Steht im QR-Code. Die App öffnet nur Codes mit dieser Adresse.
  address: 'https://rulezeroplus.de/portal/',
  // „App öffnen“ auf iPhone und iPad. Öffnet nur die App, ohne Code und ohne Wirkung; nie etwas anhängen.
  app: 'rulezeroplus://',
  // Leer = Vorschau mit Beispieldaten. Zum Einschalten hier die Adresse der Serverfunktion eintragen
  // und denselben Server in index.html bei connect-src statt 'none' erlauben.
  api: 'https://cfksdivxgbcedksnkztd.supabase.co/functions/v1/web',
};
