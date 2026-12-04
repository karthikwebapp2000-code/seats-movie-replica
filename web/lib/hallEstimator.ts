export type HallFormat = 'STANDARD' | 'IMAX' | 'DOLBY' | string;
export interface HallInput { rowCount: number; maxCols: number; format?: HallFormat }
export interface HallGeometry { rowCount: number; maxCols: number; seatWidth: number; rowPitch: number; rakeDegrees: number; screenWidth: number; screenHeight: number; screenDistance: number; aisleColumns: number[]; width: number; depth: number }
export function estimateHall({ rowCount, maxCols, format = 'STANDARD' }: HallInput): HallGeometry {
  const rows = Math.max(1, Math.floor(rowCount)); const cols = Math.max(1, Math.floor(maxCols));
  const imax = format.toUpperCase().includes('IMAX'); const seatWidth = 0.58; const rowPitch = 1.05;
  const width = cols * seatWidth; const screenWidth = width * (imax ? 0.9 : 0.85);
  return { rowCount: rows, maxCols: cols, seatWidth, rowPitch, rakeDegrees: imax ? 22 : 14, screenWidth, screenHeight: screenWidth / 2.39, screenDistance: Math.max(4, width * 0.45), aisleColumns: [], width, depth: rows * rowPitch };
}
