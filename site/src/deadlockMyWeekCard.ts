import { fit, loadImage, wrap } from "./deadlockGradeCard";

/**
 * La imagen de "Tu semana" para compartir (2026-12-13): 1200×630, como la de la
 * nota (`deadlockGradeCard.ts`). Se dibuja en el navegador.
 */

export interface MyWeekCardData {
  title: string;
  player: string;
  range: string;
  heroImg: string | null;
  /** "Haze · 9 partidas, 6 ganadas", o null. */
  hero: string | null;
  /** -1, 0 o 1: bajó, igual o subió contra la semana anterior (lo bueno siempre es 1). */
  tiles: { label: string; value: string; delta: number; prev: string }[];
  rank: string | null;
  goal: string;
  footer: string;
}

const W = 1200;
const H = 630;
const INK = "#14110d";
const PAPER = "#f7e9d5";
const ACCENT = "#f59a6c";
const GOOD = "#97da79";
const BAD = "#ef7a6a";

export async function drawMyWeekCard(d: MyWeekCardData): Promise<HTMLCanvasElement> {
  if (document.fonts?.ready) await document.fonts.ready;
  const css = getComputedStyle(document.documentElement);
  const display = css.getPropertyValue("--font-display").trim() || "Impact, sans-serif";
  const body = css.getPropertyValue("--font-body").trim() || "sans-serif";
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const g = cv.getContext("2d")!;

  g.fillStyle = INK;
  g.fillRect(0, 0, W, H);
  const grad = g.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, "rgba(221,102,56,0.14)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);

  const img = d.heroImg ? await loadImage(d.heroImg) : null;
  let x0 = 72;
  if (img) {
    const h = 518;
    const w = Math.min(390, (img.naturalWidth / img.naturalHeight) * h);
    g.save();
    g.beginPath();
    if (g.roundRect) g.roundRect(56, 56, w, h, 14);
    else g.rect(56, 56, w, h);
    g.clip();
    g.drawImage(img, 56, 56, (img.naturalWidth / img.naturalHeight) * h, h);
    g.restore();
    x0 = 56 + w + 48;
  }
  const wText = W - x0 - 56;

  // Tira de papel con el título.
  g.save();
  g.translate(x0, 66);
  g.rotate(-0.02);
  g.font = `800 26px ${display}`;
  const tw = g.measureText(d.title.toUpperCase()).width;
  g.fillStyle = PAPER;
  g.fillRect(0, 0, tw + 28, 42);
  g.fillStyle = INK;
  g.textBaseline = "middle";
  g.fillText(d.title.toUpperCase(), 14, 22);
  g.restore();
  g.textBaseline = "alphabetic";

  g.fillStyle = PAPER;
  g.font = `800 56px ${display}`;
  g.fillText(fit(g, d.player.toUpperCase(), wText), x0, 170);
  g.font = `600 24px ${body}`;
  g.fillStyle = "rgba(247,233,213,0.72)";
  g.fillText(fit(g, d.hero ? `${d.range} · ${d.hero}` : d.range, wText), x0, 208);

  // Las cuatro cifras, en 2×2.
  const gap = 16;
  const tWidth = (wText - gap) / 2;
  const tHeight = 104;
  d.tiles.slice(0, 4).forEach((t, i) => {
    const x = x0 + (i % 2) * (tWidth + gap);
    const y = 236 + Math.floor(i / 2) * (tHeight + gap);
    g.fillStyle = "rgba(255,255,255,0.06)";
    g.beginPath();
    if (g.roundRect) g.roundRect(x, y, tWidth, tHeight, 10);
    else g.rect(x, y, tWidth, tHeight);
    g.fill();
    g.fillStyle = "rgba(247,233,213,0.72)";
    g.font = `600 20px ${body}`;
    g.fillText(fit(g, t.label, tWidth - 32), x + 16, y + 30);
    g.fillStyle = PAPER;
    g.font = `800 42px ${display}`;
    g.fillText(t.value, x + 16, y + 74);
    const vw = g.measureText(t.value).width;
    g.font = `600 18px ${body}`;
    g.fillStyle = t.delta > 0 ? GOOD : t.delta < 0 ? BAD : "rgba(247,233,213,0.6)";
    g.fillText(fit(g, `${t.delta > 0 ? "▲ " : t.delta < 0 ? "▼ " : ""}${t.prev}`, tWidth - vw - 48), x + 16 + vw + 14, y + 72);
  });

  let y = 236 + 2 * (tHeight + gap) + 30;
  if (d.rank) {
    g.font = `700 24px ${body}`;
    g.fillStyle = PAPER;
    g.fillText(fit(g, d.rank, wText), x0, y);
    y += 40;
  }
  g.font = `600 22px ${body}`;
  g.fillStyle = ACCENT;
  for (const r of wrap(g, d.goal, wText, 2)) {
    g.fillText(r, x0, y);
    y += 30;
  }

  g.font = `700 22px ${display}`;
  g.fillStyle = ACCENT;
  const fw = g.measureText(d.footer).width;
  g.fillText(d.footer, W - 56 - fw, H - 28);
  return cv;
}
