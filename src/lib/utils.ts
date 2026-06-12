import type { Point, CanvasElement, ElementKind } from '../types';

export function generateId(): string {
  return crypto.randomUUID();
}

export function distance(a: Point, b: Point): number {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
}

export function pointInRect(point: Point, el: CanvasElement): boolean {
  return (
    point.x >= el.x &&
    point.x <= el.x + el.width &&
    point.y >= el.y &&
    point.y <= el.y + el.height
  );
}

export function createElement(
  kind: ElementKind,
  x: number,
  y: number,
  options: Partial<CanvasElement> = {},
): CanvasElement {
  return {
    id: generateId(),
    canvasId: '',
    kind,
    x,
    y,
    width: 0,
    height: 0,
    rotation: 0,
    fill: 'transparent',
    stroke: '#1e293b',
    strokeWidth: 2,
    opacity: 1,
    locked: false,
    visible: true,
    order: 0,
    createdBy: '',
    updatedBy: '',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...options,
  };
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function screenToCanvas(
  screenX: number,
  screenY: number,
  viewportX: number,
  viewportY: number,
  zoom: number,
): Point {
  return {
    x: (screenX - viewportX) / zoom,
    y: (screenY - viewportY) / zoom,
  };
}

export function canvasToScreen(
  canvasX: number,
  canvasY: number,
  viewportX: number,
  viewportY: number,
  zoom: number,
): Point {
  return {
    x: canvasX * zoom + viewportX,
    y: canvasY * zoom + viewportY,
  };
}

export function cn(...classes: (string | boolean | undefined | null)[]): string {
  return classes.filter(Boolean).join(' ');
}
