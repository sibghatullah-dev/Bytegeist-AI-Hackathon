import Papa from 'papaparse';
import jsPDF from 'jspdf';

export function downloadCSV(rows, filename) {
  if (!rows || rows.length === 0) {
    alert('No data to export.');
    return;
  }
  const csv = Papa.unparse(rows);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadPDF({ title, subtitle, sections, filename }) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 40;
  let y = margin;

  doc.setFillColor(0, 74, 198);
  doc.rect(0, 0, pageWidth, 70, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text(title || 'CivicConnect Analytics', margin, 35);
  if (subtitle) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(subtitle, margin, 55);
  }

  y = 100;

  function newPageIfNeeded(h = 60) {
    if (y + h > pageHeight - margin) {
      doc.addPage();
      y = margin;
    }
  }

  for (const section of sections) {
    newPageIfNeeded(80);
    doc.setTextColor(0, 74, 198);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text(section.title, margin, y);
    y += 20;

    if (section.summary) {
      doc.setTextColor(67, 70, 85);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      const lines = doc.splitTextToSize(section.summary, pageWidth - margin * 2);
      doc.text(lines, margin, y);
      y += lines.length * 14 + 8;
    }

    if (section.rows && section.rows.length > 0) {
      const cols = section.columns || Object.keys(section.rows[0]);
      const colWidth = (pageWidth - margin * 2) / cols.length;

      doc.setFillColor(220, 224, 248);
      doc.rect(margin, y, pageWidth - margin * 2, 22, 'F');
      doc.setTextColor(0, 74, 198);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      cols.forEach((c, i) => doc.text(c.toUpperCase(), margin + 6 + i * colWidth, y + 14));
      y += 22;

      doc.setTextColor(25, 28, 30);
      doc.setFont('helvetica', 'normal');
      for (const row of section.rows) {
        newPageIfNeeded(18);
        cols.forEach((c, i) => {
          const v = row[c];
          const text = v === null || v === undefined ? '—' : String(v);
          doc.text(text.slice(0, 28), margin + 6 + i * colWidth, y + 12);
        });
        y += 18;
      }
      y += 8;
    }
    y += 8;
  }

  doc.setFontSize(8);
  doc.setTextColor(115, 118, 134);
  doc.text(
    `Generated ${new Date().toLocaleString()} · CivicConnect · AUREX AI 2026`,
    margin,
    pageHeight - 20
  );

  doc.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}
