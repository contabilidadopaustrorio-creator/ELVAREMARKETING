// Los importes del banco se cuentan una sola vez; el desglose solo explica el débito.
function bancoTexto(v){ return String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function bancoFecha(v){ return typeof v === 'number' ? excelDateToStr(v) : cleanStr(v).slice(0,10); }
function bancoCentavos(v){ return Math.round(Number(v || 0)*100); }
function procesarBancos(){
  const name=WB.SheetNames.find(n=>/MOVIMI.*BANCOS/i.test(n));
  sheets.bancos=(name?sheetToJSON(name):[]).map((r,i)=>({
    id:cleanStr(r.ID_MOVIMIENTO),orden:i,fecha:bancoFecha(r.Fecha),
    mes:cleanUp(r.mes || r.MES),tipo:cleanStr(r.Signo).includes('+')?'Cobro':'Pago',
    valor:bancoCentavos(r.Valor),saldo:bancoCentavos(r['Saldo Contable']),
    detalle:cleanStr(r.detalle || r.Detalle || r['Transacción']),transaccion:cleanStr(r['Transacción']),
    mensual:/^PAGOS\s+(ENERO|FEBRERO|MARZO|ABRIL|MAYO|JUNIO|JULIO|AGOSTO|SEPTIEMBRE|OCTUBRE|NOVIEMBRE|DICIEMBRE)\b/i.test(cleanStr(r.detalle))
  })).filter(r=>/^\d{4}-\d{2}-\d{2}$/.test(r.fecha));
  sheets.bancosDetalle=sheetToJSON('DETALLE BANCOS');
}
function bancoPartidas(r){ return sheets.bancosDetalle.filter(d=>cleanStr(d.ID_MOVIMIENTO)===r.id); }
function bancoDiferencia(r){return r.valor-bancoPartidas(r).reduce((s,d)=>s+bancoCentavos(d.VALOR),0);}
function bancoEstado(r){const p=bancoPartidas(r);return !p.length?'Sin desglose':bancoDiferencia(r)===0?'Cuadra':'Por revisar';}
function bancoMoneda(c){ return fmt$(c/100); }
function bancoFuente(path){
  return /^bancos\/respaldos\/[\w.-]+\.jpe?g$/.test(path)?`<a href="${bancoTexto(path)}" target="_blank" rel="noopener">Ver respaldo ↗</a>`:'';
}
function bancoDesglose(r){
  const partidas=bancoPartidas(r),total=partidas.reduce((s,d)=>s+bancoCentavos(d.VALOR),0),diff=r.valor-total;
  if(!partidas.length)return '<p class="banco-nota">No se ha registrado un desglose para este movimiento.</p>';
  const fuentes=[...new Set(partidas.map(d=>cleanStr(d.FUENTE)).filter(Boolean))];
  return `<div class="banco-desglose"><div class="banco-det-cab"><strong>${bancoTexto(r.detalle)}</strong><span>Período del gasto: ${bancoTexto(partidas[0].PERIODO_GASTO)}</span>${fuentes.map(bancoFuente).join(' ')}</div>
    <div class="banco-conciliacion"><span>Débito bancario <b>${bancoMoneda(r.valor)}</b></span><span>Detalle respaldado <b>${bancoMoneda(total)}</b></span><span class="${diff?'banco-alerta':'banco-ok'}">${diff?'Diferencia por revisar':'El detalle cuadra'} <b>${bancoMoneda(diff)}</b></span></div>
    ${diff?`<p class="banco-nota">${diff>0?'Falta respaldo por '+bancoMoneda(diff)+'.':'El detalle supera el débito en '+bancoMoneda(-diff)+'.'} Se conservan los valores de la foto y del banco.</p>`:''}
    <div class="banco-scroll"><table class="banco-partidas"><thead><tr><th>Beneficiario / proveedor</th><th>Concepto</th><th>Documento</th><th>Fecha documento</th><th>Valor</th><th>Observación</th></tr></thead><tbody>
    ${partidas.map(d=>`<tr><td>${bancoTexto(d.BENEFICIARIO || 'No consta en la foto')}<small>${bancoTexto(d.PROVEEDOR)}</small></td><td>${bancoTexto(d.CONCEPTO)}</td><td>${bancoTexto(d.DOCUMENTO || '—')}</td><td>${bancoTexto(bancoFecha(d.FECHA_DOCUMENTO) || '—')}</td><td class="banco-importe">${fmt$(d.VALOR)}</td><td>${bancoTexto(d.OBSERVACION || '—')}</td></tr>`).join('')}</tbody></table></div></div>`;
}
function bancoAbrir(id){
  const movimiento=sheets.bancos.find(r=>r.id===id);
  if(!movimiento)return;
  $('banco-dialog-fecha').textContent=`Débito del ${movimiento.fecha} · ${movimiento.id}`;
  $('banco-dialog-cuerpo').innerHTML=bancoDesglose(movimiento);
  $('banco-dialog').showModal();
}
function renderBancos(f){
  const periodo=sheets.bancos.filter(r=>Number(r.fecha.slice(0,4))===f.año && (f.mes==='TODOS'||r.mes===f.mes));
  const tipo=$('banco-tipo').value,buscar=$('banco-buscar').value.trim().toLocaleLowerCase('es'),estado=$('banco-estado').value;
  const visibles=periodo.filter(r=>(!tipo||r.tipo===tipo)&&(!estado||(estado==='mensual'?r.mensual:estado==='revisar'&&r.mensual&&bancoEstado(r)!=='Cuadra'))&&(!buscar||[r.detalle,r.transaccion,...bancoPartidas(r).flatMap(d=>[d.BENEFICIARIO,d.PROVEEDOR,d.CONCEPTO,d.DOCUMENTO])].join(' ').toLocaleLowerCase('es').includes(buscar)));
  const cobros=visibles.filter(r=>r.tipo==='Cobro').reduce((s,r)=>s+r.valor,0),pagos=visibles.filter(r=>r.tipo==='Pago').reduce((s,r)=>s+r.valor,0);
  // El estado de cuenta conserva su secuencia original, incluso si las horas de intereses vienen desordenadas.
  const cierre=periodo.length?periodo[periodo.length-1]:null;
  $('banco-kpis').innerHTML=[['Cobros',bancoMoneda(cobros),'green','Movimientos filtrados'],['Pagos',bancoMoneda(pagos),'red','Movimientos filtrados'],['Flujo neto',bancoMoneda(cobros-pagos),'','Cobros menos pagos'],['Saldo contable',cierre?bancoMoneda(cierre.saldo):'—','','Último registro del período'],['Pagos mensuales',String(visibles.filter(r=>r.mensual).length),'amber',`${visibles.filter(r=>r.mensual&&bancoEstado(r)!=='Cuadra').length} por revisar`]].map(([label,value,color,sub])=>`<div class="kpi-card ${color}"><div class="kpi-label">${label}</div><div class="kpi-value">${value}</div><div class="kpi-sub">${sub}</div></div>`).join('');
  $('banco-cuenta').textContent=`${visibles.length} de ${periodo.length} movimientos del período. Los desgloses no se suman nuevamente a los pagos.`;
  $('banco-filas').innerHTML=visibles.slice().reverse().map(r=>{
    const p=bancoPartidas(r),status=bancoEstado(r),tiene=r.mensual||p.length;
    return `<tr class="${r.mensual?'banco-mensual':''}"><td>${bancoTexto(r.fecha)}</td><td><span class="banco-pill ${r.tipo==='Cobro'?'banco-ok':'banco-pago'}">${r.tipo}</span></td><td>${bancoTexto(r.detalle)}<small>${bancoTexto(r.transaccion)}</small></td><td class="banco-importe ${r.tipo==='Cobro'?'banco-ok':''}">${r.tipo==='Cobro'?'+':'−'}${bancoMoneda(r.valor)}</td><td class="banco-importe">${bancoMoneda(r.saldo)}</td><td>${tiene?`<button class="banco-ver" data-movimiento="${bancoTexto(r.id)}" onclick="bancoAbrir(this.dataset.movimiento)">${p.length?'Ver desglose · '+p.length+' partidas':'Ver detalle'}</button> <span class="banco-pill ${status==='Cuadra'?'banco-ok':'banco-alerta'}">${status}</span>`:'—'}</td></tr>`;
  }).join('')||'<tr><td colspan="6" class="banco-vacio">No hay movimientos con estos filtros.</td></tr>';
}
