// Corre el script del widget contra un Scriptable de mentira que falla ante cualquier nombre que no exista en su documentación.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
const src = readFileSync('public/widget-retro.js', 'utf8').replace('__SITIO__', 'https://x.app').replace('__CODIGO__', 'c'.repeat(64)).replace('__COLOR__', '#b5402a');
async function corre(familia, resp, guardado = null) {
  const textos = []; let puesto = null, disco = guardado;
  const t = s => ({ textos, font: 0, lineLimit: 0, minimumScaleFactor: 0, textOpacity: 0, textColor: 0, centerAlignText() {}, s });
  class Pila { addText(s) { assert.equal(typeof s, 'string'); textos.push(s); return Object.seal(t(s)); } addStack() { return new Pila(); } addSpacer() {} setPadding() {} }
  class ListWidget extends Pila { async presentAccessoryRectangular() {} async presentMedium() {} }
  const g = { ListWidget, FileManager: { local: () => ({ joinPath: (a, b) => a + b, documentsDirectory: () => '/', fileExists: () => !!disco, readString: () => disco, writeString: (_, s) => { disco = s; } }) },
    Request: class { async loadJSON() { if (!resp) throw new Error('red'); this.response = { statusCode: resp.s }; return resp.j; } }, Font: { body: () => 1, systemFont: () => 1, semiboldSystemFont: () => 1, boldSystemFont: () => 1, boldRoundedSystemFont: () => 1 },
    Color: Object.assign(class {}, { white: () => 1 }), Size: class {}, config: { widgetFamily: familia, runsInWidget: true }, Script: { setWidget: w => { puesto = w; }, complete() {} } };
  await new (Object.getPrototypeOf(async () => {}).constructor)(...Object.keys(g), src)(...Object.values(g)); return { textos, puesto, disco };
}
const D = { de: 'Juan, hace 29 días', frase: 'Escribile a Juan.', n: 2, dias: [1, 0, 3, -1, -1, -1, -1] };
test('el widget dibuja en todos los tamaños, sin red y sin permiso', async () => {
  for (const f of ['accessoryInline', 'accessoryRectangular', 'accessoryCircular', 'small', 'medium', 'large']) { const r = await corre(f, { s: 200, j: D }); assert.ok(r.puesto && r.textos.length); assert.equal(r.puesto.url, 'https://x.app/?desde=widget#hoy'); }
  assert.deepEqual((await corre('accessoryRectangular', { s: 200, j: D })).textos, ['Juan, hace 29 días', 'Escribile a Juan.']); assert.ok((await corre('accessoryRectangular', null, JSON.stringify(D))).textos.includes('Escribile a Juan.'));
  assert.match((await corre('accessoryRectangular', { s: 401, j: { error: 'codigo' } }, JSON.stringify(D))).textos[1], /Volvé a copiar/); assert.match((await corre('accessoryInline', null)).textos[0], /Abrí la app/); assert.ok((await corre('accessoryRectangular', { s: 503, j: { error: 'x' } }, JSON.stringify(D))).textos.includes('Escribile a Juan.'));
});
