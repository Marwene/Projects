/**
 * TEJ XML Export - Tunisian Tax Format
 * Generates valid XML files for the Tunisian TEJ platform
 */

import { Invoice, Company, Customer } from '@prisma/client';
import { create } from 'xmlbuilder2';

interface TEJExportData {
  invoice: Invoice & {
    company: Company;
    customer: Customer;
    items: Array<{
      description: string;
      quantity: string;
      unitPrice: string;
      totalHT: string;
      tvaPercent: string;
      tvaAmount: string;
    }>;
  };
}

/**
 * Generate TEJ XML for an invoice
 */
export function generateTEJXML(data: TEJExportData): string {
  const { invoice } = data;
  
  const doc = create({ version: '1.0', encoding: 'UTF-8' })
    .ele('FactureElectronique', {
      xmlns: 'http://www.tax.gov.tn/tej/1.0',
      xsi: {
        namespace: 'http://www.w3.org/2001/XMLSchema-instance',
        schemaLocation: 'http://www.tax.gov.tn/tej/1.0 tej.xsd'
      }
    })
    // En-tête
    .ele('EnTete')
      .ele('TypeDocument').txt(invoice.type === 'STANDARD' ? 'FACTURE' : invoice.type).up()
      .ele('NumeroFacture').txt(invoice.number).up()
      .ele('DateFacture').txt(new Date(invoice.date).toISOString().split('T')[0]).up()
      .ele('CodeDevise').txt('TND').up()
      .ele('TauxChange').txt('1.000').up()
    .up()
    
    // Émetteur (Company)
    .ele('Emetteur')
      .ele('RaisonSociale').txt(invoice.company.name).up()
      .ele('MatriculeFiscal').txt(invoice.company.matriculeFiscal || '').up()
      .ele('CodeTVA').txt(invoice.company.codeTVA || '').up()
      .ele('RegistreCommerce').txt(invoice.company.registreCommerce || '').up()
      .ele('Adresse')
        .ele('Ligne1').txt(invoice.company.address || '').up()
        .ele('CodePostal').txt(invoice.company.postalCode || '').up()
        .ele('Ville').txt(invoice.company.city || '').up()
        .ele('Pays').txt('TN').up()
      .up()
      .ele('Contact')
        .ele('Telephone').txt(invoice.company.phone || '').up()
        .ele('Email').txt(invoice.company.email || '').up()
      .up()
    .up()
    
    // Récepteur (Customer)
    .ele('Recepteur')
      .ele('RaisonSociale').txt(invoice.customer.name).up()
      .ele('MatriculeFiscal').txt(invoice.customer.matriculeFiscal || '').up()
      .ele('CodeTVA').txt(invoice.customer.codeTVA || '').up()
      .ele('RegistreCommerce').txt(invoice.customer.registreCommerce || '').up()
      .ele('Adresse')
        .ele('Ligne1').txt(invoice.customer.address || '').up()
        .ele('CodePostal').txt(invoice.customer.postalCode || '').up()
        .ele('Ville').txt(invoice.customer.city || '').up()
        .ele('Pays').txt(invoice.customer.country || 'TN').up()
      .up()
    .up()
    
    // Corps de facture
    .ele('Corps')
      .ele('NombreLignes').txt(invoice.items.length.toString()).up();
  
  // Lignes de facture
  invoice.items.forEach((item, index) => {
    doc.ele('Ligne', { numero: (index + 1).toString() })
      .ele('Designation').txt(item.description).up()
      .ele('Quantite').txt(item.quantity).up()
      .ele('PrixUnitaire').txt(item.unitPrice).up()
      .ele('MontantHT').txt(item.totalHT).up()
      .ele('TauxTVA').txt(item.tvaPercent).up()
      .ele('MontantTVA').txt(item.tvaAmount).up()
      .ele('MontantTTC').txt(
        (parseFloat(item.totalHT) + parseFloat(item.tvaAmount)).toFixed(3)
      ).up()
    .up();
  });
  
  doc.up(); // Fin Corps
  
  // Totaux
  doc.ele('Totaux')
    .ele('TotalHT').txt(invoice.totalHT).up()
    .ele('TotalTVA').txt(invoice.tvaAmount).up()
    .ele('TotalFODEC').txt(invoice.fodecAmount).up()
    .ele('TotalRetenue').txt(invoice.retenueAmount).up()
    .ele('TimbreFiscal').txt(invoice.timbre).up()
    .ele('TotalTTC').txt(invoice.totalTTC).up()
    .ele('NetAPayer').txt(invoice.totalTTC).up()
  .up();
  
  // Pied de page
  doc.ele('PiedPage')
    .ele('ConditionsPaiement').txt(invoice.conditions || 'Comptant').up()
    .ele('Reference').txt(invoice.quoteId || '').up()
  .up();
  
  return doc.end({ prettyPrint: true });
}

/**
 * Generate batch TEJ XML for multiple invoices
 */
export function generateBatchTEJXML(invoices: TEJExportData[]): string {
  const doc = create({ version: '1.0', encoding: 'UTF-8' })
    .ele('LotFactures', {
      xmlns: 'http://www.tax.gov.tn/tej/1.0',
      dateGeneration: new Date().toISOString(),
      nombreFactures: invoices.length.toString()
    });
  
  invoices.forEach((invoiceData) => {
    const invoiceDoc = generateTEJXML(invoiceData);
    doc.raw(invoiceDoc);
  });
  
  return doc.end({ prettyPrint: true });
}

/**
 * Validate TEJ XML structure
 */
export function validateTEJXML(xmlString: string): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  
  try {
    // Basic validation checks
    if (!xmlString.includes('<?xml')) {
      errors.push('Missing XML declaration');
    }
    
    if (!xmlString.includes('FactureElectronique')) {
      errors.push('Missing FactureElectronique root element');
    }
    
    if (!xmlString.includes('Emetteur')) {
      errors.push('Missing Emetteur (issuer) section');
    }
    
    if (!xmlString.includes('Recepteur')) {
      errors.push('Missing Recepteur (receiver) section');
    }
    
    if (!xmlString.includes('Corps')) {
      errors.push('Missing Corps (body) section');
    }
    
    if (!xmlString.includes('Totaux')) {
      errors.push('Missing Totaux (totals) section');
    }
    
    // Check required fields
    const requiredFields = [
      'MatriculeFiscal',
      'NumeroFacture',
      'DateFacture',
      'TotalHT',
      'TotalTVA',
      'TotalTTC'
    ];
    
    requiredFields.forEach(field => {
      if (!xmlString.includes(field)) {
        errors.push(`Missing required field: ${field}`);
      }
    });
    
    return {
      valid: errors.length === 0,
      errors
    };
  } catch (error) {
    errors.push(`XML parsing error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    return { valid: false, errors };
  }
}

export default {
  generateTEJXML,
  generateBatchTEJXML,
  validateTEJXML
};
