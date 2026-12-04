export type ScorableSeat = { id: string; rowLabel: string; seatNumber: number; gridX: number; gridY: number; status: 'AVAILABLE' | 'SOLD' | 'AISLE' | string; category?: string; price?: number };
export type SeatScore = ScorableSeat & { score: number; distance: number; horizontalAngle: number; verticalAngle: number };
export type ScoreOptions = { rowCount: number; maxCols: number; screenWidth?: number; screenDistance?: number; rowPitch?: number; seatWidth?: number; rakeDegrees?: number };
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const smoothScore = (value: number, ideal: number, tolerance: number) => clamp(100 * (1 - Math.abs(value - ideal) / tolerance), 0, 100);
export function scoreSeats(seats: ScorableSeat[], options: ScoreOptions): SeatScore[] {
  const { rowCount, maxCols } = options; const width = options.seatWidth ?? 0.58; const pitch = options.rowPitch ?? 1.05;
  const screenWidth = options.screenWidth ?? maxCols * width * 0.85; const screenDistance = options.screenDistance ?? maxCols * width * 0.45;
  const centerX = (maxCols - 1) / 2; const rake = (options.rakeDegrees ?? 14) * Math.PI / 180;
  return seats.map(seat => {
    const x = (seat.gridX - centerX) * width; const z = screenDistance + (rowCount - 1 - seat.gridY) * pitch * Math.cos(rake);
    const y = 1.15 + (rowCount - 1 - seat.gridY) * pitch * Math.sin(rake);
    const horizontalAngle = Math.atan2(Math.abs(x), z) * 180 / Math.PI;
    const distance = Math.sqrt(x * x + z * z);
    const screenFill = 2 * Math.atan(screenWidth / (2 * Math.max(0.1, distance))) * 180 / Math.PI;
    const verticalAngle = Math.atan2(Math.max(0, y - 1.15), Math.max(0.1, z)) * 180 / Math.PI;
    const centering = smoothScore(horizontalAngle, 0, 24);
    const distanceScore = smoothScore(screenFill, 42, 28);
    const neck = smoothScore(verticalAngle, 2, 18);
    const score = Math.round(centering * 0.35 + distanceScore * 0.40 + neck * 0.25);
    return { ...seat, score, distance: Number(distance.toFixed(2)), horizontalAngle: Number(horizontalAngle.toFixed(1)), verticalAngle: Number(verticalAngle.toFixed(1)) };
  });
}
export function findBestSeatBlocks(seats: SeatScore[], count: number): SeatScore[][] {
  if (!Number.isInteger(count) || count < 1 || count > 6) throw new Error('Ticket count must be between 1 and 6');
  const rows = new Map<string, SeatScore[]>();
  for (const seat of seats) if (seat.status === 'AVAILABLE') rows.set(seat.rowLabel, [...(rows.get(seat.rowLabel) ?? []), seat]);
  const blocks: SeatScore[][] = [];
  for (const row of rows.values()) {
    row.sort((a, b) => a.gridX - b.gridX);
    for (let i = 0; i <= row.length - count; i++) {
      const block = row.slice(i, i + count);
      if (block.some((s, j) => j > 0 && (s.gridX !== block[j - 1].gridX + 1 || s.seatNumber !== block[j - 1].seatNumber + 1))) continue;
      if (new Set(block.map(s => s.category ?? 'REGULAR')).size > 1) continue;
      blocks.push(block);
    }
  }
  return blocks.sort((a, b) => average(b) - average(a) || min(b) - min(a)).slice(0, 20);
}
function average(block: SeatScore[]) { return block.reduce((n, s) => n + s.score, 0) / block.length; }
function min(block: SeatScore[]) { return Math.min(...block.map(s => s.score)); }
