const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const elements = new Map();
const element = id => {
  if (!elements.has(id)) elements.set(id, {
    value: '', innerHTML: '', textContent: '', hidden: false,
    classList: { toggle() {} },
    querySelector(selector) { return element(`${id} ${selector}`); }
  });
  return elements.get(id);
};
const context = vm.createContext({
  document: { getElementById: element, querySelectorAll: () => [] },
  window: { addEventListener() {} }, navigator: {}, console,
  renderBancos: () => { context.banksRendered = true; }
});
const html = fs.readFileSync('tablero_gastos.html', 'utf8');
for (const match of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)) {
  vm.runInContext(match[1], context);
}
assert(!html.includes('Empresa vs Persona Natural'));
assert(!html.includes('renderImpuestos'));
vm.runInContext(`sheets.inversiones = [
  { EMPRESA:'ELVAREMARKETING', BANCO:'Produbanco', CAPITAL:10000, INTERES:52.53, EMISION:'2026-04-01', VENCE:'2026-06-01', DIAS:61, TASA_NOM:3.1, TASA_EFE:3.14, ESTADO:'COBRADA' },
  { EMPRESA:'ELVAREMARKETING', BANCO:'Produbanco', CAPITAL:10050.95, INTERES:53.65, EMISION:'2026-06-01', VENCE:'2026-08-03', DIAS:63, TASA_NOM:3.05, TASA_EFE:3.09, ESTADO:'COBRADA' },
  { EMPRESA:'NEXUS CP HOLDING', BANCO:'Produbanco', CAPITAL:50000, INTERES:842.15, EMISION:'2026-09-15', VENCE:'2027-03-15', DIAS:181, TASA_NOM:3.35, TASA_EFE:3.38, ESTADO:'PENDIENTE' }
];`, context);
context.poblarEmpresas();
assert(element('inv-empresa').innerHTML.includes('NEXUS CP HOLDING'));
element('inv-empresa').value = 'NEXUS CP HOLDING';
context.renderInversiones();
assert(element('kpi-inv').innerHTML.includes('$50,000.00'));
assert(element('kpi-inv').innerHTML.includes('$842.15'));
assert(!element('tbl-inv tbody').innerHTML.includes('ELVAREMARKETING'));
assert(!element('inv-timeline').innerHTML.includes('ELVAREMARKETING'));
element('inv-estado').value = 'COBRADA';
context.renderInversiones();
assert.equal(element('kpi-inv').innerHTML, '');
assert.equal(element('inv-timeline').innerHTML, '');
assert(element('tbl-inv tbody').innerHTML.includes('No hay inversiones'));
element('inv-empresa').value = 'ELVAREMARKETING';
context.renderInversiones();
assert(element('kpi-inv').innerHTML.includes('$106.18'));
assert(!element('tbl-inv tbody').innerHTML.includes('NEXUS CP HOLDING'));
assert(element('kpi-inv').innerHTML.includes('$0.00'));
element('sel-año').value = '2026';
element('sel-mes').value = 'TODOS';
vm.runInContext('WB = {};', context);
context.switchTab(3);
assert.equal(element('filtros').hidden, true);
element('sel-año').value='';
context.render();
assert(element('tbl-inv tbody').innerHTML.includes('ELVAREMARKETING'));
element('sel-año').value='2026';
context.switchTab(4);
assert.equal(element('filtros').hidden, false);
assert.equal(context.banksRendered, true);
assert.equal(element('vista-titulo').textContent, 'Movimientos bancarios');
assert.equal(vm.runInContext("escHtml('<img src=x>')",context), '&lt;img src=x&gt;');
console.log('PASS: company/state filters, pending capital, totals, timeline, empty state and bank navigation.');
