/**
 * IndusInd Bank Digital Banking Formatting & Normalization Utilities
 * Standardizes currency, account masks, phone/email masks, dates, and title casing across the app.
 */

/**
 * Normalizes any string to Title Case (e.g. "vikash choubey" -> "Vikash Choubey")
 * @param {string} str 
 * @returns {string}
 */
export function toTitleCase(str) {
  if (!str || typeof str !== 'string') return '';
  return str
    .toLowerCase()
    .split(' ')
    .filter(Boolean)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/**
 * Format currency with Indian number grouping (e.g. ₹1,00,000.00)
 * Uses tabular sans-serif digits for clean numerical alignment.
 * @param {number|string} amount
 * @param {object} options { showSign: boolean, decimals: number, hideSymbol: boolean }
 * @returns {string}
 */
export function formatINR(amount, options = {}) {
  const num = typeof amount === 'number' ? amount : parseFloat(amount);
  if (isNaN(num)) return '₹ 0.00';

  const {
    showSign = false,
    decimals = 2,
    hideSymbol = false
  } = options;

  const isNegative = num < 0;
  const absNum = Math.abs(num);

  const formattedNum = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  }).format(absNum);

  const prefix = hideSymbol ? '' : '₹ ';

  if (showSign) {
    if (isNegative) return `-${prefix}${formattedNum}`;
    if (num > 0) return `+${prefix}${formattedNum}`;
    return `${prefix}${formattedNum}`;
  }

  return `${isNegative ? '-' : ''}${prefix}${formattedNum}`;
}

/**
 * Returns structured currency parts to allow separating muted currency symbol
 * from the bold sans-serif tabular amount.
 * @param {number|string} amount 
 * @param {number} decimals 
 * @returns {{ symbol: string, integer: string, decimal: string, formatted: string, isNegative: boolean }}
 */
export function formatCurrencyParts(amount, decimals = 2) {
  const num = typeof amount === 'number' ? amount : parseFloat(amount);
  if (isNaN(num)) {
    return { symbol: '₹', integer: '0', decimal: '.00', formatted: '₹ 0.00', isNegative: false };
  }

  const isNegative = num < 0;
  const absNum = Math.abs(num);

  const formattedStr = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  }).format(absNum);

  const [integerPart, decimalPart] = formattedStr.split('.');

  return {
    symbol: '₹',
    integer: integerPart,
    decimal: decimalPart ? `.${decimalPart}` : '.00',
    formatted: `₹ ${formattedStr}`,
    isNegative
  };
}

/**
 * Mask an account number into standard banking display (e.g. XXXX0300)
 * @param {string} accountNumber
 * @param {boolean} mask
 * @returns {string}
 */
export function formatAccountNumber(accountNumber, mask = true) {
  if (!accountNumber) return 'XXXX0300';
  const clean = String(accountNumber).trim();
  if (!mask) return clean;

  const last4 = clean.slice(-4);
  return `XXXX${last4}`;
}

/**
 * Mask Indian mobile number (e.g. +91 98200 10001 -> +91 ••••• •1001)
 * @param {string} mobileNumber
 * @param {boolean} mask
 * @returns {string}
 */
export function formatMobile(mobileNumber, mask = true) {
  if (!mobileNumber) return '+91 ••••• •1001';
  const digits = String(mobileNumber).replace(/\D/g, '');
  const clean10 = digits.slice(-10);

  if (clean10.length !== 10) return mobileNumber;

  if (!mask) {
    return `+91 ${clean10.slice(0, 5)} ${clean10.slice(5)}`;
  }

  const last4 = clean10.slice(-4);
  return `+91 ••••• •${last4}`;
}

/**
 * Mask email address (e.g. customer1@indusind.bank -> c•••••1@indusind.bank)
 * @param {string} email
 * @param {boolean} mask
 * @returns {string}
 */
export function formatEmail(email, mask = true) {
  if (!email || !email.includes('@')) return email || 'c•••••@indusind.bank';
  if (!mask) return email;

  const [username, domain] = email.split('@');
  if (username.length <= 2) {
    return `${username[0]}•@${domain}`;
  }
  const first = username[0];
  const last = username[username.length - 1];
  return `${first}${'•'.repeat(Math.min(5, username.length - 2))}${last}@${domain}`;
}

/**
 * Format timestamp into standard Indian banking date format
 * @param {string|Date} date
 * @returns {string} e.g. "25 Oct 2026"
 */
export function formatDate(date) {
  if (!date) return 'Recent';
  try {
    const d = new Date(date);
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  } catch {
    return 'Recent';
  }
}

/**
 * Format timestamp into date and time
 * @param {string|Date} date
 * @returns {string} e.g. "25 Oct 2026, 04:30 PM"
 */
export function formatDateTime(date) {
  if (!date) return 'Just now';
  try {
    const d = new Date(date);
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  } catch {
    return 'Just now';
  }
}

/**
 * Time-aware greeting for banking dashboard
 * @returns {string} "Good morning" | "Good afternoon" | "Good evening"
 */
export function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}
