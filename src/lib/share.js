import { addDays, hm, longDate, weekTitle } from './dates.js';
import { services, assigned, allAssigned, supervisionOf, POSTES } from './store.js';
import { season } from './liturgy.js';

const PARISH = 'Paroisse Saint Marc des Toits-Rouges';

async function logoData() {
  try {
    const b = await (await fetch('/logo.png')).blob();
    return await new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); });
  } catch (e) { return null; }
}

/** Tableau de service en PDF, du lundi `from` au jour `to` inclus. */
export async function exportPdf(from, to, title, filename) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape' });
  const logo = await logoData();
  if (logo) doc.addImage(logo, 'PNG', 14, 10, 20, 20);
  doc.setFont('times', 'normal'); doc.setFontSize(18); doc.setTextColor(31, 27, 22);
  doc.text('Tableau de service des servants de messe', 40, 17);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(94, 85, 74);
  doc.text(PARISH, 40, 23);
  doc.text(title, 40, 28);
  const body = [];
  const days = Math.round((to - from) / 864e5);
  for (let i = 0; i <= days; i++) {
    const d = addDays(from, i), sv = services(d);
    if (!sv.length) continue;
    const head = `${longDate(d)}\n${season(d).label}`;
    sv.forEach((s, j) => {
      const row = [hm(s.time), s.label, supervisionOf(s.key).join('\n') || '—', ...(s.pos
        ? POSTES.map((p) => assigned(s.key, p[0]).join('\n') || '—')
        : [{ content: allAssigned(s.key).join(', ') || '—', colSpan: POSTES.length }])];
      if (j === 0) row.unshift({ content: head, rowSpan: sv.length, styles: { fontStyle: 'bold', valign: 'middle' } });
      body.push(row);
    });
  }
  if (!body.length) throw new Error('Aucune messe à exporter sur cette période.');
  autoTable(doc, {
    startY: 34,
    head: [['Jour', 'Heure', 'Messe', 'Supervision', ...POSTES.map((p) => p[1])]],
    body,
    styles: { fontSize: 8, cellPadding: 1.6, lineColor: [225, 219, 210], lineWidth: 0.1, textColor: [31, 27, 22] },
    headStyles: { fillColor: [122, 62, 18], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [250, 249, 247] },
    columnStyles: { 0: { cellWidth: 32 }, 1: { cellWidth: 13 }, 2: { cellWidth: 30 }, 3: { cellWidth: 28 } },
  });
  doc.save(filename);
}

/** Bilan du mois : services assurés, absences et remplacements par servant. */
export async function exportBilan(monthKey, title, rows) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const logo = await logoData();
  if (logo) doc.addImage(logo, 'PNG', 14, 10, 18, 18);
  doc.setFont('times', 'normal'); doc.setFontSize(17); doc.setTextColor(31, 27, 22);
  doc.text('Bilan des servants de messe', 36, 17);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(94, 85, 74);
  doc.text(`${PARISH}, ${title}`, 36, 23);
  doc.text('Services comptés d’après le registre de présence : un absent pointé ne compte pas, son remplaçant compte.', 14, 34);
  if (!rows.length) throw new Error('Aucun service sur ce mois.');
  autoTable(doc, {
    startY: 38,
    head: [['Servant', 'Services assurés', 'Dont remplacements', 'Absences']],
    body: rows.map((r) => [r.n, r.served, r.rep || '—', r.abs || '—']),
    styles: { fontSize: 9, cellPadding: 1.8, lineColor: [225, 219, 210], lineWidth: 0.1, textColor: [31, 27, 22] },
    headStyles: { fillColor: [122, 62, 18], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [250, 249, 247] },
    columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' } },
  });
  doc.save(`bilan-servants-${monthKey}.pdf`);
}

export function whatsappText(ws) {
  let t = `*Programmation des servants, ${PARISH}*\n${weekTitle(ws)}\n`;
  for (let i = 0; i < 7; i++) {
    const d = addDays(ws, i), sv = services(d);
    if (!sv.length) continue;
    t += `\n*${longDate(d)}*\n`;
    sv.forEach((s) => {
      t += `• ${hm(s.time)}, ${s.label}\n`;
      const sup = supervisionOf(s.key);
      if (sup.length) t += `   Supervision : ${sup.join(', ')}\n`;
      if (s.pos) POSTES.forEach((p) => { const a = assigned(s.key, p[0]); if (a.length) t += `   ${p[1]} : ${a.join(', ')}\n`; });
      else t += `   ${allAssigned(s.key).join(', ') || '—'}\n`;
    });
  }
  return t;
}
export const shareWhatsapp = (ws) => window.open('https://wa.me/?text=' + encodeURIComponent(whatsappText(ws)), '_blank', 'noopener');
