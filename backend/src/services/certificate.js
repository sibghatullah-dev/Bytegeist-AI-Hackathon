import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';

const COLORS = {
  primary: '#004ac6',
  secondary: '#712ae2',
  tertiary: '#8e3c00',
  text: '#191c1e',
  muted: '#737686',
  light: '#f7f9fb',
  border: '#c3c6d7',
};

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

function formatDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

function permitTypeLabel(type) {
  return {
    construction: 'Construction Permit',
    event: 'Event Permit',
    business_license: 'Business License Renewal',
  }[type] || type;
}

function streamPDFToBuffer(doc) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    doc.end();
  });
}

export async function generateCertificatePDF(permit) {
  const doc = new PDFDocument({ size: 'A4', margin: 50 });
  const verifyUrl = `${FRONTEND_URL}/verify/permit/${permit.permitId}`;
  const qrPayload = JSON.stringify({
    id: permit.permitId,
    type: permit.type,
    issued: permit.certificate?.issuedAt || new Date().toISOString(),
    expires: permit.certificate?.expiresAt,
    verify: verifyUrl,
  });
  const qrDataUrl = await QRCode.toDataURL(qrPayload, { errorCorrectionLevel: 'M', width: 240, margin: 1 });
  const qrBuffer = Buffer.from(qrDataUrl.split(',')[1], 'base64');

  // Border frame
  doc
    .lineWidth(2)
    .strokeColor(COLORS.primary)
    .rect(30, 30, doc.page.width - 60, doc.page.height - 60)
    .stroke();
  doc
    .lineWidth(0.5)
    .strokeColor(COLORS.border)
    .rect(40, 40, doc.page.width - 80, doc.page.height - 80)
    .stroke();

  // Header bar
  doc.save();
  doc.rect(40, 40, doc.page.width - 80, 70).fill(COLORS.primary);
  doc.fillColor('#ffffff')
    .fontSize(26)
    .font('Helvetica-Bold')
    .text('CIVICCONNECT', 60, 60, { width: doc.page.width - 120, align: 'left' });
  doc.fontSize(11).font('Helvetica').text('Smart City Resident Services Portal', 60, 90);
  doc.fontSize(11).text(`Issued ${formatDate(permit.certificate?.issuedAt || new Date())}`, 60, 90, {
    width: doc.page.width - 120,
    align: 'right',
  });
  doc.restore();

  // Title
  doc.moveDown(2);
  doc.fillColor(COLORS.primary).fontSize(28).font('Helvetica-Bold')
    .text('DIGITAL PERMIT CERTIFICATE', 50, 140, { align: 'center', width: doc.page.width - 100 });
  doc.fillColor(COLORS.muted).fontSize(10).font('Helvetica')
    .text('Officially issued by the Department of Permits & Licensing', { align: 'center', width: doc.page.width - 100 });

  // Permit number panel
  doc.moveDown(2);
  doc.fillColor(COLORS.muted).fontSize(10).font('Helvetica-Bold').text('PERMIT NUMBER', 60, 210);
  doc.fillColor(COLORS.text).fontSize(28).font('Helvetica-Bold').text(permit.permitId, 60, 226);

  doc.fillColor(COLORS.muted).fontSize(10).font('Helvetica-Bold').text('PERMIT TYPE', 60, 275);
  doc.fillColor(COLORS.text).fontSize(16).font('Helvetica').text(permitTypeLabel(permit.type), 60, 290);

  doc.fillColor(COLORS.muted).fontSize(10).font('Helvetica-Bold').text('GRANTED TO', 60, 330);
  doc.fillColor(COLORS.text).fontSize(16).font('Helvetica-Bold').text(
    permit.applicant?.name || permit.formData?.applicant?.name || '—',
    60,
    345
  );
  doc.fontSize(11).font('Helvetica').fillColor(COLORS.muted)
    .text(permit.applicant?.email || permit.formData?.applicant?.email || '', 60, 365);

  // Side-by-side: issued / expires
  doc.fillColor(COLORS.muted).fontSize(10).font('Helvetica-Bold').text('ISSUED', 60, 400);
  doc.fillColor(COLORS.text).fontSize(13).font('Helvetica')
    .text(formatDate(permit.certificate?.issuedAt || new Date()), 60, 415);

  doc.fillColor(COLORS.muted).fontSize(10).font('Helvetica-Bold').text('EXPIRES', 220, 400);
  doc.fillColor(COLORS.text).fontSize(13).font('Helvetica')
    .text(formatDate(permit.certificate?.expiresAt), 220, 415);

  doc.fillColor(COLORS.muted).fontSize(10).font('Helvetica-Bold').text('FEE PAID', 380, 400);
  doc.fillColor(COLORS.text).fontSize(13).font('Helvetica')
    .text(`PKR ${(permit.fee || 0).toLocaleString()}`, 380, 415);

  // Key details from formData
  doc.moveTo(60, 460).lineTo(doc.page.width - 60, 460).strokeColor(COLORS.border).stroke();
  doc.fillColor(COLORS.muted).fontSize(10).font('Helvetica-Bold').text('DETAILS', 60, 470);
  const formEntries = Object.entries(permit.formData || {})
    .filter(([k]) => k !== 'applicant')
    .slice(0, 8);
  let y = 488;
  for (const [k, v] of formEntries) {
    const label = k.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase()).trim();
    doc.fillColor(COLORS.muted).fontSize(9).font('Helvetica').text(label, 60, y, { width: 160, continued: true });
    doc.fillColor(COLORS.text).fontSize(10).font('Helvetica-Bold').text(`  ${String(v).slice(0, 80)}`, { width: 320 });
    y += 16;
    if (y > 600) break;
  }

  // QR code panel (bottom right)
  doc.image(qrBuffer, doc.page.width - 180, 480, { width: 110 });
  doc.fillColor(COLORS.muted).fontSize(9).font('Helvetica-Bold').text('SCAN TO VERIFY', doc.page.width - 180, 595, { width: 110, align: 'center' });
  doc.fontSize(7).fillColor(COLORS.muted).font('Helvetica').text(`${permit.permitId}`, doc.page.width - 180, 608, { width: 110, align: 'center' });

  // Footer
  doc.moveTo(60, doc.page.height - 110).lineTo(doc.page.width - 60, doc.page.height - 110).strokeColor(COLORS.border).stroke();
  doc.fillColor(COLORS.muted).fontSize(8).font('Helvetica')
    .text(
      'This certificate is digitally generated and does not require a physical signature. ' +
      'The QR code links to a public verification record. Any tampering invalidates this certificate.',
      60,
      doc.page.height - 100,
      { width: doc.page.width - 120, align: 'center' }
    );
  doc.fillColor(COLORS.primary).fontSize(10).font('Helvetica-Bold')
    .text('CivicConnect · Smart City Permit Office · AUREX AI 2026', 60, doc.page.height - 70, {
      width: doc.page.width - 120,
      align: 'center',
    });

  return streamPDFToBuffer(doc);
}

export async function generateReceiptPDF(permit) {
  const doc = new PDFDocument({ size: 'A4', margin: 50 });
  const receiptNo = `RCPT-${permit.permitId || 'PENDING'}`;
  const issued = new Date();

  // Header
  doc.fillColor(COLORS.primary).fontSize(22).font('Helvetica-Bold').text('CivicConnect', 50, 50);
  doc.fillColor(COLORS.muted).fontSize(10).font('Helvetica').text('Payment Receipt', 50, 75);
  doc.fillColor(COLORS.muted).fontSize(10).text(`Receipt #: ${receiptNo}`, 0, 50, { align: 'right', width: doc.page.width - 50 });
  doc.text(`Date: ${formatDate(issued)}`, 0, 65, { align: 'right', width: doc.page.width - 50 });

  doc.moveTo(50, 110).lineTo(doc.page.width - 50, 110).strokeColor(COLORS.border).stroke();

  // Applicant
  doc.fillColor(COLORS.muted).fontSize(10).font('Helvetica-Bold').text('BILLED TO', 50, 130);
  doc.fillColor(COLORS.text).fontSize(13).font('Helvetica-Bold')
    .text(permit.applicant?.name || permit.formData?.applicant?.name || '—', 50, 145);
  doc.fontSize(10).font('Helvetica').fillColor(COLORS.muted)
    .text(permit.applicant?.email || permit.formData?.applicant?.email || '', 50, 162);

  // Permit
  doc.fillColor(COLORS.muted).fontSize(10).font('Helvetica-Bold').text('FOR APPLICATION', 320, 130);
  doc.fillColor(COLORS.text).fontSize(13).font('Helvetica-Bold').text(permit.permitId || '—', 320, 145);
  doc.fontSize(10).font('Helvetica').fillColor(COLORS.muted).text(permitTypeLabel(permit.type), 320, 162);

  // Line items
  const tableTop = 220;
  doc.rect(50, tableTop, doc.page.width - 100, 28).fill(COLORS.primary);
  doc.fillColor('#ffffff').fontSize(10).font('Helvetica-Bold')
    .text('DESCRIPTION', 60, tableTop + 9)
    .text('AMOUNT (PKR)', 0, tableTop + 9, { align: 'right', width: doc.page.width - 60 });

  let lineY = tableTop + 40;
  const base = ({ construction: 25000, event: 5000, business_license: 10000 })[permit.type] || 0;
  const computedFee = permit.fee || 0;
  const variable = Math.max(0, computedFee - base);

  doc.fillColor(COLORS.text).fontSize(11).font('Helvetica');
  doc.text(`Base ${permitTypeLabel(permit.type)} fee`, 60, lineY);
  doc.text(base.toLocaleString(), 0, lineY, { align: 'right', width: doc.page.width - 60 });
  lineY += 22;

  if (variable > 0) {
    const detail =
      permit.type === 'construction'
        ? `Variable fee (0.5% of estimated cost PKR ${(permit.formData?.estimatedCost || 0).toLocaleString()})`
        : permit.type === 'event'
        ? `Variable fee (PKR 10 x ${permit.formData?.expectedAttendees || 0} attendees)`
        : 'Variable fee';
    doc.text(detail, 60, lineY, { width: 380 });
    doc.text(variable.toLocaleString(), 0, lineY, { align: 'right', width: doc.page.width - 60 });
    lineY += 22;
  }

  // Total
  doc.moveTo(50, lineY + 8).lineTo(doc.page.width - 50, lineY + 8).strokeColor(COLORS.border).stroke();
  lineY += 20;
  doc.fillColor(COLORS.text).fontSize(13).font('Helvetica-Bold').text('TOTAL', 60, lineY);
  doc.fillColor(COLORS.primary).text(`PKR ${computedFee.toLocaleString()}`, 0, lineY, { align: 'right', width: doc.page.width - 60 });

  // Status stamp
  doc.save();
  doc.rotate(-15, { origin: [doc.page.width - 200, lineY + 80] });
  doc.fillColor('#10b98155').fontSize(48).font('Helvetica-Bold').text('PAID', doc.page.width - 280, lineY + 60);
  doc.restore();

  // Notice
  doc.fillColor(COLORS.muted).fontSize(9).font('Helvetica')
    .text(
      'This is a simulated payment receipt for demonstration. CivicConnect does not yet integrate with a live payment gateway. ' +
      'Please retain this receipt for your records.',
      50,
      doc.page.height - 90,
      { width: doc.page.width - 100, align: 'center' }
    );
  doc.fillColor(COLORS.primary).fontSize(10).font('Helvetica-Bold')
    .text('CivicConnect · AUREX AI 2026', 50, doc.page.height - 60, { width: doc.page.width - 100, align: 'center' });

  return streamPDFToBuffer(doc);
}
