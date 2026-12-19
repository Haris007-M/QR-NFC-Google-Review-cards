import QRCode from "qrcode";

const QUIET_ZONE = 2; // blank border around the code, in modules

/** Dark modules as one compact SVG path, plus the symbol size (without border). */
function modulesPath(text: string) {
  const { modules } = QRCode.create(text, { errorCorrectionLevel: "M" });
  const n = modules.size;
  let d = "";
  for (let y = 0; y < n; y++) {
    let x = 0;
    while (x < n) {
      if (!modules.data[y * n + x]) {
        x++;
        continue;
      }
      const start = x;
      while (x < n && modules.data[y * n + x]) x++;
      d += `M${start + QUIET_ZONE} ${y + QUIET_ZONE}h${x - start}v1h-${x - start}z`;
    }
  }
  return { d, size: n + QUIET_ZONE * 2 };
}

/** A plain QR code (no text), sized in modules so every module is a whole number of pixels when scaled by an integer. */
export function qrModules(text: string) {
  return modulesPath(text);
}

/** SVG of the QR code. With `label`, the card number is printed underneath it. */
export function qrSvg(text: string, label?: string): string {
  const { d, size } = modulesPath(text);
  const labelHeight = label ? size * 0.2 : 0;
  const height = size + labelHeight;
  const labelSvg = label
    ? `<text x="${size / 2}" y="${size + labelHeight * 0.62}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="${(labelHeight * 0.62).toFixed(2)}" fill="#000">${escapeXml(label)}</text>`
    : "";
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${height}" shape-rendering="crispEdges">` +
    `<rect width="${size}" height="${height}" fill="#fff"/>` +
    `<path fill="#000" d="${d}"/>` +
    labelSvg +
    `</svg>`
  );
}

function escapeXml(s: string) {
  return s.replace(/[<>&"']/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[c] as string);
}
