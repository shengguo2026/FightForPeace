export function crlf(text: string): string;
export function lf(text: string): string;
export function entryName(prefix: string, base: string, file: string): string;
export function assemble(o: {
  version: string;
  gameDir: string;
  outDir: string;
  portableDir?: string;
  noticeText?: string;
  manifestFile?: string;
}): { stage: string; zipPath: string; names: string[] };
export const BUNDLED: string[];
export function notices(packages?: string[], find?: (name: string) => string): string;
export const SIZE_GROWTH_LIMIT: number;
export function largestFolders(
  stage: string,
  n?: number,
  depth?: number,
): { folder: string; bytes: number }[];
export function sizeCheck(
  zipBytes: Record<string, number> | undefined,
  version: string,
  bytes: number,
): { previous: { version: string; bytes: number } | null; ratio: number | null; warn: boolean };
export function megabytes(bytes: number): string;
export function sizeReport(
  stage: string,
  zipPath: string,
  version: string,
  zipBytes: Record<string, number> | undefined,
): { bytes: number; lines: string[]; check: ReturnType<typeof sizeCheck> };
