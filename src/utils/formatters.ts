import type { CompanyAllocation } from '../types';

const BULAN_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export function formatRupiah(value: number, withPrefix = false): string {
  const rounded = Math.round(value || 0);
  const formatted = new Intl.NumberFormat('id-ID').format(rounded);
  return withPrefix ? `Rp ${formatted}` : formatted;
}

export function formatPersen(value: number): string {
  const num = Number(value || 0);
  const hasDecimals = Math.abs(num - Math.round(num)) > 0.001;
  return (
    num.toLocaleString('id-ID', {
      minimumFractionDigits: hasDecimals ? 2 : 1,
      maximumFractionDigits: 2,
    }) + '%'
  );
}

export function formatPersenPlain(value: number): string {
  const num = Number(value || 0);
  const hasDecimals = Math.abs(num - Math.round(num)) > 0.001;
  return num.toLocaleString('id-ID', {
    minimumFractionDigits: hasDecimals ? 2 : 1,
    maximumFractionDigits: 2,
  });
}

export function formatTanggalIndo(dateStr: string, separator: ' ' | '-' = ' '): string {
  if (!dateStr) return '-';
  // Handle YYYY-MM-DD
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const monthIdx = Number(isoMatch[2]) - 1;
    const day = Number(isoMatch[3]);
    const monthName = BULAN_ID[monthIdx] ?? '';
    return `${day}${separator}${monthName}${separator}${year}`;
  }
  return dateStr;
}

export function getYearFromDate(dateStr: string): number {
  const isoMatch = /^(\d{4})-/.exec(dateStr.trim());
  if (isoMatch) return Number(isoMatch[1]);
  const fourDigit = /(\d{4})/.exec(dateStr);
  if (fourDigit) return Number(fourDigit[1]);
  return new Date().getFullYear();
}

export function generateNoMemo(kode: string, seq: number, tahun: number): string {
  const padded = String(seq).padStart(3, '0');
  return `${padded}/P/${kode}-CAB/${tahun}`;
}

/**
 * Splits `total` proportionally across `allocations` using integer rounding
 * while ensuring the sum of nominal shares matches `total` exactly.
 */
export function calculateAllocationNominals(
  total: number,
  allocations: CompanyAllocation[]
): { perusahaan: string; persentase: number; nominal: number }[] {
  const cleanTotal = Math.round(total || 0);
  if (!allocations.length) return [];

  const totalPct = allocations.reduce((acc, a) => acc + (Number(a.persentase) || 0), 0);
  if (totalPct <= 0) {
    return allocations.map((a) => ({
      perusahaan: a.perusahaan,
      persentase: a.persentase,
      nominal: 0,
    }));
  }

  const rawShares = allocations.map((a) => {
    const exact = (cleanTotal * (Number(a.persentase) || 0)) / totalPct;
    return {
      perusahaan: a.perusahaan,
      persentase: Number(a.persentase) || 0,
      floorVal: Math.floor(exact),
      fraction: exact - Math.floor(exact),
    };
  });

  const floorSum = rawShares.reduce((acc, r) => acc + r.floorVal, 0);
  let remainder = cleanTotal - floorSum;

  // Distribute remaining rupiah to items with the largest fractional parts
  const sortedIndices = rawShares
    .map((item, idx) => ({ idx, fraction: item.fraction }))
    .sort((a, b) => b.fraction - a.fraction);

  const nominals = rawShares.map((r) => r.floorVal);
  let cursor = 0;
  while (remainder > 0 && sortedIndices.length > 0) {
    const targetIdx = sortedIndices[cursor % sortedIndices.length].idx;
    nominals[targetIdx] += 1;
    remainder -= 1;
    cursor += 1;
  }

  return rawShares.map((r, i) => ({
    perusahaan: r.perusahaan,
    persentase: r.persentase,
    nominal: nominals[i],
  }));
}

function terbilangCore(n: number): string {
  const satuan = [
    '',
    'Satu',
    'Dua',
    'Tiga',
    'Empat',
    'Lima',
    'Enam',
    'Tujuh',
    'Delapan',
    'Sembilan',
    'Sepuluh',
    'Sebelas',
  ];

  const num = Math.floor(Math.abs(n));
  if (num < 12) return satuan[num];
  if (num < 20) return `${terbilangCore(num - 10)} Belas`;
  if (num < 100) {
    const puluh = Math.floor(num / 10);
    const sisa = num % 10;
    return `${terbilangCore(puluh)} Puluh${sisa > 0 ? ' ' + terbilangCore(sisa) : ''}`;
  }
  if (num < 200) {
    const sisa = num - 100;
    return `Seratus${sisa > 0 ? ' ' + terbilangCore(sisa) : ''}`;
  }
  if (num < 1000) {
    const ratus = Math.floor(num / 100);
    const sisa = num % 100;
    return `${terbilangCore(ratus)} Ratus${sisa > 0 ? ' ' + terbilangCore(sisa) : ''}`;
  }
  if (num < 2000) {
    const sisa = num - 1000;
    return `Seribu${sisa > 0 ? ' ' + terbilangCore(sisa) : ''}`;
  }
  if (num < 1_000_000) {
    const ribu = Math.floor(num / 1000);
    const sisa = num % 1000;
    return `${terbilangCore(ribu)} Ribu${sisa > 0 ? ' ' + terbilangCore(sisa) : ''}`;
  }
  if (num < 1_000_000_000) {
    const juta = Math.floor(num / 1_000_000);
    const sisa = num % 1_000_000;
    return `${terbilangCore(juta)} Juta${sisa > 0 ? ' ' + terbilangCore(sisa) : ''}`;
  }
  if (num < 1_000_000_000_000) {
    const milyar = Math.floor(num / 1_000_000_000);
    const sisa = num % 1_000_000_000;
    return `${terbilangCore(milyar)} Miliar${sisa > 0 ? ' ' + terbilangCore(sisa) : ''}`;
  }
  const triliun = Math.floor(num / 1_000_000_000_000);
  const sisa = num % 1_000_000_000_000;
  return `${terbilangCore(triliun)} Triliun${sisa > 0 ? ' ' + terbilangCore(sisa) : ''}`;
}

export function terbilang(n: number): string {
  const rounded = Math.round(n || 0);
  if (rounded <= 0) return 'Nol Rupiah';
  return `${terbilangCore(rounded).replace(/\s+/g, ' ').trim()} Rupiah`;
}

export function exportToCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escape = (cell: string | number) => {
    const str = String(cell ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent = [
    headers.map(escape).join(','),
    ...rows.map((r) => r.map(escape).join(',')),
  ].join('\n');

  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
