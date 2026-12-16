/**
 * Exports the A4 preview DOM node into a clean multi-page A4 PDF file
 * without any surrounding UI chrome.
 * Falls back to native browser print dialog (which uses our @media print A4 rules)
 * if canvas generation fails for any reason.
 */
export async function exportA4ElementToPdf(
  element: HTMLElement | null,
  fileName: string
): Promise<{ success: boolean; fallbackPrint?: boolean }> {
  if (!element) {
    return { success: false };
  }

  try {
    const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
      import("html2canvas"),
      import("jspdf"),
    ]);

    const canvas = await html2canvas(element, {
      scale: 2,
      useCORS: true,
      backgroundColor: "#ffffff",
      logging: false,
      onclone: (clonedDoc) => {
        const clonedEl = clonedDoc.getElementById("a4-document-preview");
        if (clonedEl?.parentElement) {
          clonedEl.parentElement.style.transform = "none";
          clonedEl.parentElement.style.marginBottom = "0";
        }
      },
    });

    const imgData = canvas.toDataURL("image/png");
    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
      compress: true,
    });

    const pageWidthMm = 210;
    const pageHeightMm = 297;
    const imgWidthMm = pageWidthMm;
    const imgHeightMm = (canvas.height * imgWidthMm) / canvas.width;

    let remainingHeight = imgHeightMm;
    let positionY = 0;

    pdf.addImage(imgData, "PNG", 0, positionY, imgWidthMm, imgHeightMm);
    remainingHeight -= pageHeightMm;

    while (remainingHeight > 1) {
      positionY -= pageHeightMm;
      pdf.addPage();
      pdf.addImage(imgData, "PNG", 0, positionY, imgWidthMm, imgHeightMm);
      remainingHeight -= pageHeightMm;
    }

    const safeName = fileName.replace(/[^a-zA-Zа-яА-ЯёЁ0-9._-]+/g, "_");
    pdf.save(safeName.endsWith(".pdf") ? safeName : `${safeName}.pdf`);
    return { success: true };
  } catch (error) {
    console.error("PDF export failed, falling back to browser print:", error);
    if (typeof window !== "undefined") {
      window.print();
      return { success: true, fallbackPrint: true };
    }
    return { success: false };
  }
}
