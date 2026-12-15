export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatCurrency(
  amount: number,
  currency = 'INR',
  showSign = false
): string {
  const abs = Math.abs(amount);
  const locale = currency.toUpperCase() === 'INR' ? 'en-IN' : 'en-US';
  const formatted = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: currency.toUpperCase(),
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(abs);

  if (amount < -0.005) return `-${formatted}`;
  if (showSign && amount > 0.005) return `+${formatted}`;
  return formatted;
}

export function formatINR(amount: number, showSign = false): string {
  return formatCurrency(amount, 'INR', showSign);
}

export function formatShortDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat('en-IN', {
    month: 'short',
    day: 'numeric',
  }).format(date);
}
