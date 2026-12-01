import jsPDF from 'jspdf';
import html2canvas from 'html2canvas-pro';

export interface PdfExportOptions {
  filename?: string;
  orientation?: 'portrait' | 'landscape';
  format?: 'a4' | 'a5' | 'id-card' | 'receipt-80mm' | 'receipt-58mm';
  scale?: number;
  quality?: number;
}

/**
 * Exports an HTML DOM element to high-resolution downloadable PDF
 */
export async function exportElementToPdf(
  element: HTMLElement | string,
  options: PdfExportOptions = {}
): Promise<boolean> {
  try {
    const targetElement = typeof element === 'string' ? document.getElementById(element) : element;
    if (!targetElement) {
      console.error('Target element for PDF export not found:', element);
      return false;
    }

    const {
      filename = `Document_${Date.now()}.pdf`,
      orientation = 'portrait',
      format = 'a4',
      scale = 2.5
    } = options;

    const canvas = await html2canvas(targetElement, {
      scale,
      useCORS: true,
      allowTaint: true,
      logging: false,
      backgroundColor: '#ffffff'
    });

    const imgData = canvas.toDataURL('image/png', 1.0);
    let pdf: jsPDF;

    if (format === 'id-card') {
      // Standard CR80 ID Card dimensions: 85.6mm x 54mm (Landscape default)
      const isLandscape = orientation === 'landscape';
      const cardWidth = isLandscape ? 85.6 : 54;
      const cardHeight = isLandscape ? 54 : 85.6;

      pdf = new jsPDF({
        orientation: isLandscape ? 'landscape' : 'portrait',
        unit: 'mm',
        format: [cardWidth, cardHeight]
      });

      pdf.addImage(imgData, 'PNG', 0, 0, cardWidth, cardHeight, undefined, 'FAST');
    } else if (format === 'receipt-80mm') {
      const mmWidth = 80;
      const mmHeight = (canvas.height * mmWidth) / canvas.width;

      pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: [mmWidth, Math.max(mmHeight, 80)]
      });

      pdf.addImage(imgData, 'PNG', 0, 0, mmWidth, mmHeight, undefined, 'FAST');
    } else if (format === 'receipt-58mm') {
      const mmWidth = 58;
      const mmHeight = (canvas.height * mmWidth) / canvas.width;

      pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: [mmWidth, Math.max(mmHeight, 60)]
      });

      pdf.addImage(imgData, 'PNG', 0, 0, mmWidth, mmHeight, undefined, 'FAST');
    } else if (format === 'a5') {
      pdf = new jsPDF({
        orientation,
        unit: 'mm',
        format: 'a5'
      });

      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const imgWidth = pageWidth - 10;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      pdf.addImage(imgData, 'PNG', 5, 5, imgWidth, Math.min(imgHeight, pageHeight - 10), undefined, 'FAST');
    } else {
      // Default A4
      pdf = new jsPDF({
        orientation,
        unit: 'mm',
        format: 'a4'
      });

      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const imgWidth = pageWidth - 16;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      if (imgHeight > pageHeight - 16) {
        const scaleFactor = (pageHeight - 20) / imgHeight;
        const fitWidth = imgWidth * scaleFactor;
        const fitHeight = imgHeight * scaleFactor;
        const posX = (pageWidth - fitWidth) / 2;
        pdf.addImage(imgData, 'PNG', posX, 10, fitWidth, fitHeight, undefined, 'FAST');
      } else {
        const posX = 8;
        pdf.addImage(imgData, 'PNG', posX, 8, imgWidth, imgHeight, undefined, 'FAST');
      }
    }

    pdf.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
    return true;
  } catch (err) {
    console.error('Failed to generate PDF:', err);
    return false;
  }
}

/**
 * Exports multiple CR80 landscape student ID cards (85.6 x 54mm) onto A4 Landscape pages
 * in a crisp 3 x 3 grid (up to 9 cards per page).
 */
export async function exportBulkIdCardsToPdf(
  cardElements: HTMLElement[],
  filename = `Student_ID_Cards_Bulk_${Date.now()}.pdf`
): Promise<boolean> {
  try {
    if (cardElements.length === 0) return false;

    const pdf = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4' // 297 x 210 mm
    });

    const cardW = 85.6;
    const cardH = 54;
    const cols = 3;
    const rows = 3;
    const perPage = cols * rows; // 9 cards per A4 landscape sheet

    const pageW = 297;
    const pageH = 210;
    const gapX = 8;
    const gapY = 8;
    const totalGridW = cols * cardW + (cols - 1) * gapX; // 272.8mm
    const totalGridH = rows * cardH + (rows - 1) * gapY; // 178mm
    const startX = (pageW - totalGridW) / 2;
    const startY = (pageH - totalGridH) / 2;

    for (let i = 0; i < cardElements.length; i++) {
      if (i > 0 && i % perPage === 0) {
        pdf.addPage('a4', 'landscape');
      }

      const idxOnPage = i % perPage;
      const col = idxOnPage % cols;
      const row = Math.floor(idxOnPage / cols);
      const x = startX + col * (cardW + gapX);
      const y = startY + row * (cardH + gapY);

      const canvas = await html2canvas(cardElements[i], {
        scale: 3,
        useCORS: true,
        allowTaint: true,
        logging: false,
        backgroundColor: '#ffffff'
      });

      const imgData = canvas.toDataURL('image/png', 1.0);
      pdf.addImage(imgData, 'PNG', x, y, cardW, cardH, undefined, 'FAST');
    }

    pdf.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
    return true;
  } catch (err) {
    console.error('Failed to generate bulk ID cards PDF:', err);
    return false;
  }
}
