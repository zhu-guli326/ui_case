// Instant recolor for arena designs, without generating again.
// Every color in the HTML (hex, rgb() and rgba()) whose hue is close to the
// design system's primary hue gets the target hue; lightness and alpha stay,
// so tints and dark shades keep their roles; mid-tones also move toward the
// target's lightness, so the primary itself lands on the target color. Neutrals (low saturation) and
// colors with other hues (success green, error red…) are left alone.

const HUE_RANGE = 40;
const MIN_SATURATION = 0.12;

function toRgb(hex) {
  let value = hex.slice(1);
  if (value.length <= 4) value = [...value].map((character) => character + character).join("");
  const alpha = value.length === 8 ? value.slice(6) : "";
  return { r: parseInt(value.slice(0, 2), 16), g: parseInt(value.slice(2, 4), 16), b: parseInt(value.slice(4, 6), 16), alpha };
}

function rgbToHsl(r, g, b) {
  const [red, green, blue] = [r / 255, g / 255, b / 255];
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === red ? ((green - blue) / d + (green < blue ? 6 : 0)) : max === green ? (blue - red) / d + 2 : (red - green) / d + 4;
  return { h: h * 60, s, l };
}

function hslToRgb(h, s, l) {
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))));
  return { r: f(0), g: f(8), b: f(4) };
}

const hex2 = (value) => value.toString(16).padStart(2, "0");
const hueDistance = (a, b) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));

// Returns the shifted { r, g, b } or null when the color is not in the family.
function shift(r, g, b, source, target) {
  // The system's own primary becomes exactly the chosen color.
  if (r === source.rgb.r && g === source.rgb.g && b === source.rgb.b) return target.rgb;
  const color = rgbToHsl(r, g, b);
  if (color.s < MIN_SATURATION || hueDistance(color.h, source.h) > HUE_RANGE) return null;
  // Keep each shade's lightness; scale saturation by how the two primaries differ.
  const saturation = target.s === 0 ? 0 : Math.min(1, color.s * (target.s / Math.max(source.s, 0.01)));
  const weight = Math.max(0, 1 - Math.abs(color.l - 0.5) * 2);
  const lightness = Math.min(1, Math.max(0, color.l + (target.l - source.l) * weight));
  return hslToRgb(target.h, saturation, lightness);
}

// True when the system's primary is a real color (not black, white or gray).
export function canRecolor(primaryHex) {
  const { r, g, b } = toRgb(primaryHex);
  return rgbToHsl(r, g, b).s >= 0.3;
}

export function recolor(html, primaryHex, targetHex) {
  if (!html || !targetHex || !canRecolor(primaryHex)) return html;
  const sourceRgb = toRgb(primaryHex);
  const targetRgb = toRgb(targetHex);
  const source = { ...rgbToHsl(sourceRgb.r, sourceRgb.g, sourceRgb.b), rgb: sourceRgb };
  const target = { ...rgbToHsl(targetRgb.r, targetRgb.g, targetRgb.b), rgb: targetRgb };
  return html
    .replace(/#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b/g, (match) => {
      const { r, g, b, alpha } = toRgb(match);
      const next = shift(r, g, b, source, target);
      return next ? `#${hex2(next.r)}${hex2(next.g)}${hex2(next.b)}${alpha}` : match;
    })
    .replace(/rgba?\(\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*((?:[,/]\s*[\d.]+%?\s*)?)\)/g, (match, r, g, b, alpha) => {
      const next = shift(Number(r), Number(g), Number(b), source, target);
      if (!next) return match;
      const value = alpha.replace(/^[,/]\s*/, "").trim();
      return value ? `rgba(${next.r}, ${next.g}, ${next.b}, ${value})` : `rgb(${next.r}, ${next.g}, ${next.b})`;
    });
}
