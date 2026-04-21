/**
 * Tunisia SaaS - Financial Calculations Module
 * Uses big.js for precise decimal calculations (no floating point errors)
 */

import Big from 'big.js';

// Tunisian Tax Constants
export const TAX_CONFIG = {
  DEFAULT_TVA: new Big(19),      // Standard TVA rate 19%
  REDUCED_TVA_1: new Big(7),     // Reduced rate 7%
  REDUCED_TVA_2: new Big(13),    // Reduced rate 13%
  FODEC: new Big(1),             // FODEC 1%
  TIMBRE_FISCAL: new Big('0.600'), // Timbre fiscal max
  DEFAULT_RETENUE_SOURCE: new Big(0), // Default retenue à la source
} as const;

/**
 * Calculate HT (Hors Taxe) total
 */
export function calculateHT(quantity: string | number, unitPrice: string | number, discount: string | number = 0): string {
  const qty = new Big(quantity.toString());
  const price = new Big(unitPrice.toString());
  const disc = new Big(discount.toString());
  
  return qty.times(price).times(new Big(1).minus(disc.div(100))).toFixed(3);
}

/**
 * Calculate TVA amount
 */
export function calculateTVA(ht: string, tvaPercent: string | number): string {
  const htAmount = new Big(ht);
  const tvaRate = new Big(tvaPercent.toString());
  
  return htAmount.times(tvaRate).div(100).toFixed(3);
}

/**
 * Calculate FODEC amount (1% of HT)
 */
export function calculateFODEC(ht: string): string {
  const htAmount = new Big(ht);
  return htAmount.times(TAX_CONFIG.FODEC).div(100).toFixed(3);
}

/**
 * Calculate Retenue à la Source
 */
export function calculateRetenueSource(ht: string, percent: string | number): string {
  const htAmount = new Big(ht);
  const rate = new Big(percent.toString());
  return htAmount.times(rate).div(100).toFixed(3);
}

/**
 * Calculate Timbre Fiscal (capped at 0.600 TND)
 */
export function calculateTimbre(totalTTCBeforeTimbre: string): string {
  const total = new Big(totalTTCBeforeTimbre);
  const timbre = total.times(0.001); // 1‰ (per mille)
  
  // Cap at 0.600 TND
  return timbre.gt(TAX_CONFIG.TIMBRE_FISCAL) 
    ? TAX_CONFIG.TIMBRE_FISCAL.toFixed(3)
    : timbre.toFixed(3);
}

/**
 * Complete invoice totals calculation
 */
export interface InvoiceTotals {
  totalHT: string;
  tvaAmount: string;
  fodecAmount: string;
  retenueAmount: string;
  timbre: string;
  totalTTC: string;
  netAPayer: string;
}

export function calculateInvoiceTotals(
  items: Array<{
    totalHT: string;
    tvaPercent: string | number;
  }>,
  retenueSourcePercent: string | number = 0,
  includeTimbre: boolean = true
): InvoiceTotals {
  // Sum all HT
  const totalHT = items.reduce((sum, item) => {
    return new Big(sum).plus(item.totalHT).toString();
  }, '0');
  
  // Calculate TVA
  const tvaAmount = items.reduce((sum, item) => {
    const tva = calculateTVA(item.totalHT, item.tvaPercent);
    return new Big(sum).plus(tva).toString();
  }, '0');
  
  // Calculate FODEC
  const fodecAmount = calculateFODEC(totalHT);
  
  // Calculate subtotal before retenue
  const subtotal = new Big(totalHT).plus(tvaAmount).plus(fodecAmount);
  
  // Calculate Retenue à la source
  const retenueAmount = calculateRetenueSource(subtotal.toString(), retenueSourcePercent);
  
  // Calculate TTC before timbre
  const totalTTCBeforeTimbre = subtotal.minus(retenueAmount);
  
  // Calculate Timbre
  const timbre = includeTimbre ? calculateTimbre(totalTTCBeforeTimbre.toString()) : '0.000';
  
  // Final TTC
  const totalTTC = new Big(totalTTCBeforeTimbre).plus(timbre).toFixed(3);
  
  // Net à payer (after retenue)
  const netAPayer = totalTTC;
  
  return {
    totalHT: new Big(totalHT).toFixed(3),
    tvaAmount: new Big(tvaAmount).toFixed(3),
    fodecAmount: new Big(fodecAmount).toFixed(3),
    retenueAmount: new Big(retenueAmount).toFixed(3),
    timbre: new Big(timbre).toFixed(3),
    totalTTC,
    netAPayer,
  };
}

/**
 * Format amount for display (Tunisian Dinar)
 */
export function formatTND(amount: string | number, showZeros: boolean = true): string {
  const bigAmount = new Big(amount.toString());
  const formatted = bigAmount.toFixed(3);
  
  if (!showZeros) {
    return parseFloat(formatted).toString();
  }
  
  return formatted;
}

/**
 * Convert amount to words (French - Tunisian format)
 */
export function numberToWordsFrench(amount: string): string {
  const units = ['', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf'];
  const teens = ['dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf'];
  const tens = ['', 'dix', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante', 'soixante-dix', 'quatre-vingt', 'quatre-vingt-dix'];
  
  const bigAmount = new Big(amount);
  const [integerPart] = bigAmount.toFixed(3).split('.');
  const num = parseInt(integerPart, 10);
  
  if (num === 0) return 'zéro dinars';
  
  function convertHundreds(n: number): string {
    if (n === 0) return '';
    
    const hundreds = Math.floor(n / 100);
    const remainder = n % 100;
    
    let result = '';
    
    if (hundreds > 0) {
      if (hundreds === 1) {
        result = 'cent';
      } else {
        result = `${units[hundreds]} cent`;
      }
      if (remainder > 0) result += ' ';
    }
    
    if (remainder > 0) {
      if (remainder < 10) {
        result += units[remainder];
      } else if (remainder < 20) {
        result += teens[remainder - 10];
      } else {
        const ten = Math.floor(remainder / 10);
        const unit = remainder % 10;
        
        if (ten === 7 || ten === 9) {
          result += `${tens[ten - 1]}-${teens[unit]}`;
        } else {
          result += tens[ten];
          if (unit > 0) {
            if (ten === 8 && unit === 1) {
              result += '-un';
            } else {
              result += `-${units[unit]}`;
            }
          }
        }
      }
    }
    
    return result;
  }
  
  const thousands = Math.floor(num / 1000);
  const remainder = num % 1000;
  
  let words = '';
  
  if (thousands > 0) {
    if (thousands === 1) {
      words = 'mille';
    } else {
      words = `${convertHundreds(thousands)} mille`;
    }
    if (remainder > 0) words += ' ';
  }
  
  if (remainder > 0) {
    words += convertHundreds(remainder);
  }
  
  return `${words.trim()} dinars`;
}

/**
 * Validate Tunisian Matricule Fiscal format
 */
export function validateMatriculeFiscal(matricule: string): boolean {
  // Format: 1234567/A/2020
  const regex = /^\d{7}\/[A-Z]\/\d{4}$/;
  return regex.test(matricule);
}

/**
 * Validate Tunisian Code TVA format
 */
export function validateCodeTVA(code: string): boolean {
  // Format: A1234567 (letter + 7 digits)
  const regex = /^[A-Z]\d{7}$/;
  return regex.test(code);
}

/**
 * Generate sequential document number
 */
export function generateDocumentNumber(
  prefix: string,
  year: number,
  sequence: number
): string {
  const paddedSeq = sequence.toString().padStart(4, '0');
  return `${prefix}-${year}-${paddedSeq}`;
}

/**
 * Parse document number to extract components
 */
export function parseDocumentNumber(number: string): {
  prefix: string;
  year: number;
  sequence: number;
} | null {
  const match = number.match(/^([A-Z]+)-(\d{4})-(\d+)$/);
  if (!match) return null;
  
  return {
    prefix: match[1],
    year: parseInt(match[2], 10),
    sequence: parseInt(match[3], 10),
  };
}

export default {
  TAX_CONFIG,
  calculateHT,
  calculateTVA,
  calculateFODEC,
  calculateRetenueSource,
  calculateTimbre,
  calculateInvoiceTotals,
  formatTND,
  numberToWordsFrench,
  validateMatriculeFiscal,
  validateCodeTVA,
  generateDocumentNumber,
  parseDocumentNumber,
};
