/**
 * Exports A4 document preview(s) into a crisp PDF file without UI chrome,
 * grey borders, or sliced lines across page boundaries.
 *
 * - If the container holds discrete `[data-a4-page="true"]` page sheets
 *   (used by AI Document Studio), each sheet is rendered 1:1 to its own
 *   exact 210x297mm PDF page with clean 20mm top/bottom ГОСТ margins.
 * - For single-sheet executive acts (AOSR/AVR/APPOK/GRO), captures the sheet
 *   cleanly without outer shadows/borders and preserves clean top/bottom margins
 *   if content overflows onto a second page.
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

    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
      compress: true,
    });

    const pageWidthMm = 210;
    const pageHeightMm = 297;

    const discretePages = Array.from(
      element.querySelectorAll<HTMLElement>('[data-a4-page="true"]')
    );

    if (discretePages.length > 0) {
      for (let i = 0; i < discretePages.length; i += 1) {
        const pageEl = discretePages[i];
        const canvas = await html2canvas(pageEl, {
          scale: 2,
          useCORS: true,
          backgroundColor: "#ffffff",
          logging: false,
          onclone: (clonedDoc) => {
            const wrappers = clonedDoc.querySelectorAll<HTMLElement>(
              '[data-pdf-scale-wrapper="true"]'
            );
            wrappers.forEach((w) => {
              w.style.transform = "none";
              w.style.marginBottom = "0";
            });
            const pages = clonedDoc.querySelectorAll<HTMLElement>(
              '[data-a4-page="true"]'
            );
            pages.forEach((p) => {
              p.style.border = "none";
              p.style.boxShadow = "none";
              p.style.borderRadius = "0";
            });
          },
        });

        const imgData = canvas.toDataURL("image/png");
        if (i > 0) {
          pdf.addPage();
        }
        pdf.addImage(imgData, "PNG", 0, 0, pageWidthMm, pageHeightMm);
      }
    } else {
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
        logging: false,
        onclone: (clonedDoc) => {
          const clonedEl = clonedDoc.getElementById("a4-document-preview");
          if (clonedEl) {
            clonedEl.style.border = "none";
            clonedEl.style.boxShadow = "none";
            clonedEl.style.borderRadius = "0";
            if (clonedEl.parentElement) {
              clonedEl.parentElement.style.transform = "none";
              clonedEl.parentElement.style.marginBottom = "0";
            }
          }
        },
      });

      const imgWidthMm = pageWidthMm;
      const totalHeightMm = (canvas.height * imgWidthMm) / canvas.width;

      if (totalHeightMm <= pageHeightMm + 2) {
        const imgData = canvas.toDataURL("image/png");
        pdf.addImage(imgData, "PNG", 0, 0, imgWidthMm, Math.min(totalHeightMm, pageHeightMm));
      } else {
        // Multi-page slice with clean 14mm top/bottom white margins on every page
        const marginMm = 14;
        const usableHeightMm = pageHeightMm - marginMm * 2;
        const pxPerMm = canvas.width / pageWidthMm;
        const sliceHeightPx = Math.floor(usableHeightMm * pxPerMm);

        let offsetPx = 0;
        let pageIndex = 0;

        while (offsetPx < canvas.height - 4) {
          const currentSlicePx = Math.min(sliceHeightPx, canvas.height - offsetPx);
          const sliceCanvas = document.createElement("canvas");
          sliceCanvas.width = canvas.width;
          sliceCanvas.height = currentSlicePx;
          const ctx = sliceCanvas.getContext("2d");
          if (ctx) {
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
            ctx.drawImage(
              canvas,
              0,
              offsetPx,
              canvas.width,
              currentSlicePx,
              0,
              0,
              canvas.width,
              currentSlicePx
            );
          }

          const sliceHeightMm = currentSlicePx / pxPerMm;
          if (pageIndex > 0) pdf.addPage();
          pdf.addImage(
            sliceCanvas.toDataURL("image/png"),
            "PNG",
            0,
            marginMm,
            pageWidthMm,
            sliceHeightMm
          );

          offsetPx += currentSlicePx;
          pageIndex += 1;
        }
      }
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
