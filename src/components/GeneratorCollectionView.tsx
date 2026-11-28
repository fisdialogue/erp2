import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Check,
  Download,
  FileImage,
  FileText,
  LayoutGrid,
  Pencil,
  Plus,
  Table2,
  Trash2,
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import type {
  CollectionCategory,
  CollectionCategoryMapping,
  CollectionCompany,
  CollectionDatabase,
  CollectionEntryRow,
} from '../types';
import { SEED_COLLECTION_DATABASE } from '../data/collectionSeed';
import { formatRupiah } from '../utils/formatters';

interface GeneratorCollectionViewProps {
  collection?: CollectionDatabase;
  onSaveCollection: (next: CollectionDatabase) => void;
}

type CollectionSubTab = 'dashboard' | 'input' | 'grafik';
type ChartStyleMode = 'target85' | 'full_ref';

const FIS_LOGO_SRC = '/assets/aistudio/FIS-Logo-Graphic-Representation-PNG_5c23ca04.png';

const MONTHS_ID = [
  'JANUARI',
  'FEBRUARI',
  'MARET',
  'APRIL',
  'MEI',
  'JUNI',
  'JULI',
  'AGUSTUS',
  'SEPTEMBER',
  'OKTOBER',
  'NOVEMBER',
  'DESEMBER',
];

const DAYS_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

const CATEGORY_LABELS: Record<CollectionCategory, string> = {
  'distributor-online': 'DISTRIBUTOR & ONLINE',
  distributor: 'DISTRIBUTOR',
  pabrikan: 'PABRIKAN',
  jasa: 'JASA',
};

const PASTEL_BAR_COLORS = [
  '#ffb3b3',
  '#fff3b0',
  '#c8f7c5',
  '#a5c8ff',
  '#ffd59e',
  '#d7c4ff',
  '#d6bc98',
  '#d4d6d8',
  '#9ef2e4',
  '#ffc6e5',
  '#cdecd2',
  '#e3ecc2',
  '#c7debd',
  '#ecc7e8',
  '#b4e3fa',
  '#fde3b4',
];

function getIndonesianDay(isoDate: string): string {
  if (!isoDate) return '-';
  const parts = isoDate.split('-').map((x) => parseInt(x, 10));
  if (parts.length !== 3 || parts.some(isNaN)) return '-';
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return DAYS_ID[d.getDay()] || '-';
}

function formatDateSlash(isoDate: string): string {
  if (!isoDate) return '-';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[1]}/${parts[2]}/${parts[0]}`;
}

function formatPctDot(val: number): string {
  return `${val.toFixed(2)}%`;
}

function sortRowsAsc(rows: CollectionEntryRow[]): CollectionEntryRow[] {
  return [...rows].sort((a, b) => a.tgl.localeCompare(b.tgl));
}

function create3dFisLogoCanvas(img: HTMLImageElement): HTMLCanvasElement | null {
  if (!img.naturalWidth || !img.naturalHeight) return null;
  const w = 720;
  const h = Math.round(w * (img.naturalHeight / img.naturalWidth));
  const pad = 28;

  const silCanvas = document.createElement('canvas');
  silCanvas.width = w;
  silCanvas.height = h;
  const silCtx = silCanvas.getContext('2d');
  if (!silCtx) return null;
  silCtx.drawImage(img, 0, 0, w, h);
  silCtx.globalCompositeOperation = 'source-in';
  silCtx.fillStyle = '#0f172a';
  silCtx.fillRect(0, 0, w, h);

  const glossCanvas = document.createElement('canvas');
  glossCanvas.width = w;
  glossCanvas.height = h;
  const glossCtx = glossCanvas.getContext('2d');
  if (!glossCtx) return null;
  glossCtx.drawImage(img, 0, 0, w, h);
  glossCtx.globalCompositeOperation = 'source-atop';

  const bevelGrad = glossCtx.createLinearGradient(0, 0, w, h);
  bevelGrad.addColorStop(0, 'rgba(255, 255, 255, 0.56)');
  bevelGrad.addColorStop(0.32, 'rgba(255, 255, 255, 0.16)');
  bevelGrad.addColorStop(0.58, 'rgba(255, 255, 255, 0)');
  bevelGrad.addColorStop(1, 'rgba(15, 23, 42, 0.30)');
  glossCtx.fillStyle = bevelGrad;
  glossCtx.fillRect(0, 0, w, h);

  const orbGrad = glossCtx.createRadialGradient(
    w * 0.48,
    h * 0.14,
    2,
    w * 0.48,
    h * 0.16,
    w * 0.18
  );
  orbGrad.addColorStop(0, 'rgba(255, 255, 255, 0.52)');
  orbGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  glossCtx.fillStyle = orbGrad;
  glossCtx.fillRect(0, 0, w, h);

  const outCanvas = document.createElement('canvas');
  outCanvas.width = w + pad * 2;
  outCanvas.height = h + pad * 2;
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) return null;

  // 3D Extruded thickness layers
  for (let i = 5; i >= 1; i--) {
    outCtx.save();
    outCtx.globalAlpha = 0.11;
    outCtx.drawImage(silCanvas, pad + i * 1.4, pad + i * 1.8);
    outCtx.restore();
  }

  // Main glossy 3D face + soft ambient drop shadow
  outCtx.save();
  outCtx.shadowColor = 'rgba(15, 23, 42, 0.42)';
  outCtx.shadowBlur = 18;
  outCtx.shadowOffsetX = 6;
  outCtx.shadowOffsetY = 9;
  outCtx.drawImage(glossCanvas, pad, pad);
  outCtx.restore();

  return outCanvas;
}

function computeCombinedAllRows(
  dsRows: CollectionEntryRow[],
  distRows: CollectionEntryRow[]
): CollectionEntryRow[] {
  const dateSet = new Set<string>();
  dsRows.forEach((r) => {
    if (r.tgl) dateSet.add(r.tgl);
  });
  distRows.forEach((r) => {
    if (r.tgl) dateSet.add(r.tgl);
  });
  const sortedDates = Array.from(dateSet).sort();
  return sortedDates.map((tgl) => {
    const ds = dsRows.find((r) => r.tgl === tgl);
    const dist = distRows.find((r) => r.tgl === tgl);
    return {
      id: `all-${tgl}`,
      tgl,
      target: (ds?.target || 0) + (dist?.target || 0),
      realisasi: (ds?.realisasi || 0) + (dist?.realisasi || 0),
    };
  });
}

function getCompanyRowsForSource(
  company: CollectionCompany,
  monthKey: string,
  source: 'main' | 'ds' | 'distributor'
): CollectionEntryRow[] {
  if (company.hasDualSegment) {
    const dsRows = company.dsEntriesByMonth?.[monthKey] || [];
    const distRows = company.distEntriesByMonth?.[monthKey] || [];
    if (source === 'ds') return sortRowsAsc(dsRows);
    if (source === 'distributor') return sortRowsAsc(distRows);
    return computeCombinedAllRows(dsRows, distRows);
  }
  return sortRowsAsc(company.entriesByMonth?.[monthKey] || []);
}

interface SummaryCompanyItem {
  companyId: string;
  code: string;
  nama: string;
  target: number;
  realisasi: number;
  pctRealisasi: number;
  pctBlmTertagih: number;
}

interface CategorySummary {
  category: CollectionCategory;
  title: string;
  items: SummaryCompanyItem[];
  totalTarget: number;
  totalRealisasi: number;
  totalPctRealisasi: number;
  totalPctBlmTertagih: number;
  avgPctRealisasi: number;
}

function getTrafficLightCellClass(pct: number): string {
  if (pct >= 85) return 'bg-green-400/80 text-slate-950 font-semibold';
  if (pct >= 50) return 'bg-yellow-300/90 text-slate-950 font-semibold';
  return 'bg-red-500 text-white font-semibold';
}

function getTrafficLightTextClass(pct: number): string {
  if (pct >= 85) return 'bg-green-50 text-green-700 font-semibold';
  if (pct >= 50) return 'bg-amber-50 text-amber-700 font-semibold';
  return 'bg-red-50 text-red-700 font-semibold';
}

export const GeneratorCollectionView: React.FC<GeneratorCollectionViewProps> = ({
  collection,
  onSaveCollection,
}) => {
  const db: CollectionDatabase =
    collection && collection.companies.length > 0
      ? collection
      : SEED_COLLECTION_DATABASE;

  const [subTab, setSubTab] = useState<CollectionSubTab>('dashboard');

  // Period Filter (shared across Dashboard & Grafik)
  const [selectedMonth, setSelectedMonth] = useState<number>(11); // 1-12 (Nov = 11)
  const [selectedYear, setSelectedYear] = useState<number>(2026);
  const [selectedDay, setSelectedDay] = useState<string>('26'); // 'LATEST' or '14', '26', etc.
  const [jenisJudul, setJenisJudul] = useState<'UPDATE' | 'PENCAPAIAN'>('UPDATE');
  const [distributorViewMode, setDistributorViewMode] = useState<
    'distributor-online' | 'distributor'
  >('distributor-online');

  // Input Tab State
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>(
    db.companies.find((c) => c.kode === 'KKN')?.id || db.companies[0]?.id || ''
  );
  const [dualViewMode, setDualViewMode] = useState<'split' | 'all'>('split');

  // Grafik Tab State
  const [grafikCategory, setGrafikCategory] =
    useState<CollectionCategory>('distributor-online');
  const [chartStyle, setChartStyle] = useState<ChartStyleMode>('target85');
  const [includeDateInTitle, setIncludeDateInTitle] = useState<boolean>(true);
  const [fisLogoImg, setFisLogoImg] = useState<HTMLImageElement | null>(null);

  // Company Add / Edit Modal State
  const [showCompanyModal, setShowCompanyModal] = useState(false);
  const [editingCompanyId, setEditingCompanyId] = useState<string | null>(null);
  const [formKode, setFormKode] = useState('');
  const [formNama, setFormNama] = useState('');
  const [formDual, setFormDual] = useState(false);
  const [formCategories, setFormCategories] = useState<CollectionCategoryMapping[]>([
    { category: 'pabrikan', source: 'main' },
  ]);

  const grafikCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let active = true;
    const img = new Image();
    img.onload = () => {
      if (active) setFisLogoImg(img);
    };
    img.src = FIS_LOGO_SRC;
    return () => {
      active = false;
    };
  }, []);

  const monthKey = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}`;

  // Collect all distinct days available in selected month across companies
  const availableDays = useMemo(() => {
    const daySet = new Set<string>();
    db.companies.forEach((c) => {
      const lists = [
        c.entriesByMonth?.[monthKey] || [],
        c.dsEntriesByMonth?.[monthKey] || [],
        c.distEntriesByMonth?.[monthKey] || [],
      ];
      lists.forEach((rows) => {
        rows.forEach((r) => {
          if (r.tgl && r.tgl.startsWith(monthKey)) {
            const dayPart = r.tgl.split('-')[2];
            if (dayPart) daySet.add(dayPart);
          }
        });
      });
    });
    return Array.from(daySet).sort((a, b) => Number(b) - Number(a));
  }, [db.companies, monthKey]);

  const effectiveDay = useMemo(() => {
    if (selectedDay === 'LATEST') return availableDays[0] || '26';
    if (availableDays.includes(selectedDay)) return selectedDay;
    return availableDays[0] || selectedDay;
  }, [selectedDay, availableDays]);

  const periodTitleDate = includeDateInTitle
    ? `${effectiveDay} ${MONTHS_ID[selectedMonth - 1]} ${selectedYear}`
    : `${MONTHS_ID[selectedMonth - 1]} ${selectedYear}`;

  const fisLogo3dCanvas = useMemo(
    () => (fisLogoImg ? create3dFisLogoCanvas(fisLogoImg) : null),
    [fisLogoImg]
  );

  const computeCategorySummary = (category: CollectionCategory): CategorySummary => {
    const targetIsoDate = `${monthKey}-${effectiveDay.padStart(2, '0')}`;
    const items: SummaryCompanyItem[] = [];

    db.companies.forEach((comp) => {
      const mapping = comp.categories.find((m) => m.category === category);
      if (!mapping) return;

      const rows = getCompanyRowsForSource(comp, monthKey, mapping.source);
      if (rows.length === 0) {
        items.push({
          companyId: comp.id,
          code: mapping.displayCode || comp.kode,
          nama: comp.nama,
          target: 0,
          realisasi: 0,
          pctRealisasi: 0,
          pctBlmTertagih: 100,
        });
        return;
      }

      // Pick exact date if exists, otherwise latest entry <= targetIsoDate, else latest
      const exact = rows.find((r) => r.tgl === targetIsoDate);
      const upTo = [...rows].reverse().find((r) => r.tgl <= targetIsoDate);
      const chosen = exact || upTo || rows[rows.length - 1];

      const tgt = Number(chosen.target) || 0;
      const real = Number(chosen.realisasi) || 0;
      const pctReal = tgt > 0 ? (real / tgt) * 100 : 0;
      const pctBlm = 100 - pctReal;

      items.push({
        companyId: comp.id,
        code: mapping.displayCode || comp.kode,
        nama: comp.nama,
        target: tgt,
        realisasi: real,
        pctRealisasi: pctReal,
        pctBlmTertagih: pctBlm,
      });
    });

    const totalTarget = items.reduce((acc, i) => acc + i.target, 0);
    const totalRealisasi = items.reduce((acc, i) => acc + i.realisasi, 0);
    const totalPctRealisasi =
      totalTarget > 0 ? (totalRealisasi / totalTarget) * 100 : 0;
    const totalPctBlmTertagih = 100 - totalPctRealisasi;
    const avgPctRealisasi =
      items.length > 0
        ? items.reduce((acc, i) => acc + i.pctRealisasi, 0) / items.length
        : 0;

    return {
      category,
      title: CATEGORY_LABELS[category],
      items,
      totalTarget,
      totalRealisasi,
      totalPctRealisasi,
      totalPctBlmTertagih,
      avgPctRealisasi,
    };
  };

  const summaries = useMemo(
    () => ({
      pabrikan: computeCategorySummary('pabrikan'),
      'distributor-online': computeCategorySummary('distributor-online'),
      distributor: computeCategorySummary('distributor'),
      jasa: computeCategorySummary('jasa'),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [db.companies, monthKey, effectiveDay]
  );

  const selectedCompany = useMemo(
    () => db.companies.find((c) => c.id === selectedCompanyId) || db.companies[0],
    [db.companies, selectedCompanyId]
  );

  // Update rows helper for selected company & segment
  const updateCompanyRows = (
    companyId: string,
    segment: 'main' | 'ds' | 'distributor',
    updater: (rows: CollectionEntryRow[]) => CollectionEntryRow[]
  ) => {
    const nextCompanies = db.companies.map((c) => {
      if (c.id !== companyId) return c;
      if (segment === 'ds') {
        const cur = c.dsEntriesByMonth?.[monthKey] || [];
        return {
          ...c,
          dsEntriesByMonth: {
            ...(c.dsEntriesByMonth || {}),
            [monthKey]: sortRowsAsc(updater(cur)),
          },
        };
      }
      if (segment === 'distributor') {
        const cur = c.distEntriesByMonth?.[monthKey] || [];
        return {
          ...c,
          distEntriesByMonth: {
            ...(c.distEntriesByMonth || {}),
            [monthKey]: sortRowsAsc(updater(cur)),
          },
        };
      }
      const cur = c.entriesByMonth?.[monthKey] || [];
      return {
        ...c,
        entriesByMonth: {
          ...(c.entriesByMonth || {}),
          [monthKey]: sortRowsAsc(updater(cur)),
        },
      };
    });
    onSaveCollection({ companies: nextCompanies });
  };

  const handleAddEntryRow = (
    companyId: string,
    segment: 'main' | 'ds' | 'distributor',
    existingRows: CollectionEntryRow[]
  ) => {
    const lastRow = existingRows[existingRows.length - 1];
    const nextDayNum = lastRow
      ? Math.min(28, (parseInt(lastRow.tgl.split('-')[2] || '1', 10) || 1) + 2)
      : 7;
    const defaultDate = `${monthKey}-${String(nextDayNum).padStart(2, '0')}`;
    updateCompanyRows(companyId, segment, (rows) => [
      ...rows,
      {
        id: `ent-${segment}-${Date.now()}`,
        tgl: defaultDate,
        target: lastRow?.target || 0,
        realisasi: lastRow?.realisasi || 0,
      },
    ]);
  };

  // Company modal helpers
  const openAddCompanyModal = () => {
    setEditingCompanyId(null);
    setFormKode('');
    setFormNama('');
    setFormDual(false);
    setFormCategories([{ category: 'pabrikan', source: 'main' }]);
    setShowCompanyModal(true);
  };

  const openEditCompanyModal = (comp: CollectionCompany) => {
    setEditingCompanyId(comp.id);
    setFormKode(comp.kode);
    setFormNama(comp.nama);
    setFormDual(comp.hasDualSegment);
    setFormCategories(
      comp.categories.length > 0
        ? comp.categories
        : [{ category: 'pabrikan', source: 'main' }]
    );
    setShowCompanyModal(true);
  };

  const toggleFormCategory = (cat: CollectionCategory) => {
    setFormCategories((prev) => {
      const exists = prev.some((m) => m.category === cat);
      if (exists) {
        return prev.length > 1 ? prev.filter((m) => m.category !== cat) : prev;
      }
      return [
        ...prev,
        {
          category: cat,
          source: formDual && cat === 'distributor' ? 'ds' : 'main',
          displayCode:
            formDual && cat === 'distributor'
              ? `DS-${formKode.toUpperCase() || 'PT'}`
              : undefined,
        },
      ];
    });
  };

  const updateFormCategorySource = (
    cat: CollectionCategory,
    source: 'main' | 'ds' | 'distributor',
    displayCode?: string
  ) => {
    setFormCategories((prev) =>
      prev.map((m) => (m.category === cat ? { ...m, source, displayCode } : m))
    );
  };

  const handleSaveCompanyModal = (e: React.FormEvent) => {
    e.preventDefault();
    const kode = formKode.trim().toUpperCase();
    const nama = formNama.trim();
    if (!kode || !nama) return;

    const cleanedCategories = formCategories.map((m) => ({
      ...m,
      source: formDual ? m.source : ('main' as const),
      displayCode:
        formDual && m.source !== 'main'
          ? m.displayCode?.trim() || `${m.source === 'ds' ? 'DS' : 'DIST'}-${kode}`
          : undefined,
    }));

    if (editingCompanyId) {
      const nextCompanies = db.companies.map((c) => {
        if (c.id !== editingCompanyId) return c;
        return {
          ...c,
          kode,
          nama,
          hasDualSegment: formDual,
          categories: cleanedCategories,
          dsEntriesByMonth: formDual
            ? c.dsEntriesByMonth || { [monthKey]: c.entriesByMonth?.[monthKey] || [] }
            : c.dsEntriesByMonth,
          distEntriesByMonth: formDual
            ? c.distEntriesByMonth || {}
            : c.distEntriesByMonth,
        };
      });
      onSaveCollection({ companies: nextCompanies });
    } else {
      const newId = `cc-${kode.toLowerCase().replace(/[^a-z0-9]/g, '')}-${Date.now()}`;
      const newCompany: CollectionCompany = {
        id: newId,
        kode,
        nama,
        hasDualSegment: formDual,
        categories: cleanedCategories,
        entriesByMonth: !formDual ? { [monthKey]: [] } : {},
        dsEntriesByMonth: formDual ? { [monthKey]: [] } : undefined,
        distEntriesByMonth: formDual ? { [monthKey]: [] } : undefined,
      };
      onSaveCollection({ companies: [...db.companies, newCompany] });
      setSelectedCompanyId(newId);
    }
    setShowCompanyModal(false);
  };

  const handleDeleteCompany = (compId: string) => {
    if (db.companies.length <= 1) return;
    const next = db.companies.filter((c) => c.id !== compId);
    onSaveCollection({ companies: next });
    if (selectedCompanyId === compId) {
      setSelectedCompanyId(next[0]?.id || '');
    }
  };

  // Draw the High-DPI Bar Chart matching Image 6 & Image 7
  const activeGrafikSummary = summaries[grafikCategory];

  useEffect(() => {
    if (subTab !== 'grafik') return;
    const canvas = grafikCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = 1280;
    const height = 680;
    const dpr = 2;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const items = activeGrafikSummary.items;
    const bgColor = '#ffffff';

    // Fill Background (Pure White)
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, width, height);

    // Header Title (matching Image 6 & Image 7)
    const headerTitle = `${jenisJudul} COLLECTION ${CATEGORY_LABELS[grafikCategory]}`;
    const headerSub = `PERIODE ${periodTitleDate}`;
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.font = '700 24px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    if (chartStyle === 'target85') {
      ctx.fillText(`${headerTitle} ${headerSub}`, width / 2, 46);
    } else {
      ctx.fillText(headerTitle, width / 2, 38);
      ctx.fillText(headerSub, width / 2, 68);
    }

    // Plot Area
    const plotX = 86;
    const plotY = 92;
    const plotW = width - plotX - 36;
    const plotH = height - plotY - 82;

    const maxDataPct = Math.max(
      100,
      ...items.map((it) => Math.max(0, it.pctRealisasi))
    );
    const yMax =
      maxDataPct > 120
        ? Math.ceil((maxDataPct + 15) / 20) * 20
        : chartStyle === 'full_ref'
          ? 120
          : 110;
    const yStep = yMax > 120 ? 30 : 20;

    // Plot Background
    ctx.fillStyle = bgColor;
    ctx.fillRect(plotX, plotY, plotW, plotH);

    // Watermark Logo FIS 3D (berlaku untuk semua kategori collection, posisi tulisan FIS agak ke atas)
    if (fisLogo3dCanvas && fisLogo3dCanvas.width > 0 && fisLogo3dCanvas.height > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(plotX, plotY, plotW, plotH);
      ctx.clip();

      const aspect = fisLogo3dCanvas.width / fisLogo3dCanvas.height;
      const targetH = Math.min(plotH * 0.67, 345);
      const targetW = targetH * aspect;
      const logoX = plotX + plotW / 2 - targetW / 2;
      const logoY = plotY + plotH * 0.37 - targetH / 2;

      ctx.globalAlpha = 0.2;
      ctx.drawImage(fisLogo3dCanvas, logoX, logoY, targetW, targetH);
      ctx.restore();
    }

    // Dotted horizontal gridlines & Y ticks
    for (let v = 0; v <= yMax; v += yStep) {
      const gy = plotY + plotH - (v / yMax) * plotH;
      ctx.save();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(plotX, gy);
      ctx.lineTo(plotX + plotW, gy);
      ctx.stroke();
      ctx.restore();

      // Small tick mark on Y axis
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(plotX - 5, gy);
      ctx.lineTo(plotX, gy);
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.font = '500 13px "DM Sans", "Segoe UI", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(String(v), plotX - 10, gy + 4.5);
    }

    // Y Axis Label (rotated)
    ctx.save();
    ctx.translate(28, plotY + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#0f172a';
    ctx.font = '500 15px "DM Sans", "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Persentase (%)', 0, 0);
    ctx.restore();

    // X Axis Label
    ctx.fillStyle = '#0f172a';
    ctx.font = '500 15px "DM Sans", "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Perusahaan', plotX + plotW / 2, height - 18);

    // Outer Axis Border
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.4;
    if (chartStyle === 'target85') {
      ctx.strokeRect(plotX, plotY, plotW, plotH);
    } else {
      // L-shaped axis like Image 7
      ctx.beginPath();
      ctx.moveTo(plotX, plotY);
      ctx.lineTo(plotX, plotY + plotH);
      ctx.lineTo(plotX + plotW, plotY + plotH);
      ctx.stroke();
    }

    // Reference Horizontal Dashed Lines
    const drawRefLine = (
      pctVal: number,
      color: string,
      labelText?: string,
      labelAlignLeft = true
    ) => {
      if (pctVal > yMax) return;
      const ry = plotY + plotH - (pctVal / yMax) * plotH;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.moveTo(plotX, ry);
      ctx.lineTo(plotX + plotW, ry);
      ctx.stroke();
      ctx.restore();

      if (labelText && labelAlignLeft) {
        ctx.fillStyle = color;
        ctx.font = '600 11.5px "DM Sans", "Segoe UI", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(labelText, plotX + 6, ry - 5);
      }
    };

    if (chartStyle === 'target85') {
      drawRefLine(85, '#ef4444');
      // Legend box top-right ("--- Target 85%")
      const legW = 144;
      const legH = 34;
      const legX = plotX + plotW - legW - 14;
      const legY = plotY + 12;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(legX, legY, legW, legH);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1;
      ctx.strokeRect(legX, legY, legW, legH);

      ctx.save();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(legX + 12, legY + 17);
      ctx.lineTo(legX + 44, legY + 17);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#0f172a';
      ctx.font = '500 13px "DM Sans", "Segoe UI", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Target 85%', legX + 52, legY + 22);
    } else {
      const avgPct = activeGrafikSummary.avgPctRealisasi;
      drawRefLine(85, '#76a076', '85%', true);
      drawRefLine(50, '#d4a64a', '50%', true);
      drawRefLine(avgPct, '#0ea5e9', `AVG ${avgPct.toFixed(2)}%`, true);
    }

    // Bars
    const count = Math.max(1, items.length);
    const slotW = plotW / count;
    const barW = Math.min(82, Math.max(22, slotW * 0.66));

    // Find MAX & MIN indices for full_ref mode
    let maxIdx = 0;
    let minIdx = 0;
    items.forEach((it, i) => {
      if (it.pctRealisasi > (items[maxIdx]?.pctRealisasi ?? -Infinity)) maxIdx = i;
      if (it.pctRealisasi < (items[minIdx]?.pctRealisasi ?? Infinity)) minIdx = i;
    });

    items.forEach((it, idx) => {
      const pct = Math.max(0, it.pctRealisasi);
      const clampedH = Math.min(plotH, (pct / yMax) * plotH);
      const cx = plotX + idx * slotW + slotW / 2;
      const bx = cx - barW / 2;
      const by = plotY + plotH - clampedH;

      // Pastel Fill (sedikit transparan agar watermark FIS 3D tetap terlihat halus) + Border agak tebal
      ctx.save();
      ctx.globalAlpha = 0.86;
      ctx.fillStyle = PASTEL_BAR_COLORS[idx % PASTEL_BAR_COLORS.length];
      ctx.fillRect(bx, by, barW, clampedH);
      ctx.restore();

      ctx.save();
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2.2;
      ctx.lineJoin = 'miter';
      ctx.strokeRect(bx, by, barW, clampedH);
      ctx.restore();

      // Percentage Label above bar
      if (chartStyle === 'target85') {
        ctx.fillStyle =
          pct >= 85 ? '#15803d' : pct >= 50 ? '#b45309' : '#dc2626';
      } else {
        ctx.fillStyle = '#0f172a';
      }
      ctx.font = '700 12.5px "DM Sans", "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(formatPctDot(it.pctRealisasi), cx, Math.max(plotY + 14, by - 7));

      // MAX / MIN badges on full_ref mode (matching Image 7)
      if (chartStyle === 'full_ref' && items.length > 1) {
        if (idx === maxIdx) {
          ctx.fillStyle = '#15803d';
          ctx.font = '700 12.5px "DM Sans", "Segoe UI", sans-serif';
          ctx.fillText('MAX', cx, Math.max(plotY + 14, by - 25));
        } else if (idx === minIdx) {
          ctx.fillStyle = '#b91c1c';
          ctx.font = '700 12.5px "DM Sans", "Segoe UI", sans-serif';
          ctx.fillText('MIN', cx, Math.max(plotY + 14, by - 25));
        }
      }

      // X-axis tick + company code label
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx, plotY + plotH);
      ctx.lineTo(cx, plotY + plotH + 5);
      ctx.stroke();

      ctx.save();
      ctx.fillStyle = '#0f172a';
      ctx.font = items.length > 11 ? '600 12px "DM Sans", sans-serif' : '500 13.5px "DM Sans", sans-serif';
      if (items.length > 11) {
        ctx.translate(cx + 3, plotY + plotH + 14);
        ctx.rotate(-Math.PI / 5);
        ctx.textAlign = 'right';
        ctx.fillText(it.code, 0, 0);
      } else {
        ctx.textAlign = 'center';
        ctx.fillText(it.code, cx, plotY + plotH + 22);
      }
      ctx.restore();
    });
  }, [
    subTab,
    activeGrafikSummary,
    grafikCategory,
    periodTitleDate,
    jenisJudul,
    chartStyle,
    fisLogo3dCanvas,
  ]);

  const handleDownloadGrafikImage = (format: 'png' | 'jpeg') => {
    const canvas = grafikCanvasRef.current;
    if (!canvas) return;
    const mime = format === 'png' ? 'image/png' : 'image/jpeg';
    const dataUrl = canvas.toDataURL(mime, 0.96);
    const link = document.createElement('a');
    const safeCat = CATEGORY_LABELS[grafikCategory].replace(/[^a-zA-Z0-9]+/g, '_');
    const safeDate = includeDateInTitle
      ? `${effectiveDay}_${MONTHS_ID[selectedMonth - 1]}_${selectedYear}`
      : `${MONTHS_ID[selectedMonth - 1]}_${selectedYear}`;
    link.download = `Collection_${safeCat}_${safeDate}.${format === 'png' ? 'png' : 'jpg'}`;
    link.href = dataUrl;
    link.click();
  };

  const handleDownloadGrafikPdf = () => {
    const canvas = grafikCanvasRef.current;
    if (!canvas) return;
    const imgData = canvas.toDataURL('image/png');
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    const margin = 10;
    const maxW = pageW - margin * 2;
    const ratio = canvas.width / canvas.height;
    const drawW = maxW;
    const drawH = drawW / ratio;
    const y = Math.max(margin, (pageH - drawH) / 2);
    doc.addImage(imgData, 'PNG', margin, y, drawW, drawH);
    const safeCat = CATEGORY_LABELS[grafikCategory].replace(/[^a-zA-Z0-9]+/g, '_');
    const safeDate = includeDateInTitle
      ? `${effectiveDay}_${selectedMonth}_${selectedYear}`
      : `${MONTHS_ID[selectedMonth - 1]}_${selectedYear}`;
    doc.save(`Collection_${safeCat}_${safeDate}.pdf`);
  };

  // Also allow exporting the 3-Category Dashboard Rekap (Image 1 / 5) as a PNG image
  const handleExportRekap3KategoriPng = () => {
    const panels: CategorySummary[] = [
      summaries.pabrikan,
      summaries[distributorViewMode],
      summaries.jasa,
    ];
    const maxRows = Math.max(...panels.map((p) => p.items.length), 1);
    const width = 1280;
    const height = 220 + maxRows * 28 + 60;
    const canvas = document.createElement('canvas');
    const dpr = 2;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = '#0f172a';
    ctx.font = '700 20px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      `REKAP UPDATE COLLECTION — PERIODE ${periodTitleDate}`,
      width / 2,
      36
    );

    const colW = 396;
    const gap = 22;
    const startX = (width - (colW * 3 + gap * 2)) / 2;

    panels.forEach((panel, pIdx) => {
      const px = startX + pIdx * (colW + gap);
      let py = 64;

      // Panel Header
      ctx.fillStyle = '#0f172a';
      ctx.font = '700 14px "DM Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`UPDATE COLLECTION ${panel.title}`, px + colW / 2, py);
      py += 18;
      ctx.font = '600 12.5px "DM Sans", sans-serif';
      ctx.fillText(`PERIODE ${periodTitleDate}`, px + colW / 2, py);
      py += 14;

      const c1 = 36;
      const c2 = 110;
      const c3 = 125;
      const c4 = colW - c1 - c2 - c3;
      const rowH = 26;

      // Table Header
      ctx.fillStyle = '#dbeafe';
      ctx.fillRect(px, py, colW, 38);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1;
      ctx.strokeRect(px, py, c1, 38);
      ctx.strokeRect(px + c1, py, c2, 38);
      ctx.strokeRect(px + c1 + c2, py, c3, 38);
      ctx.strokeRect(px + c1 + c2 + c3, py, c4, 38);

      ctx.fillStyle = '#0f172a';
      ctx.font = '700 10.5px "DM Sans", sans-serif';
      ctx.fillText('NO', px + c1 / 2, py + 23);
      ctx.fillText('PERUSH', px + c1 + c2 / 2, py + 23);
      ctx.fillText('TARGET vs', px + c1 + c2 + c3 / 2, py + 15);
      ctx.fillText('REALISASI', px + c1 + c2 + c3 / 2, py + 29);
      ctx.fillText('TARGET vs', px + c1 + c2 + c3 + c4 / 2, py + 15);
      ctx.fillText('BLM TERTAGIH', px + c1 + c2 + c3 + c4 / 2, py + 29);
      py += 38;

      panel.items.forEach((it, idx) => {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(px, py, c1 + c2, rowH);

        // Traffic light fill on Target vs Realisasi cell
        ctx.fillStyle =
          it.pctRealisasi >= 85
            ? '#4ade80'
            : it.pctRealisasi >= 50
              ? '#fde047'
              : '#ef4444';
        ctx.fillRect(px + c1 + c2, py, c3, rowH);

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(px + c1 + c2 + c3, py, c4, rowH);

        ctx.strokeStyle = '#0f172a';
        ctx.strokeRect(px, py, c1, rowH);
        ctx.strokeRect(px + c1, py, c2, rowH);
        ctx.strokeRect(px + c1 + c2, py, c3, rowH);
        ctx.strokeRect(px + c1 + c2 + c3, py, c4, rowH);

        ctx.fillStyle = '#0f172a';
        ctx.font = '500 11px "DM Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(String(idx + 1), px + c1 / 2, py + 17);
        ctx.textAlign = 'left';
        ctx.fillText(it.code, px + c1 + 8, py + 17);

        ctx.textAlign = 'center';
        ctx.font = '600 11px "JetBrains Mono", monospace';
        ctx.fillStyle = it.pctRealisasi < 50 ? '#ffffff' : '#0f172a';
        ctx.fillText(formatPctDot(it.pctRealisasi), px + c1 + c2 + c3 / 2, py + 17);

        ctx.fillStyle = '#0f172a';
        ctx.font = '500 11px "JetBrains Mono", monospace';
        ctx.fillText(formatPctDot(it.pctBlmTertagih), px + c1 + c2 + c3 + c4 / 2, py + 17);
        py += rowH;
      });

      // TOTAL Row
      ctx.fillStyle = '#dbeafe';
      ctx.fillRect(px, py, colW, rowH);
      ctx.strokeStyle = '#0f172a';
      ctx.strokeRect(px, py, c1 + c2, rowH);
      ctx.strokeRect(px + c1 + c2, py, c3, rowH);
      ctx.strokeRect(px + c1 + c2 + c3, py, c4, rowH);

      ctx.fillStyle = '#0f172a';
      ctx.font = '700 11px "DM Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('TOTAL', px + (c1 + c2) / 2, py + 17);
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.fillText(
        formatPctDot(panel.totalPctRealisasi),
        px + c1 + c2 + c3 / 2,
        py + 17
      );
      ctx.fillText(
        formatPctDot(panel.totalPctBlmTertagih),
        px + c1 + c2 + c3 + c4 / 2,
        py + 17
      );
    });

    const link = document.createElement('a');
    link.download = `Rekap_Collection_${effectiveDay}_${MONTHS_ID[selectedMonth - 1]}_${selectedYear}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  // Render an individual editable/calculated Collection table (Image 2 & 3 style)
  const renderEntryTable = (
    titleLabel: string,
    rows: CollectionEntryRow[],
    editable: boolean,
    segment: 'main' | 'ds' | 'distributor'
  ) => (
    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="text-sm font-semibold text-slate-900">{titleLabel}</h4>
          <p className="text-xs text-slate-500">
            {MONTHS_ID[selectedMonth - 1]} {selectedYear} ·{' '}
            {editable
              ? 'Isi Tanggal, TARGET, dan REALISASI (kolom persentase, belum tertagih, & realisasi hari ini terhitung otomatis).'
              : 'Gabungan otomatis dari DS + Distributor pada setiap tanggal.'}
          </p>
        </div>
        {editable && selectedCompany && (
          <button
            type="button"
            onClick={() => handleAddEntryRow(selectedCompany.id, segment, rows)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded hover:bg-blue-100 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah Tanggal
          </button>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-xs text-left border-collapse">
          <thead>
            <tr className="bg-slate-800 text-white font-semibold">
              <th className="py-2.5 px-3 min-w-32">Tgl</th>
              <th className="py-2.5 px-2.5 w-24">Hari</th>
              <th className="py-2.5 px-2.5 text-right min-w-36">TARGET</th>
              <th className="py-2.5 px-2.5 text-right min-w-36">REALISASI</th>
              <th className="py-2.5 px-2.5 text-right w-28">TARGET vs REALISASI</th>
              <th className="py-2.5 px-2.5 text-right min-w-32">BLM TERTAGIH</th>
              <th className="py-2.5 px-2.5 text-right w-32">TARGET vs BLM TERTAGIH</th>
              <th className="py-2.5 px-2.5 text-right min-w-32">REALISASI HARI INI</th>
              {editable && <th className="py-2.5 px-2 w-10"></th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={editable ? 9 : 8}
                  className="py-8 text-center text-slate-500 text-xs"
                >
                  Belum ada data tanggal pada bulan {MONTHS_ID[selectedMonth - 1]}{' '}
                  {selectedYear}.
                </td>
              </tr>
            ) : (
              rows.map((row, idx) => {
                const prevReal = idx > 0 ? Number(rows[idx - 1].realisasi) || 0 : 0;
                const tgt = Number(row.target) || 0;
                const real = Number(row.realisasi) || 0;
                const pctReal = tgt > 0 ? (real / tgt) * 100 : 0;
                const blm = tgt - real;
                const pctBlm = tgt > 0 ? (blm / tgt) * 100 : 0;
                const hariIni = idx === 0 ? real : real - prevReal;

                return (
                  <tr key={row.id} className="hover:bg-slate-50">
                    <td className="py-2 px-2.5 font-mono">
                      {editable && selectedCompany ? (
                        <input
                          type="date"
                          value={row.tgl}
                          onChange={(e) =>
                            updateCompanyRows(selectedCompany.id, segment, (list) =>
                              list.map((x) =>
                                x.id === row.id ? { ...x, tgl: e.target.value } : x
                              )
                            )
                          }
                          className="h-8 px-2 text-xs font-mono border border-slate-200 rounded bg-white"
                        />
                      ) : (
                        <span className="tabular-nums">{formatDateSlash(row.tgl)}</span>
                      )}
                    </td>
                    <td className="py-2 px-2.5 text-slate-700 whitespace-nowrap">
                      {getIndonesianDay(row.tgl)}
                    </td>
                    <td className="py-2 px-2 text-right font-mono tabular-nums">
                      {editable && selectedCompany ? (
                        <input
                          type="text"
                          inputMode="numeric"
                          value={tgt > 0 ? formatRupiah(tgt) : ''}
                          placeholder="0"
                          onChange={(e) => {
                            const val =
                              parseInt(e.target.value.replace(/[^\d]/g, ''), 10) || 0;
                            updateCompanyRows(selectedCompany.id, segment, (list) =>
                              list.map((x) =>
                                x.id === row.id ? { ...x, target: val } : x
                              )
                            );
                          }}
                          className="w-full h-8 px-2 text-xs font-mono text-right tabular-nums border border-slate-200 rounded bg-white"
                        />
                      ) : (
                        formatRupiah(tgt)
                      )}
                    </td>
                    <td className="py-2 px-2 text-right font-mono tabular-nums">
                      {editable && selectedCompany ? (
                        <input
                          type="text"
                          inputMode="numeric"
                          value={real > 0 ? formatRupiah(real) : ''}
                          placeholder="0"
                          onChange={(e) => {
                            const val =
                              parseInt(e.target.value.replace(/[^\d]/g, ''), 10) || 0;
                            updateCompanyRows(selectedCompany.id, segment, (list) =>
                              list.map((x) =>
                                x.id === row.id ? { ...x, realisasi: val } : x
                              )
                            );
                          }}
                          className="w-full h-8 px-2 text-xs font-mono text-right tabular-nums border border-slate-200 rounded bg-white"
                        />
                      ) : (
                        <span className="font-semibold text-slate-900">
                          {formatRupiah(real)}
                        </span>
                      )}
                    </td>
                    <td
                      className={`py-2 px-2.5 text-right font-mono tabular-nums ${getTrafficLightTextClass(
                        pctReal
                      )}`}
                    >
                      {formatPctDot(pctReal)}
                    </td>
                    <td
                      className={`py-2 px-2.5 text-right font-mono tabular-nums ${
                        blm < 0 ? 'text-green-700 font-medium' : 'text-slate-700'
                      }`}
                    >
                      {blm < 0 ? `-${formatRupiah(Math.abs(blm))}` : formatRupiah(blm)}
                    </td>
                    <td className="py-2 px-2.5 text-right font-mono tabular-nums text-slate-700">
                      {formatPctDot(pctBlm)}
                    </td>
                    <td
                      className={`py-2 px-2.5 text-right font-mono tabular-nums ${
                        hariIni < 0 ? 'text-red-600' : 'text-slate-800'
                      }`}
                    >
                      {hariIni < 0
                        ? `-${formatRupiah(Math.abs(hariIni))}`
                        : formatRupiah(hariIni)}
                    </td>
                    {editable && selectedCompany && (
                      <td className="py-2 px-2 text-center">
                        <button
                          type="button"
                          onClick={() =>
                            updateCompanyRows(selectedCompany.id, segment, (list) =>
                              list.filter((x) => x.id !== row.id)
                            )
                          }
                          className="p-1 text-slate-400 hover:text-red-600"
                          title="Hapus tanggal"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  // Render 1 summary panel card (Image 5 style)
  const renderDashboardPanel = (
    summary: CategorySummary,
    accentHeaderClass: string,
    isDistributorSwitcher = false
  ) => (
    <div
      key={summary.category}
      className="bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col"
    >
      <div className={`px-4 py-3.5 border-b border-slate-200 ${accentHeaderClass}`}>
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1">
            {isDistributorSwitcher ? (
              <select
                value={distributorViewMode}
                onChange={(e) =>
                  setDistributorViewMode(
                    e.target.value as 'distributor-online' | 'distributor'
                  )
                }
                className="h-8 px-2 text-xs font-bold text-blue-900 bg-white border border-blue-300 rounded"
              >
                <option value="distributor-online">DISTRIBUTOR & ONLINE</option>
                <option value="distributor">DISTRIBUTOR (TERMASUK DS)</option>
              </select>
            ) : (
              <h3 className="text-sm font-bold text-slate-900 tracking-wide">
                {summary.title}
              </h3>
            )}
            <div className="text-xs text-slate-600 tabular-nums">
              Total Realisasi: <span className="font-semibold text-slate-900">{formatPctDot(summary.totalPctRealisasi)}</span>
            </div>
          </div>

          <div className="text-right">
            <div className="text-[11px] text-slate-500">Avg Realisasi</div>
            <div className="font-mono text-lg font-bold text-slate-900 tabular-nums">
              {formatPctDot(summary.avgPctRealisasi)}
            </div>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto flex-1">
        <table className="w-full text-[11px] text-left border-collapse">
          <thead>
            <tr className="bg-slate-800 text-white font-semibold">
              <th className="py-2 px-2 text-center w-8">NO</th>
              <th className="py-2 px-2">PERUSH</th>
              <th className="py-2 px-2 text-center">TARGET vs REALISASI</th>
              <th className="py-2 px-2 text-center">TARGET vs BLM TERTAGIH</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {summary.items.map((it, idx) => (
              <tr key={`${summary.category}-${it.code}-${idx}`} className="hover:bg-slate-50">
                <td className="py-1.5 px-2 text-center font-mono text-slate-500 tabular-nums">
                  {idx + 1}
                </td>
                <td className="py-1.5 px-2 font-semibold text-slate-900 whitespace-nowrap">
                  {it.code}
                </td>
                <td
                  className={`py-1.5 px-2 text-center font-mono tabular-nums ${getTrafficLightCellClass(
                    it.pctRealisasi
                  )}`}
                >
                  {formatPctDot(it.pctRealisasi)}
                </td>
                <td className="py-1.5 px-2 text-center font-mono tabular-nums text-slate-700">
                  {formatPctDot(it.pctBlmTertagih)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-blue-50 border-t border-slate-300 font-bold text-slate-900">
              <td colSpan={2} className="py-2 px-2 text-center">
                TOTAL
              </td>
              <td className="py-2 px-2 text-center font-mono tabular-nums">
                {formatPctDot(summary.totalPctRealisasi)}
              </td>
              <td className="py-2 px-2 text-center font-mono tabular-nums">
                {formatPctDot(summary.totalPctBlmTertagih)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      <div className="px-4 py-2.5 border-t border-slate-200 bg-slate-50 flex justify-end">
        <button
          type="button"
          onClick={() => {
            setGrafikCategory(summary.category);
            setChartStyle(summary.category === 'pabrikan' ? 'full_ref' : 'target85');
            setSubTab('grafik');
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-white border border-blue-200 rounded hover:bg-blue-50 whitespace-nowrap"
        >
          <BarChart3 className="w-3.5 h-3.5" />
          Generate Grafik {summary.title}
        </button>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Module Header + Sub-tabs */}
      <section className="bg-white border border-slate-200 rounded-lg p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3 sm:gap-4">
        <div className="flex items-center gap-1.5 w-full lg:w-auto overflow-x-auto scrollbar-none pb-0.5 flex-nowrap sm:flex-wrap">
          {(
            [
              { id: 'dashboard', label: 'Dashboard Rekap Collection', icon: LayoutGrid },
              { id: 'input', label: 'Input Target & Realisasi', icon: Table2 },
              { id: 'grafik', label: 'Generate Grafik (PNG / JPG)', icon: BarChart3 },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 min-h-[38px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-blue-700 text-white'
                    : 'text-slate-700 bg-slate-100 hover:bg-slate-200'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Pengaturan Periode Global (Image 5 style) */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(Number(e.target.value))}
            className="h-9 px-2.5 font-medium bg-amber-50/70 border border-amber-300 rounded text-slate-900"
            aria-label="Bulan"
          >
            {MONTHS_ID.map((m, idx) => (
              <option key={m} value={idx + 1}>
                {m}
              </option>
            ))}
          </select>

          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            className="h-9 px-2.5 font-mono font-medium bg-amber-50/70 border border-amber-300 rounded text-slate-900"
            aria-label="Tahun"
          >
            {[2025, 2026, 2027, 2028].map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>

          {subTab !== 'input' && (
            <>
              <select
                value={effectiveDay}
                onChange={(e) => setSelectedDay(e.target.value)}
                className="h-9 px-2.5 font-mono font-medium bg-amber-50/70 border border-amber-300 rounded text-slate-900"
                aria-label="Tanggal"
              >
                {availableDays.length > 0 ? (
                  availableDays.map((d) => (
                    <option key={d} value={d}>
                      Tgl {d}
                    </option>
                  ))
                ) : (
                  <option value="26">Tgl 26</option>
                )}
              </select>

              <select
                value={jenisJudul}
                onChange={(e) =>
                  setJenisJudul(e.target.value as 'UPDATE' | 'PENCAPAIAN')
                }
                className="h-9 px-2.5 font-medium bg-amber-50/70 border border-amber-300 rounded text-slate-900"
                aria-label="Jenis"
              >
                <option value="UPDATE">UPDATE</option>
                <option value="PENCAPAIAN">PENCAPAIAN</option>
              </select>

              <label className="inline-flex items-center gap-1.5 h-9 px-2.5 bg-slate-50 border border-slate-300 rounded text-slate-800 font-medium cursor-pointer select-none whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={includeDateInTitle}
                  onChange={(e) => setIncludeDateInTitle(e.target.checked)}
                  className="w-3.5 h-3.5 rounded border-slate-300 text-blue-700 focus:ring-blue-500"
                />
                <span>Pakai Tanggal di Gambar</span>
              </label>
            </>
          )}
        </div>
      </section>

      {/* TAB 1: DASHBOARD REKAP KATEGORI (Image 1, 4, 5) */}
      {subTab === 'dashboard' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-600">
              Menampilkan rekap periode <span className="font-semibold text-slate-900">{periodTitleDate}</span> berdasarkan data input Target & Realisasi setiap perusahaan.
            </p>
            <button
              type="button"
              onClick={handleExportRekap3KategoriPng}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap"
            >
              <FileImage className="w-4 h-4" />
              Export Tabel Rekap (PNG)
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
            {renderDashboardPanel(summaries.pabrikan, 'bg-slate-100/80')}
            {renderDashboardPanel(
              summaries[distributorViewMode],
              'bg-sky-50',
              true
            )}
            {renderDashboardPanel(summaries.jasa, 'bg-rose-50/70')}
          </div>
        </div>
      )}

      {/* TAB 2: INPUT TARGET & REALISASI PERUSAHAAN (Image 2 & 3) */}
      {subTab === 'input' && (
        <div className="space-y-5">
          <section className="bg-white border border-slate-200 rounded-lg p-3.5 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4">
              <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 w-full sm:w-auto">
                <select
                  value={selectedCompany?.id || ''}
                  onChange={(e) => setSelectedCompanyId(e.target.value)}
                  className="h-9 px-3 text-xs font-semibold bg-white border border-slate-300 rounded-md text-slate-900 w-full sm:w-auto sm:min-w-64 max-w-full"
                >
                  {db.companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.kode} — {c.nama}{' '}
                      {c.hasDualSegment ? '(DS + Distributor)' : ''}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={openAddCompanyModal}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Tambah Perusahaan
                </button>

                {selectedCompany && (
                  <>
                    <button
                      type="button"
                      onClick={() => openEditCompanyModal(selectedCompany)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Atur Perusahaan & Kategori
                    </button>

                    <button
                      type="button"
                      disabled={db.companies.length <= 1}
                      onClick={() => handleDeleteCompany(selectedCompany.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-700 bg-white border border-red-200 rounded-md hover:bg-red-50 disabled:opacity-40 whitespace-nowrap"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Hapus
                    </button>
                  </>
                )}
              </div>

              {selectedCompany?.hasDualSegment && (
                <div className="inline-flex items-center p-1 bg-slate-100 rounded-md">
                  <button
                    type="button"
                    onClick={() => setDualViewMode('split')}
                    className={`px-3 py-1 text-xs font-medium rounded whitespace-nowrap ${
                      dualViewMode === 'split'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600'
                    }`}
                  >
                    Tampilkan DS + Distributor + ALL
                  </button>
                  <button
                    type="button"
                    onClick={() => setDualViewMode('all')}
                    className={`px-3 py-1 text-xs font-medium rounded whitespace-nowrap ${
                      dualViewMode === 'all'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600'
                    }`}
                  >
                    Fokus Rekap ALL
                  </button>
                </div>
              )}
            </div>

            {selectedCompany && (
              <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                <span className="font-medium text-slate-700">
                  Penarikan Otomatis ke Collection:
                </span>
                {selectedCompany.categories.map((m, idx) => (
                  <span
                    key={`${m.category}-${idx}`}
                    className="px-2 py-0.5 bg-slate-100 border border-slate-200 rounded text-slate-800 font-medium"
                  >
                    {CATEGORY_LABELS[m.category]}
                    {selectedCompany.hasDualSegment
                      ? ` (${m.source === 'ds' ? `DS → ${m.displayCode || `DS-${selectedCompany.kode}`}` : m.source === 'distributor' ? 'Distributor' : 'ALL'})`
                      : ''}
                  </span>
                ))}
              </div>
            )}
          </section>

          {selectedCompany && !selectedCompany.hasDualSegment && (
            <>
              {renderEntryTable(
                `Pencapaian Collection — ${selectedCompany.nama} (${selectedCompany.kode})`,
                getCompanyRowsForSource(selectedCompany, monthKey, 'main'),
                true,
                'main'
              )}
            </>
          )}

          {selectedCompany && selectedCompany.hasDualSegment && (
            <div className="space-y-5">
              {dualViewMode === 'split' && (
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
                  {renderEntryTable(
                    `${selectedCompany.nama} — DS`,
                    getCompanyRowsForSource(selectedCompany, monthKey, 'ds'),
                    true,
                    'ds'
                  )}
                  {renderEntryTable(
                    `${selectedCompany.nama} — Distributor`,
                    getCompanyRowsForSource(selectedCompany, monthKey, 'distributor'),
                    true,
                    'distributor'
                  )}
                </div>
              )}

              {renderEntryTable(
                `${selectedCompany.nama} — ALL (Total Otomatis DS + Distributor)`,
                getCompanyRowsForSource(selectedCompany, monthKey, 'main'),
                false,
                'main'
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: GENERATE GRAFIK & EXPORT GAMBAR PNG / JPG (Image 6 & 7) */}
      {subTab === 'grafik' && (
        <div className="space-y-5">
          <section className="bg-white border border-slate-200 rounded-lg p-3.5 sm:p-5 flex flex-wrap items-center justify-between gap-3 sm:gap-4">
            <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
              <div className="w-full sm:w-auto">
                <label className="block text-[11px] font-medium text-slate-500 mb-1">
                  Pilih Generate Collection
                </label>
                <select
                  value={grafikCategory}
                  onChange={(e) => {
                    const cat = e.target.value as CollectionCategory;
                    setGrafikCategory(cat);
                    setChartStyle(cat === 'pabrikan' ? 'full_ref' : 'target85');
                  }}
                  className="h-9 px-3 text-xs font-semibold bg-white border border-slate-300 rounded-md text-slate-900 w-full sm:w-auto max-w-full"
                >
                  <option value="distributor-online">
                    Update Collection Distributor & Online
                  </option>
                  <option value="distributor">
                    Update Collection Distributor (Termasuk DS)
                  </option>
                  <option value="pabrikan">Update Collection Pabrikan</option>
                  <option value="jasa">Update Collection Jasa</option>
                </select>
              </div>

              <div className="w-full sm:w-auto">
                <label className="block text-[11px] font-medium text-slate-500 mb-1">
                  Garis Referensi Grafik
                </label>
                <select
                  value={chartStyle}
                  onChange={(e) => setChartStyle(e.target.value as ChartStyleMode)}
                  className="h-9 px-3 text-xs bg-white border border-slate-300 rounded-md text-slate-800 w-full sm:w-auto max-w-full"
                >
                  <option value="target85">Target 85% Saja (Merah)</option>
                  <option value="full_ref">Lengkap: 85% + 50% + AVG + MAX/MIN</option>
                </select>
              </div>

              <div className="pt-0 sm:pt-4">
                <label className="inline-flex items-center gap-2 h-9 px-3 text-xs font-medium bg-slate-50 border border-slate-300 rounded-md text-slate-800 cursor-pointer select-none whitespace-nowrap hover:bg-slate-100">
                  <input
                    type="checkbox"
                    checked={includeDateInTitle}
                    onChange={(e) => setIncludeDateInTitle(e.target.checked)}
                    className="w-3.5 h-3.5 rounded border-slate-300 text-blue-700 focus:ring-blue-500"
                  />
                  <span>Sertakan Tanggal di Judul Gambar</span>
                </label>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
              <button
                type="button"
                onClick={() => handleDownloadGrafikImage('png')}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-2 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 whitespace-nowrap flex-1 sm:flex-initial"
              >
                <FileImage className="w-4 h-4" />
                Download PNG (Gambar)
              </button>
              <button
                type="button"
                onClick={() => handleDownloadGrafikImage('jpeg')}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 sm:py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap flex-1 sm:flex-initial"
              >
                <Download className="w-4 h-4" />
                Download JPG
              </button>
              <button
                type="button"
                onClick={handleDownloadGrafikPdf}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 sm:py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap flex-1 sm:flex-initial"
              >
                <FileText className="w-4 h-4" />
                Download PDF
              </button>
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2.5 text-xs text-slate-500">
              <span>
                Pratinjau Grafik — {CATEGORY_LABELS[grafikCategory]} ({periodTitleDate}) ·{' '}
                {activeGrafikSummary.items.length} perusahaan · AVG{' '}
                {formatPctDot(activeGrafikSummary.avgPctRealisasi)}
              </span>
              <span className="font-mono tabular-nums">1280 × 680 px (HD)</span>
            </div>

            <div className="border border-slate-200 rounded overflow-hidden">
              <canvas
                ref={grafikCanvasRef}
                className="w-full h-auto block"
                style={{ aspectRatio: '1280 / 680' }}
              />
            </div>
          </section>
        </div>
      )}

      {/* Modal Tambah / Edit Perusahaan Collection */}
      {showCompanyModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveCompanyModal}
            className="bg-white border border-slate-200 rounded-lg max-w-lg w-full p-4 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <h3 className="text-base font-semibold text-slate-900">
              {editingCompanyId
                ? `Atur Perusahaan — ${formKode}`
                : 'Tambah Perusahaan Collection'}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Kode PT *
                </label>
                <input
                  type="text"
                  required
                  value={formKode}
                  onChange={(e) => setFormKode(e.target.value)}
                  placeholder="Misal: HUT"
                  className="w-full h-9 px-3 text-xs font-mono uppercase border border-slate-300 rounded-md"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Nama Lengkap Perusahaan *
                </label>
                <input
                  type="text"
                  required
                  value={formNama}
                  onChange={(e) => setFormNama(e.target.value)}
                  placeholder="PT. Harmoni Utama Tekstil"
                  className="w-full h-9 px-3 text-xs border border-slate-300 rounded-md"
                />
              </div>
            </div>

            <label className="flex items-start gap-2.5 p-3 bg-slate-50 border border-slate-200 rounded-md cursor-pointer">
              <input
                type="checkbox"
                checked={formDual}
                onChange={(e) => setFormDual(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-slate-300 text-blue-700"
              />
              <span className="text-xs text-slate-700">
                <span className="font-semibold text-slate-900 block">
                  Punya 2 Bagian Input (DS + Distributor → ALL)
                </span>
                Aktifkan jika perusahaan memiliki input terpisah antara DS dan Distributor, dan otomatis menghasilkan tabel total ALL.
              </span>
            </label>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700">
                Kategori Collection (Otomatis Masuk Persentase):
              </label>
              {(
                [
                  'pabrikan',
                  'distributor-online',
                  'distributor',
                  'jasa',
                ] as CollectionCategory[]
              ).map((cat) => {
                const mapping = formCategories.find((m) => m.category === cat);
                const checked = Boolean(mapping);
                return (
                  <div
                    key={cat}
                    className={`p-2.5 border rounded-md space-y-2 ${
                      checked ? 'border-blue-300 bg-blue-50/40' : 'border-slate-200'
                    }`}
                  >
                    <label className="flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleFormCategory(cat)}
                        className="w-4 h-4 rounded border-slate-300 text-blue-700"
                      />
                      <span>{CATEGORY_LABELS[cat]}</span>
                    </label>

                    {checked && formDual && mapping && (
                      <div className="pl-6 grid grid-cols-2 gap-2">
                        <select
                          value={mapping.source}
                          onChange={(e) =>
                            updateFormCategorySource(
                              cat,
                              e.target.value as 'main' | 'ds' | 'distributor',
                              mapping.displayCode
                            )
                          }
                          className="h-8 px-2 text-xs bg-white border border-slate-300 rounded"
                        >
                          <option value="main">Ambil dari Total ALL</option>
                          <option value="ds">Ambil khusus Bagian DS</option>
                          <option value="distributor">Ambil khusus Distributor</option>
                        </select>
                        <input
                          type="text"
                          value={mapping.displayCode || ''}
                          onChange={(e) =>
                            updateFormCategorySource(cat, mapping.source, e.target.value)
                          }
                          placeholder={`Label (misal: ${
                            mapping.source === 'ds' ? `DS-${formKode || 'PT'}` : formKode || 'PT'
                          })`}
                          className="h-8 px-2 text-xs font-mono bg-white border border-slate-300 rounded"
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCompanyModal(false)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md"
              >
                Batal
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800"
              >
                <Check className="w-3.5 h-3.5" />
                Simpan Perusahaan
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
