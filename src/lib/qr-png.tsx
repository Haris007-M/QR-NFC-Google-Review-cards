import { ImageResponse } from "next/og";
import { qrModules, qrSvg } from "@/lib/qr";

const PNG_MIN_WIDTH = 1200;

/** PNG of the QR code with the card number (e.g. RC-0042) printed underneath it. */
export function qrPngResponse(url: string, code: string, headers: Record<string, string>) {
  // Whole pixels per QR module keeps the edges perfectly sharp.
  const { size } = qrModules(url);
  const scale = Math.ceil(PNG_MIN_WIDTH / size);
  const qrPx = size * scale;
  const labelPx = Math.round(qrPx * 0.2);
  const dataUri = `data:image/svg+xml;base64,${Buffer.from(qrSvg(url)).toString("base64")}`;

  return new ImageResponse(
    (
      <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", background: "#fff" }}>
        <img src={dataUri} width={qrPx} height={qrPx} alt="" />
        <div
          style={{
            display: "flex",
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
            fontSize: Math.round(labelPx * 0.62),
            fontWeight: 700,
            color: "#000",
            letterSpacing: 2,
          }}
        >
          {code}
        </div>
      </div>
    ),
    { width: qrPx, height: qrPx + labelPx, headers }
  );
}
