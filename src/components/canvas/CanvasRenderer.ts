import type { CanvasElement, Point } from '../../types';

export function renderElement(
  ctx: CanvasRenderingContext2D,
  el: CanvasElement,
  _zoom: number,
): void {
  if (!el.visible) return;

  ctx.save();
  ctx.globalAlpha = el.opacity;

  if (el.rotation) {
    const cx = el.x + el.width / 2;
    const cy = el.y + el.height / 2;
    ctx.translate(cx, cy);
    ctx.rotate((el.rotation * Math.PI) / 180);
    ctx.translate(-cx, -cy);
  }

  switch (el.kind) {
    case 'rectangle':
      renderRectangle(ctx, el);
      break;
    case 'ellipse':
      renderEllipse(ctx, el);
      break;
    case 'line':
      renderLine(ctx, el);
      break;
    case 'arrow':
      renderArrow(ctx, el);
      break;
    case 'text':
      renderText(ctx, el);
      break;
    case 'pencil':
      renderPencil(ctx, el);
      break;
  }

  ctx.restore();
}

function renderRectangle(ctx: CanvasRenderingContext2D, el: CanvasElement): void {
  if (el.fill && el.fill !== 'transparent') {
    ctx.fillStyle = el.fill;
    ctx.fillRect(el.x, el.y, el.width, el.height);
  }
  if (el.stroke && el.stroke !== 'transparent') {
    ctx.strokeStyle = el.stroke;
    ctx.lineWidth = el.strokeWidth;
    ctx.strokeRect(el.x, el.y, el.width, el.height);
  }
}

function renderEllipse(ctx: CanvasRenderingContext2D, el: CanvasElement): void {
  const cx = el.x + el.width / 2;
  const cy = el.y + el.height / 2;
  const rx = Math.abs(el.width) / 2;
  const ry = Math.abs(el.height) / 2;

  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);

  if (el.fill && el.fill !== 'transparent') {
    ctx.fillStyle = el.fill;
    ctx.fill();
  }
  if (el.stroke && el.stroke !== 'transparent') {
    ctx.strokeStyle = el.stroke;
    ctx.lineWidth = el.strokeWidth;
    ctx.stroke();
  }
}

function renderLine(ctx: CanvasRenderingContext2D, el: CanvasElement): void {
  const points = el.points;
  if (!points || points.length < 2) {
    ctx.beginPath();
    ctx.moveTo(el.x, el.y);
    ctx.lineTo(el.x + el.width, el.y + el.height);
    ctx.strokeStyle = el.stroke;
    ctx.lineWidth = el.strokeWidth;
    ctx.stroke();
    return;
  }
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) {
    ctx.lineTo(points[i].x, points[i].y);
  }
  ctx.strokeStyle = el.stroke;
  ctx.lineWidth = el.strokeWidth;
  ctx.stroke();
}

function renderArrow(ctx: CanvasRenderingContext2D, el: CanvasElement): void {
  const points = el.points;
  const endX = points && points.length >= 2 ? points[points.length - 1].x : el.x + el.width;
  const endY = points && points.length >= 2 ? points[points.length - 1].y : el.y + el.height;
  const startX = points && points.length >= 2 ? points[0].x : el.x;
  const startY = points && points.length >= 2 ? points[0].y : el.y;

  // Shaft
  ctx.beginPath();
  ctx.moveTo(startX, startY);
  ctx.lineTo(endX, endY);
  ctx.strokeStyle = el.stroke;
  ctx.lineWidth = el.strokeWidth;
  ctx.stroke();

  // Arrowhead
  const angle = Math.atan2(endY - startY, endX - startX);
  const headLen = Math.max(10, el.strokeWidth * 4);
  ctx.beginPath();
  ctx.moveTo(endX, endY);
  ctx.lineTo(endX - headLen * Math.cos(angle - Math.PI / 6), endY - headLen * Math.sin(angle - Math.PI / 6));
  ctx.moveTo(endX, endY);
  ctx.lineTo(endX - headLen * Math.cos(angle + Math.PI / 6), endY - headLen * Math.sin(angle + Math.PI / 6));
  ctx.strokeStyle = el.stroke;
  ctx.lineWidth = el.strokeWidth;
  ctx.stroke();
}

function renderText(ctx: CanvasRenderingContext2D, el: CanvasElement): void {
  const fontSize = el.fontSize ?? 16;
  const fontFamily = el.fontFamily ?? 'Inter';
  ctx.font = `${fontSize}px ${fontFamily}`;
  ctx.fillStyle = el.fill && el.fill !== 'transparent' ? el.fill : el.stroke;
  ctx.textBaseline = 'top';

  const lines = (el.text ?? '').split('\n');
  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], el.x, el.y + i * fontSize * 1.2);
  }
}

function renderPencil(ctx: CanvasRenderingContext2D, el: CanvasElement): void {
  const points = el.points;
  if (!points || points.length < 2) return;

  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);

  for (let i = 1; i < points.length - 1; i++) {
    const mx = (points[i].x + points[i + 1].x) / 2;
    const my = (points[i].y + points[i + 1].y) / 2;
    ctx.quadraticCurveTo(points[i].x, points[i].y, mx, my);
  }

  const last = points[points.length - 1];
  ctx.lineTo(last.x, last.y);

  ctx.strokeStyle = el.stroke;
  ctx.lineWidth = el.strokeWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}

export function renderSelectionBox(
  ctx: CanvasRenderingContext2D,
  el: CanvasElement,
  zoom: number,
): void {
  ctx.save();
  ctx.strokeStyle = '#3b82f6';
  ctx.lineWidth = 2 / zoom;
  ctx.setLineDash([6 / zoom, 4 / zoom]);

  const pad = 4 / zoom;
  ctx.strokeRect(
    el.x - pad,
    el.y - pad,
    el.width + pad * 2,
    el.height + pad * 2,
  );

  // Resize handles
  const handleSize = 8 / zoom;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#3b82f6';
  ctx.lineWidth = 1.5 / zoom;
  ctx.setLineDash([]);

  const handles = getResizeHandles(el, zoom);
  for (const h of handles) {
    ctx.fillRect(h.x - handleSize / 2, h.y - handleSize / 2, handleSize, handleSize);
    ctx.strokeRect(h.x - handleSize / 2, h.y - handleSize / 2, handleSize, handleSize);
  }

  ctx.restore();
}

export function getResizeHandles(el: CanvasElement, _zoom: number): Point[] {
  return [
    { x: el.x, y: el.y },                         // top-left
    { x: el.x + el.width, y: el.y },              // top-right
    { x: el.x + el.width, y: el.y + el.height },  // bottom-right
    { x: el.x, y: el.y + el.height },             // bottom-left
    { x: el.x + el.width / 2, y: el.y },          // top-center
    { x: el.x + el.width, y: el.y + el.height / 2 },  // right-center
    { x: el.x + el.width / 2, y: el.y + el.height },  // bottom-center
    { x: el.x, y: el.y + el.height / 2 },         // left-center
  ];
}

export function renderGrid(
  ctx: CanvasRenderingContext2D,
  viewportX: number,
  viewportY: number,
  canvasWidth: number,
  canvasHeight: number,
  zoom: number,
): void {
  const gridSize = 20 * zoom;
  const offsetX = viewportX % gridSize;
  const offsetY = viewportY % gridSize;

  ctx.save();
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 0.5;

  for (let x = offsetX; x < canvasWidth; x += gridSize) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvasHeight);
    ctx.stroke();
  }

  for (let y = offsetY; y < canvasHeight; y += gridSize) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvasWidth, y);
    ctx.stroke();
  }

  ctx.restore();
}
