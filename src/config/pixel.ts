// 이진 코드로 비트맵 그리기 (교사 활동지를 옮김). 한 칸 = 한 픽셀, 색 번호를 이진수로 저장해요.
//  · 1비트: 2가지 색 (0, 1)
//  · 2비트: 4가지 색 (00 ~ 11)
//  · 3비트: 8가지 색 (빨강·초록·파랑 1비트씩, RGB)
//  · 4비트: 16가지 색 (0000 ~ 1111) — 활동지 색표
//  · 8비트: 256가지 색 (빨강 3비트 · 초록 3비트 · 파랑 2비트, 옛 게임기 색)
// 그림은 줄마다 칸 수만큼 색 번호를 16진수로 저장해요. 4비트까지는 칸마다 한 글자(0~f), 8비트는 두 글자(00~ff).

export type PixelBits = 1 | 2 | 3 | 4 | 8;
export const PIXEL_BITS: readonly PixelBits[] = [1, 2, 3, 4, 8];
/** 저장된 숫자 → 비트 수 (모르는 값은 1비트) */
export const toPixelBits = (n: unknown): PixelBits => (PIXEL_BITS.includes(n as PixelBits) ? (n as PixelBits) : 1);

/** 자유 그리기 칸 수 (16×16), 해독 문제 칸 수 (8×8) */
export const PIXEL_SIZE = 16;
export const PUZZLE_SIZE = 8;

const hex2 = (v: number) => Math.round(v).toString(16).padStart(2, "0");
const rgb = (r: number, g: number, b: number) => `#${hex2(r)}${hex2(g)}${hex2(b)}`;

export const PIXEL_PALETTES: Record<PixelBits, string[]> = {
  1: ["#ffffff", "#22243a"],
  2: ["#ffffff", "#ff7ab6", "#3b6fe0", "#22243a"],
  // RGB 1비트씩: 000 검정, 100 빨강, 010 초록, 001 파랑 … 111 흰색
  3: Array.from({ length: 8 }, (_, n) => rgb(((n >> 2) & 1) * 255, ((n >> 1) & 1) * 255, (n & 1) * 255)),
  // 활동지 색표: 0 흰색 ~ 7 연한 색, 8 검정 ~ 15 진한 색
  4: [
    "#ffffff", "#9fc5e8", "#ea9999", "#ffe599", "#b6d7a8", "#f9cb9c", "#a2c4c9", "#b4a7d6",
    "#000000", "#4a86e8", "#e53935", "#fbbc04", "#34a853", "#ff6d01", "#783f04", "#9900ff",
  ],
  // RRRGGGBB: 빨강 0~7, 초록 0~7, 파랑 0~3 단계
  8: Array.from({ length: 256 }, (_, n) => rgb((((n >> 5) & 7) * 255) / 7, (((n >> 2) & 7) * 255) / 7, ((n & 3) * 255) / 3)),
};

/** 흰색(빈 칸) 번호: 1·2·4비트는 0, RGB(3·8비트)는 모두 1인 번호 */
export const whiteOf = (bits: PixelBits) => (bits === 3 ? 7 : bits === 8 ? 255 : 0);

/** 한 칸을 저장하는 글자 수 (8비트만 2글자) */
const cellWidth = (bits: PixelBits) => (bits === 8 ? 2 : 1);

/** 한 줄 → 칸마다 색 번호 */
export function cellsOf(row: string, bits: PixelBits): number[] {
  const w = cellWidth(bits);
  const out: number[] = [];
  for (let i = 0; i + w <= row.length; i += w) out.push(parseInt(row.slice(i, i + w), 16));
  return out;
}

/** 칸마다 색 번호 → 한 줄 */
export const rowOf = (cells: readonly number[], bits: PixelBits) => cells.map((n) => n.toString(16).padStart(cellWidth(bits), "0")).join("");

/** 흰 도화지 */
export const blankRows = (size: number, bits: PixelBits) => Array.from({ length: size }, () => rowOf(Array(size).fill(whiteOf(bits)), bits));

/** 칸 하나 칠하기 */
export const paintCell = (rows: readonly string[], x: number, y: number, n: number, bits: PixelBits) =>
  rows.map((r, k) => {
    if (k !== y) return r;
    const cells = cellsOf(r, bits);
    cells[x] = n;
    return rowOf(cells, bits);
  });

const rgbOf = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));

/** 이 색과 가장 가까운 색 번호 (비트 수를 바꿀 때 그림을 옮겨요) */
export function nearestColor(color: string, bits: PixelBits) {
  const [r, g, b] = rgbOf(color);
  let best = 0;
  let bestD = Infinity;
  PIXEL_PALETTES[bits].forEach((c, n) => {
    const [r2, g2, b2] = rgbOf(c);
    const d = 2 * (r - r2) ** 2 + 4 * (g - g2) ** 2 + 3 * (b - b2) ** 2;
    if (d < bestD) [best, bestD] = [n, d];
  });
  return best;
}

/** 그림을 다른 비트 수로 옮기기 (칸마다 가장 가까운 색으로) */
export function convertRows(rows: readonly string[], from: PixelBits, to: PixelBits) {
  if (from === to) return [...rows];
  const memo = new Map<number, number>();
  const conv = (n: number) => {
    if (!memo.has(n)) memo.set(n, nearestColor(PIXEL_PALETTES[from][n] ?? "#ffffff", to));
    return memo.get(n)!;
  };
  return rows.map((r) => rowOf(cellsOf(r, from).map(conv), to));
}

/** 색 번호 → 이진 코드 ("0110") */
export const codeOf = (n: number, bits: PixelBits) => n.toString(2).padStart(bits, "0");

/** 한 학생이 하루에 걸 수 있는 그림 수, 반 갤러리에 보이는 수 */
export const PIXEL_LIMITS = { perDay: 10, gallery: 30 } as const;

/** 해독 문제: 이진 코드를 보고 칸을 색칠해요 (8×8). rows 는 색 번호(16진수 한 글자) */
export type PixelPuzzle = { id: string; name: string; bits: PixelBits; rows: string[] };

export const PIXEL_PUZZLES: readonly PixelPuzzle[] = [
  {
    id: "heart",
    name: "하트",
    bits: 1,
    rows: ["00000000", "01100110", "11111111", "11111111", "01111110", "00111100", "00011000", "00000000"],
  },
  {
    id: "smile",
    name: "웃는 얼굴",
    bits: 1,
    rows: ["00111100", "01000010", "10100101", "10000001", "10100101", "10011001", "01000010", "00111100"],
  },
  {
    id: "rabbit",
    name: "토끼",
    bits: 2,
    rows: ["03000300", "03100310", "03100310", "03333330", "33033033", "33311333", "03322330", "00333300"],
  },
  {
    id: "mushroom",
    name: "버섯",
    bits: 2,
    rows: ["00111100", "01121110", "11111121", "12111111", "00333300", "00303300", "00333300", "00000000"],
  },
  {
    id: "flower",
    name: "꽃",
    bits: 4,
    rows: ["00aa0aa0", "0aaaaaaa", "0aabbaaa", "00aaaaa0", "000cc000", "0c0cc0c0", "00cccc00", "00ee0000"],
  },
  {
    id: "rainbow",
    name: "무지개",
    bits: 4,
    rows: ["00000000", "00aaaa00", "0adddda0", "adbbbbda", "adbccbda", "adbc9bda", "adbc9bda", "00000000"],
  },
];

/** 그림이 올바른지: size줄, 줄마다 size칸, 그 비트로 쓸 수 있는 색 번호만 */
export function validPixelRows(rows: unknown, bits: PixelBits, size = PIXEL_SIZE): rows is string[] {
  const cell = { 1: "[01]", 2: "[0-3]", 3: "[0-7]", 4: "[0-9a-f]", 8: "[0-9a-f]{2}" }[bits];
  const re = new RegExp(`^(?:${cell}){${size}}$`);
  return Array.isArray(rows) && rows.length === size && rows.every((r) => typeof r === "string" && re.test(r));
}
