export interface Stock {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  marketCap: number;
}

export interface Bubble extends Stock {
  x: number;
  y: number;
  radius: number;
  vx: number;
  vy: number;
  color: string;
  isDragging?: boolean;
  dragStartX?: number;
  dragStartY?: number;
  lastX?: number;
  lastY?: number;
  mass?: number;
}
