import { chartTheme } from './chartTheme';
import type { CandleChartDatum } from './model/rechartsData';

// recharts injects the bar geometry and the row as `payload` when the element is
// passed as `<Bar shape={...} />`; all are absent on the initial element.
type CandlestickShapeProps = {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  payload?: CandleChartDatum;
};

export function CandlestickShape({ x, y, width, height, payload }: CandlestickShapeProps) {
  if (
    payload === undefined ||
    x === undefined ||
    y === undefined ||
    width === undefined ||
    height === undefined
  ) {
    return null;
  }

  const { open, close, high, low } = payload;
  const color = close >= open ? chartTheme.gain : chartTheme.loss;

  const valueRange = high - low;
  let bodyY = y;
  let bodyHeight = height;

  if (valueRange > 0) {
    const ratio = height / valueRange;
    bodyY = y + (high - Math.max(open, close)) * ratio;
    bodyHeight = Math.abs(open - close) * ratio;
  }

  const centerX = x + width / 2;

  return (
    <g stroke={color} fill={color} strokeWidth={1.5}>
      <line x1={centerX} y1={y} x2={centerX} y2={y + height} />
      <rect x={x} y={bodyY} width={width} height={Math.max(bodyHeight, 1)} />
    </g>
  );
}
