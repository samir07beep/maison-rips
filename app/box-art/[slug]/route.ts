import { NextResponse } from "next/server";

const PALETTES = [
  ["#33205b", "#a78bfa", "#f5d0fe"],
  ["#123b42", "#5eead4", "#d1fae5"],
  ["#56351c", "#fbbf24", "#fef3c7"],
  ["#1d355e", "#93c5fd", "#dbeafe"],
  ["#56253d", "#f9a8d4", "#fce7f3"],
  ["#243b32", "#86efac", "#dcfce7"],
  ["#4a2e52", "#d8b4fe", "#fae8ff"],
  ["#3b3030", "#fdba74", "#ffedd5"],
];

function hash(value: string) {
  let h = 2166136261;
  for (let i = 0; i < value.length; i++) h = Math.imul(h ^ value.charCodeAt(i), 16777619);
  return h >>> 0;
}

function xml(value: string) {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }[c]!));
}

export async function GET(_request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug: raw } = await context.params;
  const slug = raw.replace(/\.svg$/i, "").toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 64) || "collection";
  const h = hash(slug);
  const [base, accent, pale] = PALETTES[h % PALETTES.length];
  const title = slug.split("-").map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" ").slice(0, 28);
  const rotation = h % 360;
  const circles = Array.from({ length: 5 }, (_, i) => {
    const x = 120 + ((h >>> (i * 4)) % 460);
    const y = 100 + ((h >>> (i * 3 + 2)) % 360);
    const radius = 16 + ((h >>> (i * 2)) % 56);
    return `<circle cx="${x}" cy="${y}" r="${radius}" fill="${accent}" opacity=".12"/>`;
  }).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 700 600">
  <defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${base}"/><stop offset="1" stop-color="#0d0d16"/></linearGradient><linearGradient id="foil" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${pale}"/><stop offset="1" stop-color="${accent}"/></linearGradient></defs>
  <rect width="700" height="600" rx="34" fill="url(#bg)"/>
  <g>${circles}</g>
  <g transform="translate(350 260) rotate(${rotation})"><rect x="-125" y="-125" width="250" height="250" rx="34" fill="none" stroke="url(#foil)" stroke-width="3" opacity=".75"/><rect x="-92" y="-92" width="184" height="184" rx="24" fill="${accent}" opacity=".12" stroke="${pale}" stroke-width="2"/><path d="M-65 0h130M0-65v130M-46-46l92 92M46-46l-92 92" stroke="${pale}" stroke-width="4" opacity=".7"/><circle r="34" fill="url(#foil)"/><circle r="12" fill="${base}"/></g>
  <path d="M70 455h560" stroke="${accent}" opacity=".4"/>
  <text x="350" y="500" fill="${pale}" font-family="Georgia,serif" font-size="${title.length > 19 ? 27 : 36}" text-anchor="middle" letter-spacing="3">${xml(title.toUpperCase())}</text>
  <text x="350" y="540" fill="white" opacity=".55" font-family="Arial,sans-serif" font-size="13" text-anchor="middle" letter-spacing="7">MAISON RIPS · MYSTERY BOX</text>
  </svg>`;
  return new NextResponse(svg, {
    headers: { "Content-Type": "image/svg+xml; charset=utf-8", "Cache-Control": "public, max-age=31536000, immutable" },
  });
}
