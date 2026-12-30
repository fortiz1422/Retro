// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: deep-brown; icon-glyph: moon;
// Retro en la pantalla de bloqueo (y de inicio). Lo arma la app: Ajustes > Widget.
const SITIO = '__SITIO__', CODIGO = '__CODIGO__', COLOR = '__COLOR__';
const fm = FileManager.local(), cache = fm.joinPath(fm.documentsDirectory(), 'retro-widget.json');
let d = null, viejo = false, corte = false;
try {
  const r = new Request(SITIO + '/api/widget'); r.headers = { Authorization: 'Bearer ' + CODIGO }; r.timeoutInterval = 10;
  const j = await r.loadJSON(); if (r.response.statusCode === 401) corte = true; else if (j && j.frase) { d = j; fm.writeString(cache, JSON.stringify(j)); }
} catch (e) {}
if (!d && !corte && fm.fileExists(cache)) { d = JSON.parse(fm.readString(cache)); viejo = true; }
if (!d) d = { de: 'Retro', frase: corte ? 'Volvé a copiar el widget desde la app.' : 'Abrí la app para empezar.', n: 0, dias: [] };
const f = config.widgetFamily || 'accessoryRectangular', w = new ListWidget();
w.url = SITIO + '/?desde=widget#hoy'; w.refreshAfterDate = new Date(Date.now() + 30 * 6e4);
const txt = (p, s, font, n, o) => { const t = p.addText(s); t.font = font; t.lineLimit = n; t.minimumScaleFactor = .7; if (o) t.textOpacity = o; return t; };
if (f === 'accessoryInline') txt(w, d.frase, Font.body(), 1);
else if (f === 'accessoryCircular') {
  w.addAccessoryWidgetBackground = true;
  const t = txt(w, String(d.n), Font.boldRoundedSystemFont(24), 1); t.centerAlignText(); const b = txt(w, 'hoy', Font.systemFont(11), 1); b.centerAlignText();
} else if (f === 'accessoryRectangular') {
  if (d.de) txt(w, d.de, Font.systemFont(12), 1, .75);
  txt(w, d.frase, Font.semiboldSystemFont(15), 2); w.addSpacer();
} else {
  w.backgroundColor = new Color(COLOR); w.setPadding(16, 16, 16, 16);
  const c = p => { p.textColor = Color.white(); return p; };
  c(txt(w, d.de || 'Hoy', Font.semiboldSystemFont(13), 1, .85)); w.addSpacer();
  c(txt(w, d.frase, Font.boldSystemFont(f === 'small' || f === 'systemSmall' ? 20 : 26), 4)); w.addSpacer();
  const s = w.addStack(); s.spacing = 5;
  for (const n of d.dias) { const x = s.addStack(); x.size = new Size(13, 13); x.cornerRadius = 4; x.backgroundColor = new Color('#ffffff', n < 0 ? .12 : n ? Math.min(1, .35 + n * .16) : .2); }
}
if (config.runsInWidget) Script.setWidget(w); else if (f.startsWith('accessory')) await w.presentAccessoryRectangular(); else await w.presentMedium();
Script.complete();
