/**
 * PDF Generation for Tunisian Invoices, Quotes, and Delivery Notes
 * Generates A4 and POS (80mm) formats with QR codes
 */

import QRCode from 'qrcode';

interface InvoicePDFData {
  type: 'INVOICE' | 'QUOTE' | 'DELIVERY';
  number: string;
  date: Date;
  company: {
    name: string;
    address?: string | null;
    city?: string | null;
    postalCode?: string | null;
    phone?: string | null;
    email?: string | null;
    matriculeFiscal?: string | null;
    registreCommerce?: string | null;
    codeTVA?: string | null;
    logo?: string | null;
    signature?: string | null;
    cachet?: string | null;
  };
  customer: {
    name: string;
    type: string;
    address?: string | null;
    city?: string | null;
    postalCode?: string | null;
    phone?: string | null;
    email?: string | null;
    matriculeFiscal?: string | null;
    registreCommerce?: string | null;
    codeTVA?: string | null;
  };
  items: Array<{
    position: number;
    description: string;
    quantity: string;
    unitPrice: string;
    discount: string;
    tvaPercent: string;
    totalHT: string;
    tvaAmount: string;
    totalTTC: string;
  }>;
  totals: {
    totalHT: string;
    tvaAmount: string;
    fodecAmount: string;
    retenueAmount: string;
    timbre: string;
    totalTTC: string;
  };
  notes?: string | null;
  conditions?: string | null;
  quoteNumber?: string | null;
  blNumber?: string | null;
}

export async function generateInvoiceQRCode(data: {
  number: string;
  date: string;
  totalTTC: string;
  matriculeFiscal: string;
}): Promise<string> {
  // Tunisian invoice QR code format
  const qrData = JSON.stringify({
    mf: data.matriculeFiscal,
    num: data.number,
    date: data.date,
    ttc: data.totalTTC,
  });
  
  return await QRCode.toDataURL(qrData, {
    width: 150,
    margin: 2,
    errorCorrectionLevel: 'M',
  });
}

export function generateInvoiceHTML(data: InvoicePDFData, format: 'A4' | 'POS' = 'A4'): string {
  const isPOS = format === 'POS';
  
  const titleMap = {
    INVOICE: 'FACTURE',
    QUOTE: 'DEVIS',
    DELIVERY: 'BON DE LIVRAISON',
  };

  const html = `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <title>${titleMap[data.type]} ${data.number}</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    
    body {
      font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
      font-size: ${isPOS ? '10px' : '11px'};
      line-height: 1.4;
      color: #333;
      ${isPOS ? 'width: 80mm;' : ''}
    }
    
    .container {
      padding: ${isPOS ? '10px' : '20px'};
    }
    
    .header {
      display: flex;
      justify-content: space-between;
      margin-bottom: ${isPOS ? '15px' : '25px'};
      border-bottom: 2px solid #333;
      padding-bottom: ${isPOS ? '10px' : '15px'};
    }
    
    .company-info h1 {
      font-size: ${isPOS ? '16px' : '20px'};
      font-weight: bold;
      margin-bottom: 5px;
    }
    
    .company-info p {
      margin: 2px 0;
      font-size: ${isPOS ? '9px' : '10px'};
    }
    
    .document-info {
      text-align: right;
    }
    
    .document-info h2 {
      font-size: ${isPOS ? '14px' : '18px'};
      font-weight: bold;
      margin-bottom: 5px;
    }
    
    .document-info p {
      margin: 2px 0;
    }
    
    .parties {
      display: flex;
      justify-content: space-between;
      margin-bottom: ${isPOS ? '15px' : '20px'};
    }
    
    .party {
      flex: 1;
      padding: ${isPOS ? '8px' : '12px'};
      border: 1px solid #ddd;
      border-radius: 4px;
    }
    
    .party-title {
      font-weight: bold;
      margin-bottom: 5px;
      font-size: ${isPOS ? '10px' : '11px'};
    }
    
    .party p {
      margin: 2px 0;
      font-size: ${isPOS ? '9px' : '10px'};
    }
    
    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: ${isPOS ? '15px' : '20px'};
    }
    
    th, td {
      padding: ${isPOS ? '6px 4px' : '8px'};
      text-align: left;
      border-bottom: 1px solid #ddd;
    }
    
    th {
      background-color: #f5f5f5;
      font-weight: bold;
      font-size: ${isPOS ? '9px' : '10px'};
    }
    
    td {
      font-size: ${isPOS ? '9px' : '10px'};
    }
    
    .text-right {
      text-align: right;
    }
    
    .text-center {
      text-align: center;
    }
    
    .totals {
      margin-left: auto;
      width: ${isPOS ? '60%' : '40%'};
    }
    
    .total-row {
      display: flex;
      justify-content: space-between;
      padding: ${isPOS ? '4px 8px' : '6px 12px'};
      border-bottom: 1px solid #ddd;
    }
    
    .total-row.final {
      border-top: 2px solid #333;
      border-bottom: none;
      font-weight: bold;
      font-size: ${isPOS ? '11px' : '13px'};
      background-color: #f5f5f5;
    }
    
    .footer {
      margin-top: ${isPOS ? '15px' : '25px'};
      padding-top: ${isPOS ? '10px' : '15px'};
      border-top: 1px solid #ddd;
    }
    
    .notes {
      margin-bottom: ${isPOS ? '10px' : '15px'};
    }
    
    .notes-title {
      font-weight: bold;
      margin-bottom: 5px;
    }
    
    .signature-section {
      display: flex;
      justify-content: space-between;
      margin-top: ${isPOS ? '20px' : '30px'};
      page-break-inside: avoid;
    }
    
    .signature-box {
      width: 45%;
      min-height: ${isPOS ? '80px' : '120px'};
      border: 1px solid #ddd;
      padding: ${isPOS ? '8px' : '12px'};
      border-radius: 4px;
    }
    
    .signature-title {
      font-weight: bold;
      margin-bottom: 5px;
      text-align: center;
    }
    
    .qr-code {
      text-align: center;
      margin-top: ${isPOS ? '10px' : '20px'};
    }
    
    .legal-info {
      font-size: ${isPOS ? '7px' : '8px'};
      color: #666;
      margin-top: ${isPOS ? '10px' : '15px'};
      text-align: center;
    }
    
    @media print {
      body {
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
      
      @page {
        margin: ${isPOS ? '0' : '10mm'};
        ${!isPOS ? 'size: A4;' : ''}
      }
    }
  </style>
</head>
<body>
  <div class="container">
    <!-- Header -->
    <div class="header">
      <div class="company-info">
        <h1>${data.company.name}</h1>
        ${data.company.address ? `<p>${data.company.address}</p>` : ''}
        ${data.company.postalCode && data.company.city ? `<p>${data.company.postalCode} ${data.company.city}</p>` : ''}
        ${data.company.phone ? `<p>Tél: ${data.company.phone}</p>` : ''}
        ${data.company.email ? `<p>Email: ${data.company.email}</p>` : ''}
        ${data.company.matriculeFiscal ? `<p>M.F: ${data.company.matriculeFiscal}</p>` : ''}
        ${data.company.registreCommerce ? `<p>R.C: ${data.company.registreCommerce}</p>` : ''}
        ${data.company.codeTVA ? `<p>Code TVA: ${data.company.codeTVA}</p>` : ''}
      </div>
      <div class="document-info">
        <h2>${titleMap[data.type]}</h2>
        <p><strong>N°:</strong> ${data.number}</p>
        <p><strong>Date:</strong> ${new Date(data.date).toLocaleDateString('fr-TN')}</p>
        ${data.quoteNumber ? `<p><strong>Réf Devis:</strong> ${data.quoteNumber}</p>` : ''}
        ${data.blNumber ? `<p><strong>Réf BL:</strong> ${data.blNumber}</p>` : ''}
      </div>
    </div>
    
    <!-- Parties -->
    <div class="parties">
      <div class="party">
        <div class="party-title">ÉMETTEUR</div>
        <p><strong>${data.company.name}</strong></p>
        ${data.company.address ? `<p>${data.company.address}</p>` : ''}
        ${data.company.matriculeFiscal ? `<p>M.F: ${data.company.matriculeFiscal}</p>` : ''}
      </div>
      <div class="party">
        <div class="party-title">CLIENT</div>
        <p><strong>${data.customer.name}</strong></p>
        ${data.customer.address ? `<p>${data.customer.address}</p>` : ''}
        ${data.customer.postalCode && data.customer.city ? `<p>${data.customer.postalCode} ${data.customer.city}</p>` : ''}
        ${data.customer.matriculeFiscal ? `<p>M.F: ${data.customer.matriculeFiscal}</p>` : ''}
        ${data.customer.codeTVA ? `<p>Code TVA: ${data.customer.codeTVA}</p>` : ''}
      </div>
    </div>
    
    <!-- Items Table -->
    <table>
      <thead>
        <tr>
          <th style="width: ${isPOS ? '30px' : '40px'};">#</th>
          <th>Désignation</th>
          <th class="text-center" style="width: ${isPOS ? '40px' : '50px'};">Qté</th>
          ${!isPOS ? '<th class="text-center">P.U</th>' : ''}
          <th class="text-right" style="width: ${isPOS ? '50px' : '70px'};">Total HT</th>
        </tr>
      </thead>
      <tbody>
        ${data.items.map(item => `
          <tr>
            <td>${item.position + 1}</td>
            <td>${item.description}</td>
            <td class="text-center">${parseFloat(item.quantity).toFixed(3)}</td>
            ${!isPOS ? `<td class="text-center">${parseFloat(item.unitPrice).toFixed(3)} DT</td>` : ''}
            <td class="text-right">${parseFloat(item.totalHT).toFixed(3)} DT</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
    
    <!-- Totals -->
    <div class="totals">
      <div class="total-row">
        <span>Total HT</span>
        <span>${parseFloat(data.totals.totalHT).toFixed(3)} DT</span>
      </div>
      ${data.type !== 'DELIVERY' ? `
        <div class="total-row">
          <span>TVA (${data.items[0]?.tvaPercent || 19}%)</span>
          <span>${parseFloat(data.totals.tvaAmount).toFixed(3)} DT</span>
        </div>
        <div class="total-row">
          <span>FODEC (1%)</span>
          <span>${parseFloat(data.totals.fodecAmount).toFixed(3)} DT</span>
        </div>
        ${parseFloat(data.totals.retenueAmount) > 0 ? `
          <div class="total-row">
            <span>Retenue à la source</span>
            <span>-${parseFloat(data.totals.retenueAmount).toFixed(3)} DT</span>
          </div>
        ` : ''}
        <div class="total-row">
          <span>Timbre fiscal</span>
          <span>${parseFloat(data.totals.timbre).toFixed(3)} DT</span>
        </div>
      ` : ''}
      <div class="total-row final">
        <span>Net à payer</span>
        <span>${parseFloat(data.totals.totalTTC).toFixed(3)} DT</span>
      </div>
    </div>
    
    <!-- Footer -->
    ${data.notes ? `
      <div class="footer">
        <div class="notes">
          <div class="notes-title">Notes:</div>
          <p>${data.notes}</p>
        </div>
      </div>
    ` : ''}
    
    ${data.conditions ? `
      <div class="footer">
        <div class="notes">
          <div class="notes-title">Conditions:</div>
          <p>${data.conditions}</p>
        </div>
      </div>
    ` : ''}
    
    <!-- Signature Section (A4 only) -->
    ${!isPOS && data.type !== 'QUOTE' ? `
      <div class="signature-section">
        <div class="signature-box">
          <div class="signature-title">Cachet et Signature</div>
        </div>
        <div class="signature-box">
          <div class="signature-title">Bon pour accord</div>
          <div style="margin-top: 40px;">Le ${new Date().toLocaleDateString('fr-TN')}</div>
        </div>
      </div>
    ` : ''}
    
    <!-- Legal Info -->
    <div class="legal-info">
      ${data.type === 'INVOICE' ? 'Document généré électroniquement - Conservez une copie de cette facture' : ''}
    </div>
  </div>
</body>
</html>
  `;

  return html;
}

export function generatePOSReceipt(data: InvoicePDFData): string {
  return generateInvoiceHTML(data, 'POS');
}

export default {
  generateInvoiceQRCode,
  generateInvoiceHTML,
  generatePOSReceipt,
};
