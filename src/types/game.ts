export type CellType = number;
export type Board = CellType[][];
export type MatchSet = Set<string>;

export interface Cell {
  row: number;
  col: number;
  type: CellType;
}

export interface Position {
  row: number;
  col: number;
}

export type GamePhase =
  | "idle"
  | "swap"
  | "remove"
  | "drop"
  | "shuffle"
  | "level-clear";

export interface BoardSize {
  rows: number;
  cols: number;
}

export interface ResolveTurnResult {
  accepted: boolean;
  board: Board;
  totalRemoved: number;
  gainedScore: number;
  cascades: number;
  swappedBoard: Board | null;
  cascadeFrames: CascadeFrame[];
}

export interface CascadeFrame {
  removedPositions: Position[];
  boardAfterDrop: Board;
}
