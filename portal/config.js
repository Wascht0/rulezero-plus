// Alles, was sich ändern kann, steht hier: Name, Adresse, Server.
export const CONFIG = {
  name: 'Voodra',
  // Steht im QR-Code. Die App öffnet nur Codes mit dieser Adresse.
  address: 'https://rulezeroplus.de/portal/',
  // Leer = Vorschau mit Beispieldaten. Zum Einschalten hier die Adresse der Serverfunktion eintragen
  // und denselben Server in index.html bei connect-src statt 'none' erlauben.
  api: 'https://cfksdivxgbcedksnkztd.supabase.co/functions/v1/web',
};
