export function formatKoboToNaira(kobo: number): string {
  const negative = kobo < 0;
  const abs = Math.abs(Math.trunc(kobo));
  const naira = Math.floor(abs / 100);
  const rem = abs % 100;
  const formattedNaira = naira.toLocaleString('en-NG');
  const sign = negative ? '-' : '';
  if (rem === 0) return `${sign}₦${formattedNaira}`;
  return `${sign}₦${formattedNaira}.${String(rem).padStart(2, '0')}`;
}

export function formatTimestamp(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('en-NG', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
