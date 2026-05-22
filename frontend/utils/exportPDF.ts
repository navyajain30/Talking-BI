/**
 * exportPDF.ts — Captures the dashboard and exports as a formatted PDF.
 * Uses html2canvas + jsPDF (dynamically imported to avoid SSR issues).
 */

export async function exportDashboardPDF(filename?: string) {
  // Dynamic imports to avoid SSR bundle issues
  const [{ default: html2canvas }, { default: jsPDF }] = await Promise.all([
    import('html2canvas'),
    import('jspdf'),
  ]);

  const date = new Date().toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
  }).replace(/ /g, '_');
  const pdfFilename = filename || `TalkingBI_Report_${date}.pdf`;

  // Capture sections
  const kpiSection   = document.querySelector('[aria-label="KPI Summary"]') as HTMLElement | null;
  const chartSection = document.querySelector('[aria-label="Dashboard charts"]') as HTMLElement | null;
  const insightSection = document.querySelector('[aria-label="AI Insights"]') as HTMLElement | null;

  const sections = [kpiSection, chartSection, insightSection].filter(Boolean) as HTMLElement[];

  if (sections.length === 0) {
    alert('Nothing to export. Please wait for the dashboard to load fully.');
    return;
  }

  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = pdf.internal.pageSize.getWidth();   // 210mm
  const pageH = pdf.internal.pageSize.getHeight();  // 297mm
  const margin = 12;
  const usableW = pageW - margin * 2;

  // ── Title Page Header ──────────────────────────────────────────
  pdf.setFillColor(13, 13, 26);
  pdf.rect(0, 0, pageW, pageH, 'F');

  // Purple accent bar
  pdf.setFillColor(124, 58, 237);
  pdf.rect(0, 0, pageW, 1.5, 'F');

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(22);
  pdf.setTextColor(241, 240, 255);
  pdf.text('Talking BI', margin, 22);

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(11);
  pdf.setTextColor(155, 153, 196);
  pdf.text('AI-Powered Business Intelligence Report', margin, 30);

  const now = new Date().toLocaleString('en-IN', {
    dateStyle: 'long', timeStyle: 'short',
  });
  pdf.text(`Generated: ${now}`, margin, 37);

  // Divider
  pdf.setDrawColor(46, 43, 95);
  pdf.setLineWidth(0.3);
  pdf.line(margin, 42, pageW - margin, 42);

  let cursorY = 50;

  // ── Capture each section ───────────────────────────────────────
  const SECTION_LABELS: Record<string, string> = {
    'KPI Summary':        'KPI Summary',
    'Dashboard charts':   'Charts & Visualisations',
    'AI Insights':        'AI Insights',
  };

  for (const el of sections) {
    const ariaLabel = el.getAttribute('aria-label') || '';
    const sectionLabel = SECTION_LABELS[ariaLabel] || ariaLabel;

    try {
      const canvas = await html2canvas(el, {
        backgroundColor: '#0D0D1A',
        scale: 1.8,
        useCORS: true,
        logging: false,
      });

      const imgData = canvas.toDataURL('image/jpeg', 0.88);
      const imgW = usableW;
      const imgH = (canvas.height / canvas.width) * imgW;

      // Section heading
      if (cursorY + 10 + imgH > pageH - margin) {
        pdf.addPage();
        // Dark background for new page
        pdf.setFillColor(13, 13, 26);
        pdf.rect(0, 0, pageW, pageH, 'F');
        pdf.setFillColor(124, 58, 237);
        pdf.rect(0, 0, pageW, 0.8, 'F');
        cursorY = 18;
      }

      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(10);
      pdf.setTextColor(196, 181, 253);
      pdf.text(sectionLabel.toUpperCase(), margin, cursorY);
      cursorY += 5;

      // Handle tall images spanning multiple pages
      let remainingH = imgH;
      let srcY = 0;

      while (remainingH > 0) {
        const availableH = pageH - cursorY - margin;
        const sliceH = Math.min(remainingH, availableH);

        if (sliceH <= 0) {
          pdf.addPage();
          pdf.setFillColor(13, 13, 26);
          pdf.rect(0, 0, pageW, pageH, 'F');
          pdf.setFillColor(124, 58, 237);
          pdf.rect(0, 0, pageW, 0.8, 'F');
          cursorY = 14;
          continue;
        }

        // Render slice of image
        const sliceCanvas = document.createElement('canvas');
        const scaleX = canvas.width / imgW;
        const sliceCanvasH = Math.round((sliceH / imgH) * canvas.height);
        const srcYPx = Math.round(srcY * scaleX);
        sliceCanvas.width = canvas.width;
        sliceCanvas.height = sliceCanvasH;
        const ctx = sliceCanvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(canvas, 0, srcYPx, canvas.width, sliceCanvasH, 0, 0, canvas.width, sliceCanvasH);
        }
        const sliceData = sliceCanvas.toDataURL('image/jpeg', 0.88);
        pdf.addImage(sliceData, 'JPEG', margin, cursorY, imgW, sliceH);
        cursorY += sliceH;
        srcY    += sliceH;
        remainingH -= sliceH;

        if (remainingH > 0) {
          pdf.addPage();
          pdf.setFillColor(13, 13, 26);
          pdf.rect(0, 0, pageW, pageH, 'F');
          pdf.setFillColor(124, 58, 237);
          pdf.rect(0, 0, pageW, 0.8, 'F');
          cursorY = 14;
        }
      }

      cursorY += 10; // gap between sections
    } catch (err) {
      console.warn('Could not capture section:', ariaLabel, err);
    }
  }

  // ── Footer on last page ────────────────────────────────────────
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8);
  pdf.setTextColor(91, 88, 128);
  pdf.text('Talking BI  •  AI-Powered Dashboard Report', margin, pageH - 6);
  pdf.text(`Page ${pdf.getNumberOfPages()}`, pageW - margin - 10, pageH - 6);

  pdf.save(pdfFilename);
}
