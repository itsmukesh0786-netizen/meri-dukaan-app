import { jsPDF } from 'jspdf';
import { Sale, ShopSettings, formatCurrency, BILL_FOOTER_SUBLINE, resolveBillSlogan } from './billing';

export const A4_WIDTH_MM = 210;
export const A4_HEIGHT_MM = 297;

// 200 DPI A4 canvas dimensions (exact 210:297 portrait aspect ratio)
const CANVAS_WIDTH_PX = 1654;
const CANVAS_HEIGHT_PX = 2339;
const FONT_STACK = '"Noto Sans Devanagari", "Plus Jakarta Sans", "Kohinoor Devanagari", "Mangal", system-ui, sans-serif';

export interface InvoicePdfRow {
  index: number;
  name: string;
  qtyText: string;
  rateText: string;
  totalText: string;
}

export interface InvoicePdfData {
  filename: string;
  shopName: string;
  shopAddress: string;
  shopPhone: string;
  shopGst: string;
  invoiceNo: string;
  dateTimeText: string;
  cashierName: string;
  customerName: string;
  customerPhone: string;
  paymentMode: string;
  items: InvoicePdfRow[];
  subtotalText: string;
  discountAmount: number;
  discountText: string;
  grandTotalText: string;
  paidText: string;
  dueAmount: number;
  dueText: string;
  sloganLine: string;
  footerSubline: string;
}

export interface GeneratedInvoicePdf {
  blob: Blob;
  file: File;
  filename: string;
  pageCount: number;
  widthMm: number;
  heightMm: number;
}

export type SharePdfResult =
  | { status: 'shared'; filename: string; message: string }
  | { status: 'downloaded_fallback'; filename: string; message: string }
  | { status: 'cancelled'; filename: string; message: string };

/**
 * Produces a safe PDF filename based on the bill/invoice number (e.g. MD-20261215-001.pdf).
 */
export function sanitizePdfFilename(invoiceNo: string): string {
  const cleaned = (invoiceNo || '')
    .trim()
    .replace(/[<>:"/\\|?*\u0000-\u001F]/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  const base = cleaned || 'invoice';
  return base.toLowerCase().endsWith('.pdf') ? base : `${base}.pdf`;
}

/**
 * Formats all bill fields cleanly for A4 PDF generation.
 */
export function buildInvoicePdfData(sale: Sale, settings: ShopSettings): InvoicePdfData {
  const dateObj = new Date(sale.date);
  const dateTimeText = Number.isNaN(dateObj.getTime())
    ? String(sale.date || '')
    : dateObj.toLocaleString('hi-IN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });

  const items: InvoicePdfRow[] = (sale.items || []).map((item, idx) => ({
    index: idx + 1,
    name: item.name || 'सामान',
    qtyText: `${item.qty} ${item.unit || ''}`.trim(),
    rateText: formatCurrency(item.price),
    totalText: formatCurrency(item.price * item.qty),
  }));

  return {
    filename: sanitizePdfFilename(sale.invoiceNo),
    shopName: (settings.shopName || 'मेरी दुकान').trim(),
    shopAddress: (settings.address || '').trim(),
    shopPhone: (settings.phone || '').trim(),
    shopGst: (settings.gst || '').trim(),
    invoiceNo: sale.invoiceNo || 'N/A',
    dateTimeText,
    cashierName: (sale.userName || 'स्टाफ').trim(),
    customerName: (sale.customerName || 'नकद ग्राहक').trim(),
    customerPhone: (sale.customerPhone || '').trim(),
    paymentMode: sale.paymentMode || 'नकद',
    items,
    subtotalText: formatCurrency(sale.subtotal || 0),
    discountAmount: Math.max(0, sale.discount || 0),
    discountText: formatCurrency(Math.max(0, sale.discount || 0)),
    grandTotalText: formatCurrency(sale.total || 0),
    paidText: formatCurrency(sale.paid || 0),
    dueAmount: Math.max(0, sale.due || 0),
    dueText: formatCurrency(Math.max(0, sale.due || 0)),
    sloganLine: resolveBillSlogan(settings.billSlogan),
    footerSubline: BILL_FOOTER_SUBLINE,
  };
}

/**
 * Wait briefly for web fonts (Noto Sans Devanagari) to finish loading without hanging offline.
 */
async function waitForFontsReady(timeoutMs = 1500): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  try {
    await Promise.race([
      document.fonts.ready,
      new Promise<void>((resolve) => setTimeout(resolve, timeoutMs)),
    ]);
  } catch {
    // Ignore font readiness errors and fall back to system Devanagari fonts
  }
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const clean = (text || '').trim();
  if (!clean) return [''];
  const words = clean.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      // If a single long word exceeds maxWidth, break by grapheme/character chunks
      if (ctx.measureText(word).width > maxWidth) {
        let chunk = '';
        for (const ch of Array.from(word)) {
          if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
            lines.push(chunk);
            chunk = ch;
          } else {
            chunk += ch;
          }
        }
        current = chunk;
      } else {
        current = word;
      }
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [''];
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function createA4Canvas(): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = CANVAS_WIDTH_PX;
  canvas.height = CANVAS_HEIGHT_PX;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context उपलब्ध नहीं है।');
  }
  // White A4 background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, CANVAS_WIDTH_PX, CANVAS_HEIGHT_PX);
  ctx.textBaseline = 'top';
  return { canvas, ctx };
}

/**
 * Renders the complete A4 invoice across 1 or more A4 canvases using native browser HarfBuzz
 * Devanagari shaping, then packs them into a real A4 (210mm x 297mm) PDF via jsPDF.
 */
export async function generateInvoiceA4Pdf(
  sale: Sale,
  settings: ShopSettings
): Promise<GeneratedInvoicePdf> {
  await waitForFontsReady();

  const data = buildInvoicePdfData(sale, settings);
  const marginX = 110; // ~14mm side margins
  const contentW = CANVAS_WIDTH_PX - marginX * 2; // 1434px
  const footerReserveY = CANVAS_HEIGHT_PX - 230;

  // Table column geometry (total = 1434px)
  const colSnW = 86;
  const colNameW = 688;
  const colQtyW = 210;
  const colRateW = 215;
  const colTotalW = contentW - colSnW - colNameW - colQtyW - colRateW; // 235px

  const colSnX = marginX;
  const colNameX = colSnX + colSnW;
  const colQtyX = colNameX + colNameW;
  const colRateX = colQtyX + colQtyW;
  const colTotalX = colRateX + colRateW;

  const pages: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D }[] = [];

  const drawTableHeader = (ctx: CanvasRenderingContext2D, y: number): number => {
    const headerH = 66;
    drawRoundedRect(ctx, marginX, y, contentW, headerH, 10);
    ctx.fillStyle = '#065f46';
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = `700 26px ${FONT_STACK}`;

    ctx.textAlign = 'center';
    ctx.fillText('क्र.', colSnX + colSnW / 2, y + 18);

    ctx.textAlign = 'left';
    ctx.fillText('सामान का विवरण (Item)', colNameX + 18, y + 18);

    ctx.textAlign = 'center';
    ctx.fillText('मात्रा (Qty)', colQtyX + colQtyW / 2, y + 18);

    ctx.textAlign = 'right';
    ctx.fillText('दर (Rate)', colRateX + colRateW - 18, y + 18);
    ctx.fillText('कुल राशि (Total)', colTotalX + colTotalW - 18, y + 18);

    ctx.textAlign = 'left';
    return y + headerH;
  };

  const startFirstPage = (): { ctx: CanvasRenderingContext2D; y: number } => {
    const page = createA4Canvas();
    pages.push(page);
    const { ctx } = page;

    // Top emerald accent ribbon
    ctx.fillStyle = '#047857';
    ctx.fillRect(0, 0, CANVAS_WIDTH_PX, 22);

    let y = 64;

    // Right badge: A4 INVOICE / बिल रसीद
    const badgeW = 420;
    const badgeH = 114;
    const badgeX = marginX + contentW - badgeW;
    drawRoundedRect(ctx, badgeX, y, badgeW, badgeH, 16);
    ctx.fillStyle = '#ecfdf5';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#a7f3d0';
    ctx.stroke();

    ctx.fillStyle = '#065f46';
    ctx.font = `800 30px ${FONT_STACK}`;
    ctx.textAlign = 'right';
    ctx.fillText('बिल रसीद / INVOICE', badgeX + badgeW - 24, y + 18);

    ctx.fillStyle = '#0f172a';
    ctx.font = `700 26px ${FONT_STACK}`;
    ctx.fillText(`#${data.invoiceNo}`, badgeX + badgeW - 24, y + 64, badgeW - 48);

    // Left: Shop Header details
    ctx.textAlign = 'left';
    const shopMaxW = contentW - badgeW - 36;

    ctx.fillStyle = '#064e3b';
    ctx.font = `800 48px ${FONT_STACK}`;
    const shopNameLines = wrapText(ctx, data.shopName, shopMaxW);
    let shopY = y;
    for (const line of shopNameLines) {
      ctx.fillText(line, marginX, shopY);
      shopY += 58;
    }

    ctx.fillStyle = '#475569';
    ctx.font = `500 24px ${FONT_STACK}`;
    if (data.shopAddress) {
      const addrLines = wrapText(ctx, data.shopAddress, shopMaxW);
      for (const line of addrLines) {
        ctx.fillText(line, marginX, shopY);
        shopY += 34;
      }
    }
    if (data.shopPhone) {
      ctx.fillText(`फोन: ${data.shopPhone}`, marginX, shopY);
      shopY += 34;
    }
    if (data.shopGst) {
      ctx.fillStyle = '#1e293b';
      ctx.font = `700 24px ${FONT_STACK}`;
      ctx.fillText(`GSTIN: ${data.shopGst}`, marginX, shopY);
      shopY += 34;
    }

    y = Math.max(shopY + 18, y + badgeH + 26);

    // Horizontal divider
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(marginX, y);
    ctx.lineTo(marginX + contentW, y);
    ctx.stroke();

    y += 28;

    // Metadata Info Box (Customer + Bill Details)
    const metaPad = 26;
    const halfW = (contentW - 28) / 2;
    const leftLines: { label: string; value: string; bold?: boolean }[] = [
      { label: 'ग्राहक का नाम:', value: data.customerName, bold: true },
    ];
    if (data.customerPhone) {
      leftLines.push({ label: 'मोबाइल नंबर:', value: data.customerPhone });
    }
    leftLines.push({ label: 'कैशियर:', value: data.cashierName });

    const rightLines: { label: string; value: string; bold?: boolean }[] = [
      { label: 'बिल संख्या:', value: data.invoiceNo, bold: true },
      { label: 'दिनांक व समय:', value: data.dateTimeText },
      { label: 'भुगतान प्रकार:', value: data.paymentMode, bold: true },
    ];

    const maxMetaRows = Math.max(leftLines.length, rightLines.length);
    const metaH = metaPad * 2 + 34 + maxMetaRows * 42;

    // Left Card
    drawRoundedRect(ctx, marginX, y, halfW, metaH, 14);
    ctx.fillStyle = '#f8fafc';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#e2e8f0';
    ctx.stroke();

    // Right Card
    const rightCardX = marginX + halfW + 28;
    drawRoundedRect(ctx, rightCardX, y, halfW, metaH, 14);
    ctx.fillStyle = '#f8fafc';
    ctx.fill();
    ctx.strokeStyle = '#e2e8f0';
    ctx.stroke();

    // Card Headings
    ctx.fillStyle = '#047857';
    ctx.font = `800 22px ${FONT_STACK}`;
    ctx.fillText('ग्राहक व स्टाफ विवरण', marginX + metaPad, y + metaPad - 2);
    ctx.fillText('बिल विवरण (Invoice Details)', rightCardX + metaPad, y + metaPad - 2);

    const drawMetaRows = (
      startX: number,
      rows: { label: string; value: string; bold?: boolean }[]
    ) => {
      let ry = y + metaPad + 38;
      for (const row of rows) {
        ctx.fillStyle = '#64748b';
        ctx.font = `600 23px ${FONT_STACK}`;
        ctx.textAlign = 'left';
        ctx.fillText(row.label, startX + metaPad, ry);

        ctx.fillStyle = '#0f172a';
        ctx.font = `${row.bold ? '700' : '500'} 23px ${FONT_STACK}`;
        ctx.textAlign = 'right';
        ctx.fillText(row.value, startX + halfW - metaPad, ry, halfW - metaPad * 2 - 195);
        ry += 42;
      }
      ctx.textAlign = 'left';
    };

    drawMetaRows(marginX, leftLines);
    drawMetaRows(rightCardX, rightLines);

    y += metaH + 34;
    y = drawTableHeader(ctx, y);

    return { ctx, y };
  };

  const startContinuationPage = (pageNum: number): { ctx: CanvasRenderingContext2D; y: number } => {
    const page = createA4Canvas();
    pages.push(page);
    const { ctx } = page;

    ctx.fillStyle = '#047857';
    ctx.fillRect(0, 0, CANVAS_WIDTH_PX, 18);

    let y = 56;
    ctx.fillStyle = '#064e3b';
    ctx.font = `800 32px ${FONT_STACK}`;
    ctx.textAlign = 'left';
    ctx.fillText(data.shopName, marginX, y);

    ctx.fillStyle = '#475569';
    ctx.font = `600 24px ${FONT_STACK}`;
    ctx.textAlign = 'right';
    ctx.fillText(`बिल #${data.invoiceNo} · पृष्ठ ${pageNum}`, marginX + contentW, y + 6);
    ctx.textAlign = 'left';

    y += 58;
    y = drawTableHeader(ctx, y);
    return { ctx, y };
  };

  // Start rendering
  let { ctx, y } = startFirstPage();

  // Render Item Rows
  for (let i = 0; i < data.items.length; i++) {
    const item = data.items[i];
    ctx.font = `600 25px ${FONT_STACK}`;
    const nameLines = wrapText(ctx, item.name, colNameW - 36);
    const lineH = 34;
    const rowPadY = 18;
    const rowH = Math.max(62, nameLines.length * lineH + rowPadY * 2);

    // Paginate if row doesn't fit cleanly above footer zone
    if (y + rowH > footerReserveY) {
      const next = startContinuationPage(pages.length + 1);
      ctx = next.ctx;
      y = next.y;
    }

    // Alternating row fill
    ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#f8fafc';
    ctx.fillRect(marginX, y, contentW, rowH);

    // Row bottom border
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(marginX, y + rowH);
    ctx.lineTo(marginX + contentW, y + rowH);
    ctx.stroke();

    // Subtle vertical outer borders
    ctx.beginPath();
    ctx.moveTo(marginX, y);
    ctx.lineTo(marginX, y + rowH);
    ctx.moveTo(marginX + contentW, y);
    ctx.lineTo(marginX + contentW, y + rowH);
    ctx.stroke();

    const textMidY = y + (rowH - 28) / 2;

    // Serial No
    ctx.fillStyle = '#64748b';
    ctx.font = `600 24px ${FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.fillText(String(item.index), colSnX + colSnW / 2, textMidY);

    // Item Name (multi-line)
    ctx.fillStyle = '#0f172a';
    ctx.font = `600 25px ${FONT_STACK}`;
    ctx.textAlign = 'left';
    let nameY = y + rowPadY;
    for (const line of nameLines) {
      ctx.fillText(line, colNameX + 18, nameY);
      nameY += lineH;
    }

    // Quantity
    ctx.fillStyle = '#334155';
    ctx.font = `600 24px ${FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.fillText(item.qtyText, colQtyX + colQtyW / 2, textMidY);

    // Rate
    ctx.fillStyle = '#334155';
    ctx.font = `600 24px ${FONT_STACK}`;
    ctx.textAlign = 'right';
    ctx.fillText(item.rateText, colRateX + colRateW - 18, textMidY);

    // Line Total
    ctx.fillStyle = '#0f172a';
    ctx.font = `700 25px ${FONT_STACK}`;
    ctx.fillText(item.totalText, colTotalX + colTotalW - 18, textMidY);

    ctx.textAlign = 'left';
    y += rowH;
  }

  // Estimate Summary Block height
  const summaryRowsCount =
    3 + (data.discountAmount > 0 ? 1 : 0) + (data.dueAmount > 0 ? 1 : 0);
  const summaryBoxH = 68 + summaryRowsCount * 54 + 34;

  // Move summary to next A4 page if not enough room above footer
  if (y + 36 + summaryBoxH > footerReserveY) {
    const next = startContinuationPage(pages.length + 1);
    ctx = next.ctx;
    y = next.y;
  }

  y += 38;

  // Left Payment Status Note beside Summary Box
  const summaryW = 660;
  const summaryX = marginX + contentW - summaryW;
  const noteW = contentW - summaryW - 36;

  drawRoundedRect(ctx, marginX, y, noteW, 196, 14);
  ctx.fillStyle = data.dueAmount > 0 ? '#fff1f2' : '#f0fdf4';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = data.dueAmount > 0 ? '#fecdd3' : '#bbf7d0';
  ctx.stroke();

  ctx.fillStyle = data.dueAmount > 0 ? '#be123c' : '#15803d';
  ctx.font = `800 25px ${FONT_STACK}`;
  ctx.textAlign = 'left';
  ctx.fillText(
    data.dueAmount > 0 ? 'भुगतान स्थिति: बकाया (उधार)' : 'भुगतान स्थिति: पूर्ण भुगतान',
    marginX + 24,
    y + 26
  );

  ctx.fillStyle = '#334155';
  ctx.font = `600 23px ${FONT_STACK}`;
  ctx.fillText(`भुगतान माध्यम: ${data.paymentMode}`, marginX + 24, y + 74);
  ctx.fillText(`कुल आइटम: ${data.items.length}`, marginX + 24, y + 114);
  ctx.fillText(`कैशियर: ${data.cashierName}`, marginX + 24, y + 152);

  // Right Summary Card
  drawRoundedRect(ctx, summaryX, y, summaryW, summaryBoxH, 16);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#cbd5e1';
  ctx.stroke();

  let sy = y + 26;
  const sPad = 28;

  const drawSummaryRow = (
    label: string,
    value: string,
    options?: {
      color?: string;
      valueColor?: string;
      bold?: boolean;
      highlightBg?: string;
      fontSize?: number;
    }
  ) => {
    const fSize = options?.fontSize || 25;
    const rowHeight = fSize > 28 ? 64 : 50;

    if (options?.highlightBg) {
      drawRoundedRect(ctx, summaryX + 14, sy - 10, summaryW - 28, rowHeight, 10);
      ctx.fillStyle = options.highlightBg;
      ctx.fill();
    }

    ctx.fillStyle = options?.color || '#475569';
    ctx.font = `${options?.bold ? '800' : '600'} ${fSize}px ${FONT_STACK}`;
    ctx.textAlign = 'left';
    ctx.fillText(label, summaryX + sPad, sy + (fSize > 28 ? 6 : 2));

    ctx.fillStyle = options?.valueColor || options?.color || '#0f172a';
    ctx.font = `${options?.bold ? '800' : '700'} ${fSize}px ${FONT_STACK}`;
    ctx.textAlign = 'right';
    ctx.fillText(value, summaryX + summaryW - sPad, sy + (fSize > 28 ? 6 : 2));

    ctx.textAlign = 'left';
    sy += rowHeight + 4;
  };

  drawSummaryRow('उप-योग (Subtotal):', data.subtotalText);

  if (data.discountAmount > 0) {
    drawSummaryRow('छूट (Discount):', `− ${data.discountText}`, {
      color: '#047857',
      valueColor: '#047857',
    });
  }

  // Grand Total Divider
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(summaryX + sPad, sy - 4);
  ctx.lineTo(summaryX + summaryW - sPad, sy - 4);
  ctx.stroke();
  sy += 12;

  drawSummaryRow('कुल राशि (Grand Total):', data.grandTotalText, {
    color: '#0f172a',
    valueColor: '#065f46',
    bold: true,
    highlightBg: '#d1fae5',
    fontSize: 30,
  });

  drawSummaryRow(`प्राप्त राशि (${data.paymentMode}):`, data.paidText, {
    color: '#334155',
    valueColor: '#047857',
    bold: true,
  });

  if (data.dueAmount > 0) {
    drawSummaryRow('बकाया राशि (Balance Due):', data.dueText, {
      color: '#be123c',
      valueColor: '#be123c',
      bold: true,
      highlightBg: '#ffe4e6',
    });
  }

  // Draw Footers on all pages
  const totalPages = pages.length;
  pages.forEach((p, idx) => {
    const fctx = p.ctx;
    const footerTopY = CANVAS_HEIGHT_PX - 196;

    fctx.strokeStyle = '#cbd5e1';
    fctx.lineWidth = 2;
    fctx.beginPath();
    fctx.moveTo(marginX, footerTopY);
    fctx.lineTo(marginX + contentW, footerTopY);
    fctx.stroke();

    // Line 1: Slogan (editable by shop owner, default exact Hindi slogan)
    fctx.fillStyle = '#065f46';
    fctx.font = `700 26px ${FONT_STACK}`;
    fctx.textAlign = 'center';
    const sloganLines = wrapText(fctx, data.sloganLine, contentW);
    let fy = footerTopY + 18;
    for (const sLine of sloganLines.slice(0, 2)) {
      fctx.fillText(sLine, CANVAS_WIDTH_PX / 2, fy, contentW);
      fy += 34;
    }

    // Line 2: Exact small line directly below the slogan
    fctx.fillStyle = '#334155';
    fctx.font = `600 21px ${FONT_STACK}`;
    const subLines = wrapText(fctx, data.footerSubline, contentW);
    fy += 4;
    for (const subLine of subLines.slice(0, 2)) {
      fctx.fillText(subLine, CANVAS_WIDTH_PX / 2, fy, contentW);
      fy += 28;
    }

    // Subtle document metadata line at very bottom
    fctx.fillStyle = '#64748b';
    fctx.font = `500 18px ${FONT_STACK}`;
    fctx.fillText(
      `कंप्यूटर जनरेटेड A4 बिल रसीद · ${data.shopName} · पृष्ठ ${idx + 1} / ${totalPages}`,
      CANVAS_WIDTH_PX / 2,
      Math.max(fy + 8, CANVAS_HEIGHT_PX - 48),
      contentW
    );

    // Bottom thin bar
    fctx.fillStyle = '#047857';
    fctx.fillRect(0, CANVAS_HEIGHT_PX - 14, CANVAS_WIDTH_PX, 14);
    fctx.textAlign = 'left';
  });

  // Pack all A4 pages into a real A4 portrait PDF (210mm x 297mm)
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  doc.setProperties({
    title: `Invoice ${data.invoiceNo}`,
    subject: `A4 Bill ${data.invoiceNo}`,
    creator: 'Meri Dukaan',
  });

  pages.forEach((p, idx) => {
    if (idx > 0) {
      doc.addPage('a4', 'portrait');
    }
    const pngDataUrl = p.canvas.toDataURL('image/png');
    doc.addImage(pngDataUrl, 'PNG', 0, 0, A4_WIDTH_MM, A4_HEIGHT_MM, undefined, 'FAST');
  });

  const blob = doc.output('blob');
  const file = new File([blob], data.filename, { type: 'application/pdf' });

  return {
    blob,
    file,
    filename: data.filename,
    pageCount: totalPages,
    widthMm: A4_WIDTH_MM,
    heightMm: A4_HEIGHT_MM,
  };
}

/**
 * Triggers a browser file download for a generated PDF Blob.
 */
export function triggerPdfDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 5000);
}

/**
 * Generates and downloads the A4 bill PDF directly.
 */
export async function downloadInvoiceA4Pdf(
  sale: Sale,
  settings: ShopSettings
): Promise<GeneratedInvoicePdf> {
  const generated = await generateInvoiceA4Pdf(sale, settings);
  triggerPdfDownload(generated.blob, generated.filename);
  return generated;
}

/**
 * Shares the A4 bill PDF via Web Share API (with file) when supported by the device/browser.
 * Falls back honestly to downloading the PDF with a clear Hindi message when file sharing isn't supported.
 */
export async function shareInvoiceA4Pdf(
  sale: Sale,
  settings: ShopSettings
): Promise<SharePdfResult> {
  const generated = await generateInvoiceA4Pdf(sale, settings);

  const canShareFiles =
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    (() => {
      try {
        return navigator.canShare({ files: [generated.file] });
      } catch {
        return false;
      }
    })();

  if (canShareFiles) {
    try {
      await navigator.share({
        title: `बिल #${sale.invoiceNo} - ${settings.shopName || 'मेरी दुकान'}`,
        text: `${settings.shopName || 'मेरी दुकान'} का A4 बिल #${sale.invoiceNo} (${formatCurrency(sale.total)})`,
        files: [generated.file],
      });
      return {
        status: 'shared',
        filename: generated.filename,
        message: `A4 PDF (${generated.filename}) शेयर के लिए खोला गया।`,
      };
    } catch (err: unknown) {
      const errorName = err instanceof Error ? err.name : '';
      if (errorName === 'AbortError') {
        return {
          status: 'cancelled',
          filename: generated.filename,
          message: 'PDF शेयर रद्द किया गया।',
        };
      }
      // Fall through to honest download fallback if navigator.share failed due to platform restriction
    }
  }

  triggerPdfDownload(generated.blob, generated.filename);
  return {
    status: 'downloaded_fallback',
    filename: generated.filename,
    message: `यह ब्राउज़र सीधे PDF शेयर सपोर्ट नहीं करता। ${generated.filename} डाउनलोड हो गया है — इसे WhatsApp पर डॉक्यूमेंट के रूप में अटैच करके भेज सकते हैं।`,
  };
}
