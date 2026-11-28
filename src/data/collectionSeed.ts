import type { CollectionCompany, CollectionDatabase, CollectionEntryRow } from '../types';

function makePairEntries(
  kode: string,
  target: number,
  pct14: number,
  pct26: number
): Record<string, CollectionEntryRow[]> {
  return {
    '2026-11': [
      {
        id: `col-${kode}-14`,
        tgl: '2026-11-14',
        target,
        realisasi: Math.round((target * pct14) / 100),
      },
      {
        id: `col-${kode}-26`,
        tgl: '2026-11-26',
        target,
        realisasi: Math.round((target * pct26) / 100),
      },
    ],
  };
}

const KKN_NOV_ROWS: CollectionEntryRow[] = [
  { id: 'kkn-07', tgl: '2026-11-07', target: 2522658749, realisasi: 1173782101 },
  { id: 'kkn-10', tgl: '2026-11-10', target: 2522658749, realisasi: 1721824312 },
  { id: 'kkn-12', tgl: '2026-11-12', target: 2522658749, realisasi: 2204596672 },
  { id: 'kkn-14', tgl: '2026-11-14', target: 2522658749, realisasi: 2342992713 },
  { id: 'kkn-17', tgl: '2026-11-17', target: 2522658749, realisasi: 2843096985 },
  { id: 'kkn-19', tgl: '2026-11-19', target: 2522658749, realisasi: 3165227154 },
  { id: 'kkn-21', tgl: '2026-11-21', target: 2522658749, realisasi: 3165227154 },
  { id: 'kkn-24', tgl: '2026-11-24', target: 2522658749, realisasi: 3763858485 },
  { id: 'kkn-26', tgl: '2026-11-26', target: 2522658749, realisasi: 4108004494 },
];

const HUT_DS_NOV_ROWS: CollectionEntryRow[] = [
  { id: 'hut-ds-07', tgl: '2026-11-07', target: 718605366, realisasi: 105918545 },
  { id: 'hut-ds-10', tgl: '2026-11-10', target: 718605366, realisasi: 118097495 },
  { id: 'hut-ds-12', tgl: '2026-11-12', target: 718605366, realisasi: 123345495 },
  { id: 'hut-ds-14', tgl: '2026-11-14', target: 718605366, realisasi: 169469938 },
  { id: 'hut-ds-17', tgl: '2026-11-17', target: 718605366, realisasi: 196188266 },
  { id: 'hut-ds-19', tgl: '2026-11-19', target: 718605366, realisasi: 208857452 },
  { id: 'hut-ds-24', tgl: '2026-11-24', target: 718605366, realisasi: 310704160 },
  { id: 'hut-ds-26', tgl: '2026-11-26', target: 718605366, realisasi: 357692187 },
];

const HUT_DIST_NOV_ROWS: CollectionEntryRow[] = [
  { id: 'hut-dist-07', tgl: '2026-11-07', target: 875616588, realisasi: 80925362 },
  { id: 'hut-dist-10', tgl: '2026-11-10', target: 875616588, realisasi: 80925362 },
  { id: 'hut-dist-12', tgl: '2026-11-12', target: 875616588, realisasi: 226421793 },
  { id: 'hut-dist-14', tgl: '2026-11-14', target: 875616588, realisasi: 335435230 },
  { id: 'hut-dist-17', tgl: '2026-11-17', target: 875616588, realisasi: 445741187 },
  { id: 'hut-dist-19', tgl: '2026-11-19', target: 875616588, realisasi: 587737752 },
  { id: 'hut-dist-24', tgl: '2026-11-24', target: 875616588, realisasi: 691198169 },
  { id: 'hut-dist-26', tgl: '2026-11-26', target: 875616588, realisasi: 691198169 },
];

const SEED_COMPANIES: CollectionCompany[] = [
  // Distributor & Online + Distributor
  {
    id: 'cc-dgu',
    kode: 'DGU',
    nama: 'PT. Dialogue Garmindo Utama',
    hasDualSegment: false,
    categories: [
      { category: 'distributor-online', source: 'main' },
      { category: 'distributor', source: 'main' },
    ],
    entriesByMonth: makePairEntries('dgu', 2850000000, 28.18, 56.81),
  },
  {
    id: 'cc-bcl',
    kode: 'BCL',
    nama: 'CV. Bangun Citra Lestari',
    hasDualSegment: false,
    categories: [
      { category: 'distributor-online', source: 'main' },
      { category: 'distributor', source: 'main' },
    ],
    entriesByMonth: makePairEntries('bcl', 2400000000, 35.33, 67.73),
  },
  {
    id: 'cc-raj',
    kode: 'RAJ',
    nama: 'PT. Rabat Abadi Jaya',
    hasDualSegment: false,
    categories: [
      { category: 'distributor-online', source: 'main' },
      { category: 'distributor', source: 'main' },
    ],
    entriesByMonth: makePairEntries('raj', 2100000000, 29.04, 66.59),
  },
  {
    id: 'cc-prs',
    kode: 'PRS',
    nama: 'PT. Putera Raja Sejahtera',
    hasDualSegment: false,
    categories: [
      { category: 'distributor-online', source: 'main' },
      { category: 'distributor', source: 'main' },
    ],
    entriesByMonth: makePairEntries('prs', 1950000000, 24.18, 64.42),
  },
  {
    id: 'cc-pka',
    kode: 'PKA',
    nama: 'PT. PKA Nusantara',
    hasDualSegment: false,
    categories: [
      { category: 'distributor-online', source: 'main' },
      { category: 'distributor', source: 'main' },
    ],
    entriesByMonth: makePairEntries('pka', 1500000000, 18.02, 42.37),
  },
  {
    id: 'cc-dpp',
    kode: 'DPP',
    nama: 'CV. Dialogue Putra Prima',
    hasDualSegment: false,
    categories: [
      { category: 'distributor-online', source: 'main' },
      { category: 'distributor', source: 'main' },
    ],
    entriesByMonth: makePairEntries('dpp', 1650000000, 19.44, 52.97),
  },
  {
    id: 'cc-mk',
    kode: 'MK',
    nama: 'CV. Muara Kasih',
    hasDualSegment: false,
    categories: [
      { category: 'distributor-online', source: 'main' },
      { category: 'distributor', source: 'main' },
    ],
    entriesByMonth: makePairEntries('mk', 1200000000, 23.02, 50.64),
  },
  {
    id: 'cc-sab',
    kode: 'SAB',
    nama: 'CV. Sinar Anak Bangsa',
    hasDualSegment: false,
    categories: [{ category: 'distributor-online', source: 'main' }],
    entriesByMonth: makePairEntries('sab', 1800000000, 70.17, 89.94),
  },
  {
    id: 'cc-kab',
    kode: 'KAB',
    nama: 'CV. Karya Anak Bangsa',
    hasDualSegment: false,
    categories: [{ category: 'distributor-online', source: 'main' }],
    entriesByMonth: makePairEntries('kab', 1750000000, 67.82, 83.34),
  },

  // Pabrikan (+ Distributor overlap where applicable)
  {
    id: 'cc-bln',
    kode: 'BLN',
    nama: 'PT. Bahtera Laju Nusantara',
    hasDualSegment: false,
    categories: [
      { category: 'pabrikan', source: 'main' },
      { category: 'distributor', source: 'main' },
    ],
    entriesByMonth: {
      '2026-11': [
        { id: 'col-bln-14', tgl: '2026-11-14', target: 1900000000, realisasi: Math.round(1900000000 * 0.3097) },
        { id: 'col-bln-26', tgl: '2026-11-26', target: 1900000000, realisasi: Math.round(1900000000 * 0.6203) },
      ],
    },
  },
  {
    id: 'cc-dsg',
    kode: 'DSG',
    nama: 'PT. DSG Tekstil',
    hasDualSegment: false,
    categories: [{ category: 'pabrikan', source: 'main' }],
    entriesByMonth: makePairEntries('dsg', 1350000000, 31.6, 48.57),
  },
  {
    id: 'cc-trn',
    kode: 'TRN',
    nama: 'PT. Tirai Pelangi Nusantara',
    hasDualSegment: false,
    categories: [
      { category: 'pabrikan', source: 'main' },
      { category: 'distributor', source: 'main' },
    ],
    entriesByMonth: makePairEntries('trn', 1450000000, 22.7, 44.1),
  },
  {
    id: 'cc-kkn',
    kode: 'KKN',
    nama: 'CV. Karya Kreasi Nusantara',
    hasDualSegment: false,
    categories: [{ category: 'pabrikan', source: 'main' }],
    entriesByMonth: {
      '2026-11': KKN_NOV_ROWS,
    },
  },
  {
    id: 'cc-hut',
    kode: 'HUT',
    nama: 'PT. Harmoni Utama Tekstil',
    hasDualSegment: true,
    categories: [
      { category: 'pabrikan', source: 'main' }, // ALL = DS + Distributor
      { category: 'distributor', source: 'ds', displayCode: 'DS-HUT' },
    ],
    entriesByMonth: {},
    dsEntriesByMonth: { '2026-11': HUT_DS_NOV_ROWS },
    distEntriesByMonth: { '2026-11': HUT_DIST_NOV_ROWS },
  },
  {
    id: 'cc-tpn',
    kode: 'TPN',
    nama: 'PT. Tri Putra Nusantara',
    hasDualSegment: true,
    categories: [
      { category: 'pabrikan', source: 'main' }, // ALL = DS + Distributor
      { category: 'distributor', source: 'ds', displayCode: 'DS-TPN' },
    ],
    entriesByMonth: {},
    dsEntriesByMonth: {
      '2026-11': [
        { id: 'tpn-ds-14', tgl: '2026-11-14', target: 650000000, realisasi: Math.round(650000000 * 0.42) },
        { id: 'tpn-ds-26', tgl: '2026-11-26', target: 650000000, realisasi: Math.round(650000000 * 0.6599) },
      ],
    },
    distEntriesByMonth: {
      '2026-11': [
        { id: 'tpn-dist-14', tgl: '2026-11-14', target: 850000000, realisasi: Math.round(850000000 * 0.4991) },
        { id: 'tpn-dist-26', tgl: '2026-11-26', target: 850000000, realisasi: Math.round(850000000 * 0.4954) },
      ],
    },
  },
  {
    id: 'cc-ima',
    kode: 'IMA',
    nama: 'CV. Immanuel Knitting',
    hasDualSegment: false,
    categories: [
      { category: 'pabrikan', source: 'main' },
      { category: 'distributor', source: 'main' },
    ],
    entriesByMonth: makePairEntries('ima', 1100000000, 17.59, 41.16),
  },
  {
    id: 'cc-wkm',
    kode: 'WKM',
    nama: 'PT. Wahana Kasih Mulia',
    hasDualSegment: false,
    categories: [{ category: 'pabrikan', source: 'main' }],
    entriesByMonth: makePairEntries('wkm', 980000000, 41.66, 55.1),
  },
  {
    id: 'cc-pkn',
    kode: 'PKN',
    nama: 'PT. Prima Karya Nusantara',
    hasDualSegment: false,
    categories: [{ category: 'pabrikan', source: 'main' }],
    entriesByMonth: makePairEntries('pkn', 1150000000, 39.1, 61.45),
  },
  {
    id: 'cc-skb',
    kode: 'SKB',
    nama: 'PT. Sinar Karya Bersama',
    hasDualSegment: false,
    categories: [{ category: 'pabrikan', source: 'main' }],
    entriesByMonth: makePairEntries('skb', 1050000000, 0.21, 99.5),
  },
  {
    id: 'cc-cia',
    kode: 'CIA',
    nama: 'CV. Creative Indo Apparel',
    hasDualSegment: false,
    categories: [
      { category: 'pabrikan', source: 'main' },
      { category: 'distributor', source: 'main' },
    ],
    entriesByMonth: makePairEntries('cia', 1280000000, 29.32, 73.52),
  },
  {
    id: 'cc-ajg',
    kode: 'AJG',
    nama: 'PT. Anugerah Jaya Garment',
    hasDualSegment: false,
    categories: [{ category: 'pabrikan', source: 'main' }],
    entriesByMonth: makePairEntries('ajg', 960000000, 43.49, 70.74),
  },
  {
    id: 'cc-aag',
    kode: 'AAG',
    nama: 'PT. Abadi Apparel Group',
    hasDualSegment: false,
    categories: [{ category: 'pabrikan', source: 'main' }],
    entriesByMonth: makePairEntries('aag', 890000000, 21.89, 35.36),
  },
  {
    id: 'cc-kgh',
    kode: 'KGH',
    nama: 'CV. Karya Generasi Hebat',
    hasDualSegment: false,
    categories: [{ category: 'pabrikan', source: 'main' }],
    entriesByMonth: makePairEntries('kgh', 1240000000, 50.41, 121.16),
  },
  {
    id: 'cc-jkm',
    kode: 'JKM',
    nama: 'PT. Jaya Karya Mandiri',
    hasDualSegment: false,
    categories: [{ category: 'pabrikan', source: 'main' }],
    entriesByMonth: makePairEntries('jkm', 920000000, 31.24, 45.23),
  },
  {
    id: 'cc-dsr',
    kode: 'DSR',
    nama: 'PT. Dialogue Sandang Raya',
    hasDualSegment: false,
    categories: [{ category: 'pabrikan', source: 'main' }],
    entriesByMonth: makePairEntries('dsr', 1100000000, 9.52, 68.28),
  },

  // Jasa
  {
    id: 'cc-jab',
    kode: 'JAB',
    nama: 'PT. Jasa Amanah Bersama',
    hasDualSegment: false,
    categories: [{ category: 'jasa', source: 'main' }],
    entriesByMonth: makePairEntries('jab', 620000000, 22.4, 39.47),
  },
  {
    id: 'cc-jkn',
    kode: 'JKN',
    nama: 'CV. Jasa Karya Nusantara',
    hasDualSegment: false,
    categories: [{ category: 'jasa', source: 'main' }],
    entriesByMonth: makePairEntries('jkn', 540000000, 19.8, 36.17),
  },
  {
    id: 'cc-jkt',
    kode: 'JKT',
    nama: 'PT. Jasa Karya Terpadu',
    hasDualSegment: false,
    categories: [{ category: 'jasa', source: 'main' }],
    entriesByMonth: makePairEntries('jkt', 480000000, 15.2, 24.19),
  },
  {
    id: 'cc-jhb',
    kode: 'JHB',
    nama: 'CV. Jasa Harapan Baru',
    hasDualSegment: false,
    categories: [{ category: 'jasa', source: 'main' }],
    entriesByMonth: makePairEntries('jhb', 510000000, 28.6, 48.4),
  },
];

export const SEED_COLLECTION_DATABASE: CollectionDatabase = {
  companies: SEED_COMPANIES,
};
