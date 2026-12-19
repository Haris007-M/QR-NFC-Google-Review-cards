import { ImageResponse } from "next/og";
import { qrModules, qrSvg } from "@/lib/qr";

/**
 * The finished, print-ready card: the fixed template (public/card-template.png) with one card's own QR
 * code and card number stamped into the empty tile. Everything except the QR is the same picture for
 * every card, and the QR always lands at the same spot and size, so all printed cards match.
 *
 * Template: 788 x 1248 px = 54 x 85.6 mm (CR80), about 370 dpi.
 * If the template is ever replaced, re-measure the tile centre below.
 */
const WIDTH = 788;
const HEIGHT = 1248;
const TILE_CENTER_X = 217; // centre of the empty QR tile in the template
const TILE_CENTER_Y = 1007;
const QR_BOX = 259; // QR incl. its blank border: 7 px per module for the usual 37-module code
const LABEL_HEIGHT = 30;
const LABEL_GAP = 2;

let templateUri: string | undefined;

async function loadTemplate(origin: string) {
  if (templateUri) return templateUri;
  const res = await fetch(`${origin}/card-template.png`);
  if (!res.ok) throw new Error(`card template not found (${res.status})`);
  templateUri = `data:image/png;base64,${Buffer.from(await res.arrayBuffer()).toString("base64")}`;
  return templateUri;
}

export async function cardArtResponse(url: string, code: string, origin: string, headers: Record<string, string>) {
  const { size } = qrModules(url);
  const scale = Math.max(1, Math.floor(QR_BOX / size)); // whole pixels per module keeps every edge sharp
  const qrPx = size * scale;
  const blockHeight = qrPx + LABEL_GAP + LABEL_HEIGHT;
  const qrLeft = Math.round(TILE_CENTER_X - qrPx / 2);
  const qrTop = Math.round(TILE_CENTER_Y - blockHeight / 2);
  const labelTop = qrTop + qrPx + LABEL_GAP;

  const template = await loadTemplate(origin);
  const qrUri = `data:image/svg+xml;base64,${Buffer.from(qrSvg(url)).toString("base64")}`;

  return new ImageResponse(
    (
      <div style={{ display: "flex", position: "relative", width: WIDTH, height: HEIGHT }}>
        <img src={template} width={WIDTH} height={HEIGHT} alt="" style={{ position: "absolute", left: 0, top: 0 }} />
        <img src={qrUri} width={qrPx} height={qrPx} alt="" style={{ position: "absolute", left: qrLeft, top: qrTop }} />
        <div
          style={{
            position: "absolute",
            left: TILE_CENTER_X - 130,
            top: labelTop,
            width: 260,
            height: LABEL_HEIGHT,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 28,
            fontWeight: 700,
            letterSpacing: 1,
            color: "#000",
          }}
        >
          {code}
        </div>
      </div>
    ),
    { width: WIDTH, height: HEIGHT, headers }
  );
}
