import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useRef,
  type ReactNode,
} from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';
import { createElement } from '../lib/utils';
import { saveElementLocal, getLocalElements, deleteElementLocal, saveLocalState, getLocalState } from '../lib/storage';
import type {
  CanvasElement,
  ToolType,
  Point,
  Canvas,
  ElementKind,
} from '../types';

interface CanvasContextValue {
  canvas: Canvas | null;
  elements: CanvasElement[];
  selectedIds: string[];
  activeTool: ToolType;
  viewportX: number;
  viewportY: number;
  zoom: number;
  strokeColor: string;
  fillColor: string;
  strokeWidth: number;
  isOnline: boolean;
  isDrawing: boolean;
  setActiveTool: (tool: ToolType) => void;
  setStrokeColor: (color: string) => void;
  setFillColor: (color: string) => void;
  setStrokeWidth: (width: number) => void;
  addElement: (kind: ElementKind, x: number, y: number) => CanvasElement;
  updateElement: (id: string, updates: Partial<CanvasElement>) => void;
  deleteElement: (id: string) => void;
  selectElements: (ids: string[]) => void;
  clearSelection: () => void;
  setViewport: (x: number, y: number) => void;
  setZoom: (zoom: number) => void;
  loadCanvas: (canvas: Canvas) => Promise<void>;
  startDrawing: () => void;
  stopDrawing: () => void;
  addPencilPoint: (id: string, point: Point) => void;
  resizeElement: (id: string, x: number, y: number, width: number, height: number) => void;
}

const CanvasContext = createContext<CanvasContextValue | null>(null);

export function CanvasProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [canvas, setCanvas] = useState<Canvas | null>(null);
  const [elements, setElements] = useState<CanvasElement[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activeTool, setActiveTool] = useState<ToolType>('select');
  const [viewportX, setViewportX] = useState(0);
  const [viewportY, setViewportY] = useState(0);
  const [zoom, setZoomState] = useState(1);
  const [strokeColor, setStrokeColor] = useState('#1e293b');
  const [fillColor, setFillColor] = useState('transparent');
  const [strokeWidth, setStrokeWidth] = useState(2);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isDrawing, setIsDrawing] = useState(false);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Load elements when canvas changes
  const loadCanvas = useCallback(async (newCanvas: Canvas) => {
    setCanvas(newCanvas);
    setViewportX(0);
    setViewportY(0);
    setZoomState(1);
    setSelectedIds([]);

    // Try local first
    const localElements = await getLocalElements(newCanvas.id);
    if (localElements.length > 0) {
      setElements(localElements.sort((a, b) => a.order - b.order));
    }

    // Then fetch from server
    const { data } = await supabase
      .from('canvas_elements')
      .select('*')
      .eq('canvasId', newCanvas.id)
      .order('order');
    if (data && data.length > 0) {
      const serverElements = data as CanvasElement[];
      setElements(serverElements.sort((a, b) => a.order - b.order));
      // Cache locally
      for (const el of serverElements) {
        await saveElementLocal(el);
      }
    } else if (localElements.length === 0) {
      setElements([]);
    }

    // Load local state
    const localState = await getLocalState(newCanvas.id);
    if (localState) {
      setViewportX(localState.viewportX);
      setViewportY(localState.viewportY);
      setZoomState(localState.zoom);
    }

    // Subscribe to realtime changes
    if (channelRef.current) {
      supabase.removeChannel(channelRef.current);
    }
    const channel = supabase.channel(`canvas:${newCanvas.id}`);
    channel
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'canvas_elements',
          filter: `canvasId=eq.${newCanvas.id}`,
        },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            setElements((prev) => {
              if (prev.some((e) => e.id === (payload.new as CanvasElement).id)) return prev;
              return [...prev, payload.new as CanvasElement].sort((a, b) => a.order - b.order);
            });
          } else if (payload.eventType === 'UPDATE') {
            setElements((prev) =>
              prev.map((e) => (e.id === (payload.new as CanvasElement).id ? (payload.new as CanvasElement) : e)),
            );
          } else if (payload.eventType === 'DELETE') {
            setElements((prev) => prev.filter((e) => e.id !== (payload.old as { id: string }).id));
          }
        },
      )
      .subscribe();
    channelRef.current = channel;
  }, []);

  // Save local state periodically
  useEffect(() => {
    if (!canvas) return;
    const timer = setInterval(() => {
      saveLocalState({
        canvasId: canvas.id,
        elements,
        viewportX,
        viewportY,
        zoom,
        selectedIds,
        activeTool,
        strokeColor,
        fillColor,
        strokeWidth,
        opacity: 1,
      });
    }, 5000);
    return () => clearInterval(timer);
  }, [canvas, elements, viewportX, viewportY, zoom, selectedIds, activeTool, strokeColor, fillColor, strokeWidth]);

  const addElement = useCallback(
    (kind: ElementKind, x: number, y: number): CanvasElement => {
      const el = createElement(kind, x, y, {
        canvasId: canvas?.id ?? '',
        stroke: strokeColor,
        fill: fillColor,
        strokeWidth,
        createdBy: user?.id ?? '',
        updatedBy: user?.id ?? '',
      });
      setElements((prev) => [...prev, el]);
      // Save locally
      saveElementLocal(el);
      // Sync to server
      if (isOnline && canvas) {
        supabase.from('canvas_elements').insert(el).then();
      }
      return el;
    },
    [canvas, strokeColor, fillColor, strokeWidth, user, isOnline],
  );

  const updateElement = useCallback(
    (id: string, updates: Partial<CanvasElement>) => {
      setElements((prev) =>
        prev.map((e) => (e.id === id ? { ...e, ...updates, updatedAt: new Date().toISOString() } : e)),
      );
      // Save locally
      const updated = elements.find((e) => e.id === id);
      if (updated) saveElementLocal({ ...updated, ...updates });
      // Sync to server
      if (isOnline && canvas) {
        supabase
          .from('canvas_elements')
          .update({ ...updates, updatedBy: user?.id, updatedAt: new Date().toISOString() })
          .eq('id', id)
          .then();
      }
    },
    [elements, canvas, user, isOnline],
  );

  const deleteElement = useCallback(
    (id: string) => {
      setElements((prev) => prev.filter((e) => e.id !== id));
      deleteElementLocal(id);
      if (isOnline && canvas) {
        supabase.from('canvas_elements').delete().eq('id', id).then();
      }
    },
    [canvas, isOnline],
  );

  const selectElements = useCallback((ids: string[]) => {
    setSelectedIds(ids);
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedIds([]);
  }, []);

  const setViewport = useCallback((x: number, y: number) => {
    setViewportX(x);
    setViewportY(y);
  }, []);

  const setZoom = useCallback((z: number) => {
    setZoomState(Math.max(0.1, Math.min(5, z)));
  }, []);

  const startDrawing = useCallback(() => setIsDrawing(true), []);
  const stopDrawing = useCallback(() => setIsDrawing(false), []);

  const addPencilPoint = useCallback(
    (id: string, point: Point) => {
      setElements((prev) =>
        prev.map((e) => {
          if (e.id !== id) return e;
          const newPoints = [...(e.points ?? []), point];
          const updated = { ...e, points: newPoints, updatedAt: new Date().toISOString() };
          saveElementLocal(updated);
          return updated;
        }),
      );
    },
    [],
  );

  const resizeElement = useCallback(
    (id: string, x: number, y: number, width: number, height: number) => {
      updateElement(id, { x, y, width: Math.abs(width), height: Math.abs(height) });
    },
    [updateElement],
  );

  return (
    <CanvasContext.Provider
      value={{
        canvas,
        elements,
        selectedIds,
        activeTool,
        viewportX,
        viewportY,
        zoom,
        strokeColor,
        fillColor,
        strokeWidth,
        isOnline,
        isDrawing,
        setActiveTool,
        setStrokeColor,
        setFillColor,
        setStrokeWidth,
        addElement,
        updateElement,
        deleteElement,
        selectElements,
        clearSelection,
        setViewport,
        setZoom,
        loadCanvas,
        startDrawing,
        stopDrawing,
        addPencilPoint,
        resizeElement,
      }}
    >
      {children}
    </CanvasContext.Provider>
  );
}

export function useCanvas(): CanvasContextValue {
  const ctx = useContext(CanvasContext);
  if (!ctx) throw new Error('useCanvas must be used within CanvasProvider');
  return ctx;
}
