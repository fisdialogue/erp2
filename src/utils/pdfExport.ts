import { jsPDF } from 'jspdf';
import type {
  AppSettings,
  InputanRecord,
  SemesterConfig,
  SemesterCostItem,
  SuratTugasRecord,
} from '../types';
import { formatPersen, formatRupiah, formatTanggalIndo, terbilang } from './formatters';
import { formatTanggalSuratTugas } from '../data/suratTugasSeed';

export function downloadMemoPdf(record: InputanRecord, settings: AppSettings): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 20;
  const contentWidth = pageWidth - marginX * 2;
  let y = 24;

  // Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(`MEMO TAGIHAN ${record.jenis.toUpperCase()}`, pageWidth / 2, y, { align: 'center' });
  y += 14;

  // Kepada
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.text('Kepada :', marginX, y);
  y += 6;
  doc.text('Bagian Keuangan', marginX, y);
  y += 5.5;
  record.pembagian.forEach((item) => {
    doc.text(item.namaPt, marginX, y);
    y += 5.2;
  });

  y += 6;
  const introText = `Melalui memo ini, kami informasikan beban ${record.jenis.toLowerCase()} ${record.alamat} yang harus dibayarkan oleh masing-masing perusahaan.`;
  const wrappedIntro = doc.splitTextToSize(introText, contentWidth);
  doc.text(wrappedIntro, marginX, y);
  y += wrappedIntro.length * 5.2 + 6;

  // Metadata rows
  const valX = marginX + 58;
  doc.text('ID Pelanggan :', marginX, y);
  doc.text(record.idPelanggan || '-', valX, y);
  y += 5.8;

  doc.text('Atas Nama :', marginX, y);
  doc.text(record.namaId || '-', valX, y);
  y += 5.8;

  doc.text(`Tagihan Bulan ${record.bulan}`, marginX, y);
  doc.setFont('helvetica', 'bold');
  doc.text(formatRupiah(record.total), valX, y);
  doc.setFont('helvetica', 'normal');
  y += 10;

  // Table
  const col1 = 85;
  const col2 = 34;
  const col3 = contentWidth - col1 - col2;
  const rowHeight = 7.2;

  const drawRow = (c1: string, c2: string, c3: string, bold = false) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.rect(marginX, y, col1, rowHeight);
    doc.rect(marginX + col1, y, col2, rowHeight);
    doc.rect(marginX + col1 + col2, y, col3, rowHeight);

    const textY = y + 5;
    doc.text(c1, bold && c1 === 'Nama' ? marginX + col1 / 2 : marginX + 2.5, textY, {
      align: bold && c1 === 'Nama' ? 'center' : 'left',
    });
    doc.text(c2, marginX + col1 + col2 / 2, textY, { align: 'center' });
    doc.text(
      c3,
      bold && c3 === 'Tagihan' ? marginX + col1 + col2 + col3 / 2 : marginX + contentWidth - 2.5,
      textY,
      { align: bold && c3 === 'Tagihan' ? 'center' : 'right' }
    );
    y += rowHeight;
  };

  drawRow('Nama', '%', 'Tagihan', true);
  record.pembagian.forEach((item) => {
    drawRow(item.namaPt, formatPersen(item.persentase), formatRupiah(item.nominal), false);
  });
  drawRow('TOTAL', '100%', formatRupiah(record.total), true);

  y += 11;
  const closingText = 'Demikian memo ini kami buat. Atas perhatian dan kerjasamanya, kami ucapkan terimakasih.';
  const wrappedClosing = doc.splitTextToSize(closingText, contentWidth);
  doc.text(wrappedClosing, marginX, y);
  y += wrappedClosing.length * 5.2 + 8;

  doc.text(`${settings.kotaPenandatangan}, ${formatTanggalIndo(record.tglInput)}`, marginX, y);
  y += 22;
  doc.text(settings.namaPenandatangan, marginX, y);

  const safeJenis = record.jenis.replace(/[^a-zA-Z0-9_-]/g, '_');
  doc.save(`Memo_${record.no}_${record.kode}_${safeJenis}.pdf`);
}

export function downloadKwitansiPdf(
  record: InputanRecord,
  settings: AppSettings,
  singleIndex?: number
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 16;
  const boxWidth = pageWidth - marginX * 2;
  const boxHeight = 82;

  const items =
    singleIndex !== undefined && record.pembagian[singleIndex]
      ? [record.pembagian[singleIndex]]
      : record.pembagian;

  const tglText = `${settings.kotaPenandatangan}, ${formatTanggalIndo(record.tglInput)}`;

  items.forEach((item, idx) => {
    const slotOnPage = idx % 3;
    if (idx > 0 && slotOnPage === 0) {
      doc.addPage();
    }
    const topY = 16 + slotOnPage * (boxHeight + 10);

    // Outer box
    doc.setLineWidth(0.35);
    doc.rect(marginX, topY, boxWidth, boxHeight);

    // Title
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('KUITANSI', pageWidth / 2, topY + 8, { align: 'center' });

    // No Memo
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.text(item.noMemo, marginX + 5, topY + 17);

    const labelX = marginX + 5;
    const colonX = marginX + 41;
    const valX = marginX + 45;
    const maxValWidth = boxWidth - 50;

    let rowY = topY + 28;
    doc.text('Sudah terima dari', labelX, rowY);
    doc.text(':', colonX, rowY);
    doc.setFont('helvetica', 'bold');
    doc.text(item.namaPt, valX, rowY);

    rowY += 7;
    doc.setFont('helvetica', 'normal');
    doc.text('Banyaknya uang', labelX, rowY);
    doc.text(':', colonX, rowY);
    const words = doc.splitTextToSize(terbilang(item.nominal), maxValWidth);
    doc.text(words, valX, rowY);

    rowY += Math.max(words.length * 4.8, 6.5) + 1.5;
    doc.text('Untuk Pembayaran', labelX, rowY);
    doc.text(':', colonX, rowY);
    doc.text(`Pembayaran ${record.jenis} Bulan ${record.bulan}`, valX, rowY);

    // Signature city + date
    doc.text(tglText, marginX + boxWidth - 10, topY + 58, { align: 'right' });

    // Amount bottom-left
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.text('Jumlah Rp.', labelX, topY + 73);
    doc.text(formatRupiah(item.nominal), valX, topY + 73);
  });

  const suffix = singleIndex !== undefined && items[0] ? `_PT${singleIndex + 1}` : '_SemuaPT';
  doc.save(`Kwitansi_${record.no}_${record.kode}${suffix}.pdf`);
}

export function downloadMemoUtilitasPdf(
  config: SemesterConfig,
  costs: SemesterCostItem[],
  selectedGedung: string
): void {
  // Group costs by Gedung preserving order
  const gedungOrder: string[] = [];
  const gedungMap = new Map<string, SemesterCostItem[]>();
  costs.forEach((c) => {
    const g = c.gedung?.trim() || `Cab. ${config.area}`;
    if (!gedungMap.has(g)) {
      gedungOrder.push(g);
      gedungMap.set(g, []);
    }
    gedungMap.get(g)!.push(c);
  });

  const getCompaniesForGedung = (gedung: string, gCosts: SemesterCostItem[]) => {
    const explicitIds = config.gedungCompanies?.[gedung];
    if (explicitIds && explicitIds.length > 0) {
      const filtered = explicitIds
        .map((id) => config.companies.find((c) => c.id === id))
        .filter((c): c is NonNullable<typeof c> => Boolean(c));
      if (filtered.length > 0) return filtered;
    }
    const activeIds = new Set<string>();
    gCosts.forEach((c) => {
      Object.entries(c.allocations || {}).forEach(([cid, pct]) => {
        if ((Number(pct) || 0) > 0) activeIds.add(cid);
      });
    });
    const matched = config.companies.filter((c) => activeIds.has(c.id));
    return matched.length > 0 ? matched : config.companies;
  };

  const maxPts = gedungOrder.reduce((max, g) => {
    const list = getCompaniesForGedung(g, gedungMap.get(g) || []);
    return Math.max(max, list.length);
  }, 0);

  const doc = new jsPDF({
    orientation: maxPts > 8 ? 'landscape' : 'portrait',
    unit: 'mm',
    format: 'a4',
  });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2;
  let y = 14;

  // Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('MEMO UTILITAS', pageWidth / 2, y, { align: 'center' });
  y += 7;

  // Top metadata
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  const metaRows: Array<[string, string]> = [
    ['Nomor', `: ${config.memoNomor}`],
    ['Tanggal', `: ${formatTanggalIndo(config.memoTanggal)}`],
    ['Dari', `: ${config.memoDari}`],
    ['Kepada', ':'],
  ];
  metaRows.forEach(([k, v]) => {
    doc.text(k, marginX, y);
    doc.text(v, marginX + 22, y);
    y += 3.8;
  });

  doc.text('Bagian Keuangan', marginX, y);
  y += 3.6;
  config.companies.forEach((c) => {
    doc.text(c.namaPt, marginX, y);
    y += 3.5;
  });
  doc.text('Di Tempat', marginX, y);
  y += 5;

  doc.text('Dengan Hormat,', marginX, y);
  y += 3.8;
  const intro = `Bersama ini kami ajukan biaya utilitas Cabang ${config.area}${
    selectedGedung !== 'ALL' ? ` (${selectedGedung})` : ''
  } periode ${config.periodeLabel} (periode tagihan bukan pembayaran) yang beralamat :`;
  const wrappedIntro = doc.splitTextToSize(intro, contentWidth);
  doc.text(wrappedIntro, marginX, y);
  y += wrappedIntro.length * 3.6 + 1.5;

  // Numbered addresses per Gedung (if configured)
  const addressEntries = gedungOrder
    .map((g) => config.gedungAddresses?.[g]?.trim() || '')
    .filter(Boolean);
  if (addressEntries.length > 0) {
    addressEntries.forEach((addr, idx) => {
      const wrappedAddr = doc.splitTextToSize(`${idx + 1}. ${addr}`, contentWidth);
      doc.text(wrappedAddr, marginX, y);
      y += wrappedAddr.length * 3.5 + 0.5;
    });
    y += 3;
  } else if (config.alamat) {
    const wrappedAddr = doc.splitTextToSize(config.alamat, contentWidth);
    doc.text(wrappedAddr, marginX, y);
    y += wrappedAddr.length * 3.5 + 3;
  }

  // Separate Table per Gedung (matching image_7ce3c26e.png)
  gedungOrder.forEach((gedung) => {
    const gCosts = gedungMap.get(gedung) || [];
    const ptCols = getCompaniesForGedung(gedung, gCosts);

    const fixedCols = [
      { label: 'Nama ID', w: 28 },
      { label: 'ID', w: 23 },
      { label: 'Utilitas', w: 26 },
      { label: 'Jumlah Pembayaran/Bulan', w: 26 },
    ];
    const fixedSum = fixedCols.reduce((a, c) => a + c.w, 0);
    const remainingW = contentWidth - fixedSum;
    const ptColW = Math.min(20, Math.max(13, remainingW / Math.max(1, ptCols.length)));
    const tableW = fixedSum + ptColW * ptCols.length;

    if (y + 24 > pageHeight - 20) {
      doc.addPage();
      y = 14;
    }

    // Building title
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text(gedung, marginX, y);
    y += 2.2;

    // 2-row Header: Fixed cols span 2 rows, "Dibebankan" spans ptCols on row 1, ptCodes on row 2
    const hRow1 = 4.5;
    const hRow2 = 4.5;
    const hTotal = hRow1 + hRow2;

    doc.setFontSize(6.8);
    let x = marginX;
    fixedCols.forEach((c) => {
      doc.rect(x, y, c.w, hTotal);
      const lines = doc.splitTextToSize(c.label, c.w - 2);
      const startY = lines.length > 1 ? y + 3.4 : y + 5.5;
      doc.text(lines, x + 1.5, startY);
      x += c.w;
    });

    // Dibebankan span header
    doc.rect(x, y, ptColW * ptCols.length, hRow1);
    doc.text('Dibebankan', x + (ptColW * ptCols.length) / 2, y + 3.2, { align: 'center' });

    ptCols.forEach((pt) => {
      doc.rect(x, y + hRow1, ptColW, hRow2);
      doc.text(pt.kodePt, x + ptColW / 2, y + hRow1 + 3.2, { align: 'center' });
      x += ptColW;
    });
    y += hTotal;

    const ptTotals: Record<string, number> = {};
    ptCols.forEach((pt) => {
      ptTotals[pt.id] = 0;
    });
    let gGrand = 0;

    doc.setFontSize(6.5);
    gCosts.forEach((cost) => {
      const activeAllocs = cost.allocations || {};
      const activeNominals = cost.nominalAllocations || {};
      const activeCount = ptCols.filter(
        (pt) =>
          (Number(activeAllocs[pt.id]) || 0) > 0 ||
          (Number(activeNominals[pt.id]) || 0) > 0
      ).length;
      const hasSplit = activeCount > 1;
      const rowH = hasSplit ? 7.6 : 4.5;

      if (y + rowH > pageHeight - 18) {
        doc.addPage();
        y = 14;
      }

      gGrand += Number(cost.jumlahBayar) || 0;

      let rx = marginX;
      const drawCell = (w: number, text: string, align: 'left' | 'right' = 'left') => {
        doc.rect(rx, y, w, rowH);
        const tx = align === 'right' ? rx + w - 1.2 : rx + 1.2;
        const truncated = doc.splitTextToSize(text || '', w - 2)[0] || '';
        doc.text(truncated, tx, y + (hasSplit ? 4.8 : 3.2), { align });
        rx += w;
      };

      doc.setFont('helvetica', 'normal');
      drawCell(fixedCols[0].w, cost.namaId, 'left');
      drawCell(fixedCols[1].w, cost.idPelanggan, 'left');
      drawCell(fixedCols[2].w, cost.keterangan, 'left');
      drawCell(fixedCols[3].w, formatRupiah(cost.jumlahBayar), 'right');

      ptCols.forEach((pt) => {
        const pct = Number(activeAllocs[pt.id]) || 0;
        const hasExactNom = activeNominals[pt.id] !== undefined;
        const share = hasExactNom
          ? Number(activeNominals[pt.id]) || 0
          : Math.round(((Number(cost.jumlahBayar) || 0) * pct) / 100);
        ptTotals[pt.id] += share;

        if ((pct > 0 || share > 0) && hasSplit) {
          // Top nominal, bottom shaded %
          doc.rect(rx, y, ptColW, 3.8);
          doc.text(formatRupiah(share), rx + ptColW - 1.2, y + 2.8, { align: 'right' });

          doc.setFillColor(200, 200, 200);
          doc.rect(rx, y + 3.8, ptColW, 3.8, 'FD');
          doc.text(`${formatPersen(pct)}`, rx + ptColW - 1.2, y + 6.6, { align: 'right' });
        } else {
          doc.rect(rx, y, ptColW, rowH);
          if (pct > 0 || share > 0) {
            doc.text(formatRupiah(share), rx + ptColW - 1.2, y + 3.2, { align: 'right' });
          }
        }
        rx += ptColW;
      });

      y += rowH;
    });

    // TOTAL row
    const totalH = 4.8;
    doc.setFont('helvetica', 'bold');
    const totalLabelW = fixedCols[0].w + fixedCols[1].w + fixedCols[2].w;
    doc.rect(marginX, y, totalLabelW, totalH);
    doc.text('TOTAL', marginX + totalLabelW / 2, y + 3.3, { align: 'center' });

    let tx = marginX + totalLabelW;
    doc.rect(tx, y, fixedCols[3].w, totalH);
    doc.text(formatRupiah(gGrand), tx + fixedCols[3].w - 1.2, y + 3.3, { align: 'right' });
    tx += fixedCols[3].w;

    ptCols.forEach((pt) => {
      doc.rect(tx, y, ptColW, totalH);
      doc.text(formatRupiah(ptTotals[pt.id] || 0), tx + ptColW - 1.2, y + 3.3, {
        align: 'right',
      });
      tx += ptColW;
    });

    // Keep tableW referenced cleanly
    if (tableW > 0) {
      y += totalH + 5;
    }
  });

  // Notes & Closing
  if (y + 30 > pageHeight - 15) {
    doc.addPage();
    y = 14;
  }
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  if (config.notes.length > 0) {
    config.notes.forEach((note) => {
      const wrapped = doc.splitTextToSize(note, contentWidth);
      if (y + wrapped.length * 3.4 > pageHeight - 20) {
        doc.addPage();
        y = 14;
      }
      doc.text(wrapped, marginX, y);
      y += wrapped.length * 3.4 + 1.5;
    });
  }

  y += 2;
  doc.text(
    'Demikian yang dapat kami sampaikan, atas perhatian dan kerjasamanya kami ucapkan terima kasih.',
    marginX,
    y
  );
  y += 6;
  doc.text(`${config.memoKota}, ${formatTanggalIndo(config.memoTanggal)}`, marginX, y);
  y += 12;
  doc.text(config.memoPenandatangan, marginX, y);

  const safeArea = config.area.replace(/[^a-zA-Z0-9_-]/g, '_');
  doc.save(`Memo_Utilitas_${safeArea}_${config.tahun}.pdf`);
}

export function downloadSuratTugasPdf(record: SuratTugasRecord): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 16;
  const boxW = pageWidth - marginX * 2;
  const leftHeaderW = 54;
  const rightHeaderW = boxW - leftHeaderW;
  const labelW = 28;
  const valW = rightHeaderW - labelW;

  const topY = 18;
  const headerH = 26;
  const rowTitleH = 12;
  const rowMetaH = 7;

  // Outer Frame (matching Gambar 3, 4, 5)
  const outerH = 218;
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.45);
  doc.rect(marginX, topY, boxW, outerH);

  // Header Left Cell (FINANCE SUPPORT / Departement)
  doc.rect(marginX, topY, leftHeaderW, headerH);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.text((record.departement || 'FINANCE SUPPORT').toUpperCase(), marginX + leftHeaderW / 2, topY + 15, {
    align: 'center',
  });

  // Header Right Top (SURAT TUGAS)
  const rx = marginX + leftHeaderW;
  doc.rect(rx, topY, rightHeaderW, rowTitleH);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('SURAT TUGAS', rx + rightHeaderW / 2, topY + 8.5, { align: 'center' });

  // Header Right Row 2 (Nomor)
  const yRow2 = topY + rowTitleH;
  doc.rect(rx, yRow2, labelW, rowMetaH);
  doc.rect(rx + labelW, yRow2, valW, rowMetaH);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('Nomor', rx + 2.5, yRow2 + 4.8);
  doc.text(record.noSurat || '-', rx + labelW + 3, yRow2 + 4.8);

  // Header Right Row 3 (Tanggal)
  const yRow3 = yRow2 + rowMetaH;
  doc.rect(rx, yRow3, labelW, rowMetaH);
  doc.rect(rx + labelW, yRow3, valW, rowMetaH);
  doc.text('Tanggal', rx + 2.5, yRow3 + 4.8);
  doc.text(formatTanggalSuratTugas(record.tanggal), rx + labelW + 3, yRow3 + 4.8);

  // Body Text
  const bodyX = marginX + 6;
  const bodyMaxW = boxW - 12;
  let y = topY + headerH + 10;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('Kepada Yth.', bodyX, y);
  y += 5.5;
  doc.text('Bapak/Ibu Pimpinan', bodyX, y);
  y += 5.5;
  doc.text(record.perusahaanNama || record.perusahaanKode, bodyX, y);
  y += 5.5;
  doc.text('Di tempat', bodyX, y);
  y += 11;

  doc.text('Dengan hormat,', bodyX, y);
  y += 10;

  const deptText = record.departement || 'Finance Support';
  const bodyParagraph = `Kami dari team ${deptText}, akan membantu mengevaluasi Kegiatan Operasional yang berkaitan dengan ${record.keperluan} pada Perusahaan yang Bapak/Ibu pimpin. Adapun nama anggota yang akan melakukan kunjungan sebagai berikut :`;
  const wrappedBody = doc.splitTextToSize(bodyParagraph, bodyMaxW);
  doc.text(wrappedBody, bodyX, y);
  y += wrappedBody.length * 5 + 5;

  // Members Table
  const cNo = 12;
  const cNama = 68;
  const cNik = 40;
  const cJab = bodyMaxW - cNo - cNama - cNik;
  const mRowH = 7;

  const drawMemberRow = (
    c1: string,
    c2: string,
    c3: string,
    c4: string,
    isHeader = false
  ) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.rect(bodyX, y, cNo, mRowH);
    doc.rect(bodyX + cNo, y, cNama, mRowH);
    doc.rect(bodyX + cNo + cNama, y, cNik, mRowH);
    doc.rect(bodyX + cNo + cNama + cNik, y, cJab, mRowH);

    const ty = y + 4.8;
    doc.text(c1, bodyX + cNo / 2, ty, { align: 'center' });
    doc.text(c2, bodyX + cNo + cNama / 2, ty, { align: 'center' });
    doc.text(c3, bodyX + cNo + cNama + cNik / 2, ty, { align: 'center' });
    doc.text(c4, bodyX + cNo + cNama + cNik + cJab / 2, ty, {
      align: 'center',
    });
    if (isHeader) {
      // Keep clean regular/medium alignment like Gambar 3/4/5
    }
    y += mRowH;
  };

  drawMemberRow('No', 'Nama Karyawan', 'NIK', 'Jabatan', true);
  record.members.forEach((mem, idx) => {
    drawMemberRow(String(idx + 1), mem.nama, mem.nik || '-', mem.jabatan);
  });

  y += 10;
  const close1 = `Kami mohon kerjasama Bapak/Ibu pada saat kunjungan team ${deptText} selama proses Evaluasi tersebut berlangsung.`;
  const wrappedClose1 = doc.splitTextToSize(close1, bodyMaxW);
  doc.setFontSize(10);
  doc.text(wrappedClose1, bodyX, y);
  y += wrappedClose1.length * 5 + 5;

  doc.text(
    'Demikian hal ini kami sampaikan, atas perhatian dan kerjasamanya kami ucapkan terima kasih.',
    bodyX,
    y
  );

  // Signature block (aligned left-center like Gambar 3/4/5)
  const sigCenterX = bodyX + 32;
  y += 22;
  doc.text('Menugaskan,', sigCenterX, y, { align: 'center' });
  y += 24;
  doc.text(record.atasanNama || 'Susy Ferawaty', sigCenterX, y, { align: 'center' });
  y += 5.5;
  doc.text(record.atasanJabatan || 'Manager Finance Support', sigCenterX, y, {
    align: 'center',
  });

  const safeNoSurat = (record.noSurat || `ST_${record.no}`).replace(/[^a-zA-Z0-9_-]/g, '_');
  doc.save(`Surat_Tugas_${safeNoSurat}.pdf`);
}

