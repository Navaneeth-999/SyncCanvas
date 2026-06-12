import {
  useRef,
  useEffect,
  useCallback,
  useState,
  type MouseEvent as ReactMouseEvent,
} from 'react';
import { useCanvas } from '../../contexts/CanvasContext';
import { renderElement, renderSelectionBox, renderGrid, getResizeHandles } from './CanvasRenderer';
import { screenToCanvas, pointInRect } from '../../lib/utils';
import type { Point, CanvasElement } from '../../types';

type DragMode = 'none' | 'drawing' | 'moving' | 'resizing' | 'panning';

export default function CanvasBoard() {
  const {
    elements,
    selectedIds,
    activeTool,
    viewportX,
    viewportY,
    zoom,
    addElement,
    updateElement,
    deleteElement,
    selectElements,
    clearSelection,
    setViewport,
    setZoom,
    startDrawing,
    stopDrawing,
    addPencilPoint,
    resizeElement,
    strokeColor,
    fillColor,
    strokeWidth,
  } = useCanvas();

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [dragMode, setDragMode] = useState<DragMode>('none');
  const [dragStart, setDragStart] = useState<Point>({ x: 0, y: 0 });
  const [drawingElement, setDrawingElement] = useState<CanvasElement | null>(null);
  const [resizeHandle, setResizeHandle] = useState<number>(-1);
  const [dragOffset, setDragOffset] = useState<Point>({ x: 0, y: 0 });
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });

  // Resize observer
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setCanvasSize({
          width: entry.contentRect.width,
          height: entry.contentRect.height,
        });
      }
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  // Main render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = canvasSize.width * dpr;
    canvas.height = canvasSize.height * dpr;
    ctx.scale(dpr, dpr);

    // Clear
    ctx.clearRect(0, 0, canvasSize.width, canvasSize.height);

    // Background
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, canvasSize.width, canvasSize.height);

    ctx.save();
    ctx.translate(viewportX, viewportY);
    ctx.scale(zoom, zoom);

    // Grid
    renderGrid(ctx, viewportX, viewportY, canvasSize.width, canvasSize.height, zoom);

    // Elements
    for (const el of elements) {
      renderElement(ctx, el, zoom);
    }

    // Drawing element (in progress)
    if (drawingElement) {
      renderElement(ctx, drawingElement, zoom);
    }

    // Selection boxes
    for (const id of selectedIds) {
      const el = elements.find((e) => e.id === id);
      if (el) renderSelectionBox(ctx, el, zoom);
    }

    ctx.restore();
  }, [elements, selectedIds, viewportX, viewportY, zoom, canvasSize, drawingElement]);

  // Mouse handlers
  const getCanvasPoint = useCallback(
    (e: ReactMouseEvent): Point => {
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return { x: 0, y: 0 };
      return screenToCanvas(e.clientX - rect.left, e.clientY - rect.top, viewportX, viewportY, zoom);
    },
    [viewportX, viewportY, zoom],
  );

  const handleMouseDown = useCallback(
    (e: ReactMouseEvent) => {
      const point = getCanvasPoint(e);
      setDragStart(point);

      if (activeTool === 'pan' || e.button === 1 || (e.button === 0 && e.altKey)) {
        setDragMode('panning');
        return;
      }

      if (activeTool === 'select') {
        // Check resize handles first
        for (const id of selectedIds) {
          const el = elements.find((e2) => e2.id === id);
          if (!el) continue;
          const handles = getResizeHandles(el, zoom);
          for (let i = 0; i < handles.length; i++) {
            if (Math.abs(point.x - handles[i].x) < 8 / zoom && Math.abs(point.y - handles[i].y) < 8 / zoom) {
              setDragMode('resizing');
              setResizeHandle(i);
              return;
            }
          }
        }

        // Check element hit
        const hitEl = [...elements].reverse().find((el) => pointInRect(point, el) && el.visible && !el.locked);
        if (hitEl) {
          selectElements([hitEl.id]);
          setDragMode('moving');
          setDragOffset({ x: point.x - hitEl.x, y: point.y - hitEl.y });
          return;
        }

        clearSelection();
        return;
      }

      if (activeTool === 'eraser') {
        const hitEl = [...elements].reverse().find((el) => pointInRect(point, el) && el.visible);
        if (hitEl) deleteElement(hitEl.id);
        return;
      }

      // Drawing tools
      if (['rectangle', 'ellipse', 'line', 'arrow', 'text', 'pencil'].includes(activeTool)) {
        setDragMode('drawing');
        startDrawing();

        const kind = activeTool as CanvasElement['kind'];
        const newEl = addElement(kind, point.x, point.y);

        if (activeTool === 'pencil') {
          addPencilPoint(newEl.id, point);
        }

        const drawn: CanvasElement = {
          ...newEl,
          stroke: strokeColor,
          fill: fillColor,
          strokeWidth,
        };
        setDrawingElement(drawn);
      }
    },
    [activeTool, elements, selectedIds, getCanvasPoint, selectElements, clearSelection, addElement, deleteElement, startDrawing, addPencilPoint, strokeColor, fillColor, strokeWidth, zoom],
  );

  const handleMouseMove = useCallback(
    (e: ReactMouseEvent) => {
      if (dragMode === 'none') return;
      const point = getCanvasPoint(e);

      if (dragMode === 'panning') {
        const dx = e.movementX;
        const dy = e.movementY;
        setViewport(viewportX + dx, viewportY + dy);
        return;
      }

      if (dragMode === 'drawing' && drawingElement) {
        if (drawingElement.kind === 'pencil') {
          addPencilPoint(drawingElement.id, point);
          setDrawingElement((prev) => {
            if (!prev) return prev;
            return { ...prev, points: [...(prev.points ?? []), point] };
          });
        } else {
          const w = point.x - dragStart.x;
          const h = point.y - dragStart.y;
          setDrawingElement((prev) => {
            if (!prev) return prev;
            return {
              ...prev,
              width: Math.abs(w),
              height: Math.abs(h),
              x: w < 0 ? point.x : dragStart.x,
              y: h < 0 ? point.y : dragStart.y,
            };
          });
        }
        return;
      }

      if (dragMode === 'moving' && selectedIds.length === 1) {
        const el = elements.find((e2) => e2.id === selectedIds[0]);
        if (el) {
          updateElement(el.id, {
            x: point.x - dragOffset.x,
            y: point.y - dragOffset.y,
          });
        }
        return;
      }

      if (dragMode === 'resizing' && selectedIds.length === 1) {
        const el = elements.find((e2) => e2.id === selectedIds[0]);
        if (!el) return;

        let newX = el.x;
        let newY = el.y;
        let newW = el.width;
        let newH = el.height;

        // Handle resize based on which handle is grabbed
        if (resizeHandle === 0) { // top-left
          newX = point.x;
          newY = point.y;
          newW = el.x + el.width - point.x;
          newH = el.y + el.height - point.y;
        } else if (resizeHandle === 1) { // top-right
          newY = point.y;
          newW = point.x - el.x;
          newH = el.y + el.height - point.y;
        } else if (resizeHandle === 2) { // bottom-right
          newW = point.x - el.x;
          newH = point.y - el.y;
        } else if (resizeHandle === 3) { // bottom-left
          newX = point.x;
          newW = el.x + el.width - point.x;
          newH = point.y - el.y;
        } else if (resizeHandle === 4) { // top-center
          newY = point.y;
          newH = el.y + el.height - point.y;
        } else if (resizeHandle === 5) { // right-center
          newW = point.x - el.x;
        } else if (resizeHandle === 6) { // bottom-center
          newH = point.y - el.y;
        } else if (resizeHandle === 7) { // left-center
          newX = point.x;
          newW = el.x + el.width - point.x;
        }

        resizeElement(el.id, newX, newY, newW, newH);
        return;
      }
    },
    [dragMode, dragStart, drawingElement, selectedIds, elements, getCanvasPoint, viewportX, viewportY, setViewport, addPencilPoint, updateElement, resizeElement, dragOffset, zoom, resizeHandle],
  );

  const handleMouseUp = useCallback(
    (_e: ReactMouseEvent) => {
      if (dragMode === 'drawing' && drawingElement) {
        // Finalize the element
        updateElement(drawingElement.id, {
          width: drawingElement.width,
          height: drawingElement.height,
          x: drawingElement.x,
          y: drawingElement.y,
          points: drawingElement.points,
        });
        setDrawingElement(null);
        stopDrawing();
      }
      setDragMode('none');
      setResizeHandle(-1);
    },
    [dragMode, drawingElement, updateElement, stopDrawing],
  );

  // Zoom with wheel
  const handleWheel = useCallback(
    (e: React.WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY > 0 ? 0.9 : 1.1;
      const newZoom = Math.max(0.1, Math.min(5, zoom * delta));

      // Zoom toward cursor
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;

      const newVx = mx - (mx - viewportX) * (newZoom / zoom);
      const newVy = my - (my - viewportY) * (newZoom / zoom);

      setViewport(newVx, newVy);
      setZoom(newZoom);
    },
    [zoom, viewportX, viewportY, setViewport, setZoom],
  );

  // Cursor style
  const getCursor = (): string => {
    if (dragMode === 'panning') return 'grabbing';
    if (activeTool === 'pan') return 'grab';
    if (activeTool === 'select') return 'default';
    if (activeTool === 'eraser') return 'crosshair';
    if (activeTool === 'text') return 'text';
    return 'crosshair';
  };

  return (
    <div ref={containerRef} className="flex-1 relative overflow-hidden bg-slate-100">
      <canvas
        ref={canvasRef}
        className="absolute inset-0"
        style={{ width: canvasSize.width, height: canvasSize.height, cursor: getCursor() }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
      />
    </div>
  );
}
