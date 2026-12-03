import defaultImage from "@/assets/disco.png";
import type { TopRankedDisc } from "../../types/topDiscs";

// Imagen para compartir el Top Discos: misma estética que la de la tarjeta de disco
// (fondo navy con la portada difuminada, logo y URL al pie), con el mismo ancho y en vertical.

export const TOP_DISCS_SHARE_LIMIT = 11;

const WIDTH = 480;
const DPR = 2;
const FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
const NAVY = "#00021f";
const PODIUM_TOP = 104;
const PODIUM_BOTTOM = 312;
const ROW_HEIGHT = 54;
const FOOTER_HEIGHT = 64;
const TIERS = ["#eaaa00", "#8c96a5", "#c47030"] as const;

export interface TopDiscsShareInput {
  discs: TopRankedDisc[];
  subtitle: string;
}

export function shareImageHeight(discCount: number): number {
  const rows = Math.max(0, Math.min(discCount, TOP_DISCS_SHARE_LIMIT) - 3);
  return PODIUM_BOTTOM + (rows ? 16 + rows * ROW_HEIGHT : 0) + FOOTER_HEIGHT;
}

export function shareScore(disc: TopRankedDisc): string {
  return typeof disc.averageRate === "number" ? disc.averageRate.toFixed(2) : "—";
}

export function flagUrl(isoCode: string | null | undefined): string {
  if (!isoCode) return "";
  if (isoCode === "int") return "/int.svg";
  return `https://flagcdn.com/w80/${isoCode.slice(0, 2).toLowerCase()}.png`;
}

export async function renderTopDiscsShareImage({ discs, subtitle }: TopDiscsShareInput): Promise<HTMLCanvasElement> {
  const shown = discs.slice(0, TOP_DISCS_SHARE_LIMIT);
  const height = shareImageHeight(shown.length);
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH * DPR;
  canvas.height = height * DPR;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No canvas context");
  ctx.scale(DPR, DPR);

  const [covers, flags, logo] = await Promise.all([
    // Si una portada no carga (o no deja copiarse), se usa el disco por defecto, como en las tarjetas.
    Promise.all(
      shown.map(async (disc) => (disc.image ? await loadImage(disc.image) : null) ?? loadImage(defaultImage))
    ),
    Promise.all(shown.map((disc) => loadImage(flagUrl(disc.artist?.country?.isoCode)))),
    loadImage("/LOGO-RIFF-VALLEY.svg"),
  ]);

  drawBackground(ctx, covers[0], height);
  drawHeader(ctx, subtitle);

  // Podio: 1º en el centro, 2º a la izquierda y 3º a la derecha.
  const podium = [
    { index: 1, centerX: 82, size: 100 },
    { index: 0, centerX: WIDTH / 2, size: 128 },
    { index: 2, centerX: WIDTH - 82, size: 100 },
  ];
  for (const slot of podium) {
    const disc = shown[slot.index];
    if (disc) drawPodiumDisc(ctx, disc, slot.index, covers[slot.index], slot.centerX, slot.size);
  }

  if (shown.length > 3) {
    divider(ctx, PODIUM_BOTTOM);
    shown.slice(3).forEach((disc, offset) => {
      const index = offset + 3;
      drawRow(ctx, disc, index, covers[index], flags[index], PODIUM_BOTTOM + 16 + offset * ROW_HEIGHT);
    });
  }

  drawFooter(ctx, logo, height);
  return canvas;
}

/** Genera la imagen y la copia al portapapeles como PNG. */
export async function copyTopDiscsShareImage(input: TopDiscsShareInput): Promise<void> {
  const canvas = await renderTopDiscsShareImage(input);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("No se pudo generar la imagen");
  await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
}

function drawBackground(ctx: CanvasRenderingContext2D, cover: HTMLImageElement | null, height: number): void {
  ctx.fillStyle = NAVY;
  ctx.fillRect(0, 0, WIDTH, height);
  if (!cover) return;
  ctx.save();
  ctx.filter = "blur(18px)";
  drawCoverCrop(ctx, cover, -40, -40, height + 80, height + 80, 0, (WIDTH - height) / 2);
  ctx.restore();
  ctx.fillStyle = "rgba(0, 2, 31, 0.8)";
  ctx.fillRect(0, 0, WIDTH, height);
  const vignette = ctx.createRadialGradient(WIDTH / 2, height / 3, 80, WIDTH / 2, height / 2, height * 0.75);
  vignette.addColorStop(0, "rgba(0,2,31,0.05)");
  vignette.addColorStop(1, "rgba(0,2,31,0.9)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, WIDTH, height);
}

function drawHeader(ctx: CanvasRenderingContext2D, subtitle: string): void {
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.font = `900 24px ${FONT}`;
  ctx.fillStyle = "#fff";
  ctx.fillText("TOP DISCOS", WIDTH / 2, 48);
  ctx.font = `600 12px ${FONT}`;
  ctx.fillStyle = "rgba(255,255,255,0.62)";
  ctx.fillText(ellipsize(ctx, subtitle, WIDTH - 64), WIDTH / 2, 70);
  divider(ctx, 88);
}

function drawPodiumDisc(
  ctx: CanvasRenderingContext2D,
  disc: TopRankedDisc,
  index: number,
  cover: HTMLImageElement | null,
  centerX: number,
  size: number
): void {
  const tier = TIERS[index];
  const coverBottom = PODIUM_TOP + 132;
  const x = centerX - size / 2;
  const y = coverBottom - size;

  if (cover) {
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.65)";
    ctx.shadowBlur = 20;
    ctx.shadowOffsetY = 8;
    drawCoverCrop(ctx, cover, x, y, size, size, 14);
    ctx.restore();
  }
  rrect(ctx, x, y, size, size, 14);
  ctx.strokeStyle = tier;
  ctx.lineWidth = index === 0 ? 2.5 : 2;
  ctx.stroke();

  // Insignia con la posición, en el color del podio.
  const badge = `${index + 1}º`;
  ctx.font = `900 12px ${FONT}`;
  const badgeW = ctx.measureText(badge).width + 18;
  rrect(ctx, centerX - badgeW / 2, y - 11, badgeW, 22, 11);
  ctx.fillStyle = tier;
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(badge, centerX, y + 0.5);

  ctx.textBaseline = "alphabetic";
  const textW = index === 0 ? 150 : 140;
  ctx.font = `800 13px ${FONT}`;
  ctx.fillStyle = "#fff";
  ctx.fillText(ellipsize(ctx, disc.name || "", textW), centerX, coverBottom + 22);
  ctx.font = `600 11px ${FONT}`;
  ctx.fillStyle = "rgba(255,255,255,0.72)";
  ctx.fillText(ellipsize(ctx, disc.artist?.name || "", textW), centerX, coverBottom + 38);
  ctx.font = `900 ${index === 0 ? 22 : 18}px ${FONT}`;
  ctx.fillStyle = "#fff";
  ctx.fillText(shareScore(disc), centerX, coverBottom + 64);
}

function drawRow(
  ctx: CanvasRenderingContext2D,
  disc: TopRankedDisc,
  index: number,
  cover: HTMLImageElement | null,
  flag: HTMLImageElement | null,
  top: number
): void {
  const rowX = 24;
  const rowW = WIDTH - 48;
  const rowH = ROW_HEIGHT - 8;
  const middle = top + rowH / 2;

  rrect(ctx, rowX, top, rowW, rowH, 12);
  ctx.fillStyle = index % 2 ? "rgba(255,255,255,0.07)" : "rgba(255,255,255,0.04)";
  ctx.fill();

  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  ctx.font = `900 15px ${FONT}`;
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.fillText(String(index + 1), rowX + 20, middle + 0.5);

  const coverSize = 36;
  const coverX = rowX + 40;
  if (cover) drawCoverCrop(ctx, cover, coverX, middle - coverSize / 2, coverSize, coverSize, 6);

  // Nota a la derecha y, delante, la bandera del artista.
  ctx.textAlign = "right";
  ctx.font = `900 16px ${FONT}`;
  ctx.fillStyle = "#fff";
  const scoreRight = rowX + rowW - 14;
  ctx.fillText(shareScore(disc), scoreRight, middle + 0.5);
  const scoreW = ctx.measureText(shareScore(disc)).width;
  let textRight = scoreRight - scoreW - 12;
  if (flag) {
    const flagW = 22;
    const flagH = 16;
    const flagX = textRight - flagW;
    ctx.save();
    rrect(ctx, flagX, middle - flagH / 2, flagW, flagH, 4);
    ctx.clip();
    ctx.drawImage(flag, flagX, middle - flagH / 2, flagW, flagH);
    ctx.restore();
    textRight = flagX - 10;
  }

  const textX = coverX + coverSize + 12;
  const textW = textRight - textX;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.font = `800 13px ${FONT}`;
  ctx.fillStyle = "#fff";
  ctx.fillText(ellipsize(ctx, disc.name || "", textW), textX, middle - 2);
  ctx.font = `600 11px ${FONT}`;
  ctx.fillStyle = "rgba(255,255,255,0.68)";
  ctx.fillText(ellipsize(ctx, disc.artist?.name || "", textW), textX, middle + 13);
}

function drawFooter(ctx: CanvasRenderingContext2D, logo: HTMLImageElement | null, height: number): void {
  const centerY = height - 26;
  const urlText = "app.riffvalley.es";
  ctx.font = `500 12px ${FONT}`;
  ctx.fillStyle = "rgba(255,255,255,0.58)";
  ctx.textBaseline = "middle";
  if (logo && logo.naturalHeight > 0) {
    const logoH = 20;
    const logoW = Math.round(logoH * (logo.naturalWidth / logo.naturalHeight));
    const gap = 5;
    const startX = (WIDTH - (logoW + gap + ctx.measureText(urlText).width)) / 2;
    ctx.drawImage(logo, startX, centerY - logoH / 2, logoW, logoH);
    ctx.textAlign = "left";
    ctx.fillText(urlText, startX + logoW + gap, centerY);
  } else {
    ctx.textAlign = "center";
    ctx.fillText(urlText, WIDTH / 2, centerY);
  }
}

function divider(ctx: CanvasRenderingContext2D, y: number): void {
  ctx.beginPath();
  ctx.moveTo(WIDTH * 0.1, y);
  ctx.lineTo(WIDTH * 0.9, y);
  ctx.strokeStyle = "rgba(255,255,255,0.18)";
  ctx.lineWidth = 1;
  ctx.stroke();
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
    setTimeout(() => resolve(null), 5000);
  });
}

function ellipsize(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let cut = text;
  while (cut.length > 1 && ctx.measureText(`${cut}…`).width > maxWidth) cut = cut.slice(0, -1);
  return `${cut.trimEnd()}…`;
}

function rrect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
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

/** Dibuja la imagen recortada a cuadrado. `shiftX` desplaza el recorte (fondo más alto que ancho). */
function drawCoverCrop(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  radius = 0,
  shiftX = 0
): void {
  const side = Math.min(img.naturalWidth, img.naturalHeight);
  const sx = (img.naturalWidth - side) / 2;
  const sy = (img.naturalHeight - side) / 2;
  ctx.save();
  if (radius > 0) {
    rrect(ctx, x, y, w, h, radius);
    ctx.clip();
  }
  ctx.drawImage(img, sx, sy, side, side, x + shiftX, y, w, h);
  ctx.restore();
}
