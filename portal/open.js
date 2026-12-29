// Läuft vor allem anderen: Ein Einmal-Link oder Code hinter dem # verschwindet sofort aus Adresse und Verlauf. app.js holt ihn hier ab.
(() => {
  const arrived = location.hash;
  if (!/^#[co]=/.test(arrived)) return;
  history.replaceState(null, '', location.pathname);
  window.portalArrived = arrived;
})();
