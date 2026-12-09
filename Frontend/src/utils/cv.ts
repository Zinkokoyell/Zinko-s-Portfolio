export const CV_FILENAME = "Zin_Ko_Ko_Yell_CV.pdf";
export const CV_URL = `${import.meta.env.BASE_URL.replace(/\/$/, "")}/${CV_FILENAME}`;

/**
 * Trigger a browser download for the CV PDF without altering existing anchor behavior.
 */
export function triggerCvDownload(url: string = CV_URL, filename: string = CV_FILENAME): void {
  if (typeof document === "undefined") return;
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.rel = "noopener noreferrer";
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Open the CV PDF in a new tab and trigger the download, matching the TopGlassNav CV button.
 */
export function openAndDownloadCv(): void {
  if (typeof window !== "undefined") {
    window.open(CV_URL, "_blank", "noopener,noreferrer");
  }
  triggerCvDownload(CV_URL, CV_FILENAME);
}
