export function formatPaise(paise: number, symbol = '₹'): string {
  const absRupees = Math.abs(Math.round(paise)) / 100;
  const formatted = absRupees.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${symbol}${formatted}`;
}

export function formatSignedPaise(paise: number, symbol = '₹'): string {
  const rounded = Math.round(paise);
  if (rounded === 0) {
    return `${symbol}0.00`;
  }
  const sign = rounded > 0 ? '+' : '-';
  return `${sign}${formatPaise(Math.abs(rounded), symbol)}`;
}

export function formatRelativeDate(isoDate: string, nowMs = Date.now()): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';

  const diffMs = nowMs - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
