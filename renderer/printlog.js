// ================= PRINT A LOG: Scheduler › History › Print… (the page itself: log-print.js) =================
'use strict';

var prHead = null;                                   // { name, logo } at the top of the page
const prDays = () => {
  const d = new Date(), k = (x) => ymdOf(x), back = (n) => { const x = new Date(d); x.setDate(x.getDate() - n); return x; };
  return { today: [k(d), k(d)], yesterday: [k(back(1)), k(back(1))], week: [k(back((d.getDay() + 6) % 7)), k(d)], month: [k(new Date(d.getFullYear(), d.getMonth(), 1)), k(d)],
    last: [k(new Date(d.getFullYear(), d.getMonth() - 1, 1)), k(new Date(d.getFullYear(), d.getMonth(), 0))] };
};
function prShow() {
  const w = $('#prWhen').value, own = w === 'own', r = prDays()[w];
  if (r) { $('#prFrom').value = r[0]; $('#prTo').value = r[1]; }
  $('#prFrom').disabled = $('#prTo').disabled = !own;
  $('#prPlayBox').hidden = $('#prKind').value !== 'play';
  const img = $('#prLogo'); img.hidden = !prHead.logo; if (prHead.logo) img.src = prHead.logo; else img.removeAttribute('src');
  $('#prLogoNo').hidden = !!prHead.logo; $('#prLogoOff').hidden = !prHead.logo;
}
async function openPrint() {
  prHead = await api.print.head().catch(() => ({ name: '', logo: '' }));
  $('#prKind').value = logKind; $('#prName').value = prHead.name || ''; $('#prSay').hidden = true;
  if (!$('#prWhen').value) $('#prWhen').value = 'today';
  prShow(); openModal('#printModal');
}
const prClose = () => { $('#printModal').hidden = true; };        // (back to the log, which is still open under it)
async function prGo(how) {
  const say = (t) => { $('#prSay').textContent = t; $('#prSay').hidden = !t; };
  let from = $('#prFrom').value, to = $('#prTo').value;
  if (!from || !to) { say('Choose both days.'); return; }
  if (from > to) [from, to] = [to, from];
  const b = [$('#prPdf'), $('#prPrint')]; b.forEach(x => { x.disabled = true; }); say(how === 'pdf' ? '' : 'Getting the pages ready…');
  const r = await api.print.log({ kind: $('#prKind').value, from, to, songs: $('#prSongs').checked, totals: $('#prTotals').checked, how }).catch(e => ({ error: String(e?.message || e) }));
  b.forEach(x => { x.disabled = false; });
  say(r && r.error ? r.error : '');
  if (r && r.ok) { prClose(); toast(how === 'pdf' ? 'Saved as a PDF' : 'Sent to the printer'); }
}
$('#printBtn').onclick = openPrint;
$('#prX').onclick = $('#prCancel').onclick = prClose;
$('#printModal').addEventListener('click', (e) => { if (e.target === $('#printModal')) { e.stopImmediatePropagation(); prClose(); } }, true);
$('#prWhen').onchange = $('#prKind').onchange = prShow;
$('#prName').addEventListener('change', () => { prHead.name = $('#prName').value.trim(); api.print.setName(prHead.name); });
$('#prLogoPick').onclick = async () => {
  const r = await api.print.logo(true).catch(() => null);
  if (r && r.error) { $('#prSay').textContent = r.error; $('#prSay').hidden = false; } else if (r && r.logo) { prHead.logo = r.logo; $('#prSay').hidden = true; prShow(); }
};
$('#prLogoOff').onclick = async () => { await api.print.logo(false).catch(() => {}); prHead.logo = ''; prShow(); };
$('#prPdf').onclick = () => prGo('pdf');
$('#prPrint').onclick = () => prGo('print');
