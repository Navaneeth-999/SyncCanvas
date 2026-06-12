export type ToolType =
  | 'select'
  | 'pan'
  | 'rectangle'
  | 'ellipse'
  | 'line'
  | 'arrow'
  | 'text'
  | 'pencil'
  | 'eraser';

export type ElementKind = 'rectangle' | 'ellipse' | 'line' | 'arrow' | 'text' | 'pencil';

export interface Point {
  x: number;
  y: number;
}

export interface CanvasElement {
  id: string;
  canvasId: string;
  kind: ElementKind;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  fill: string;
  stroke: string;
  strokeWidth: number;
  opacity: number;
  points?: Point[];       // for pencil/line/arrow
  text?: string;          // for text elements
  fontSize?: number;
  fontFamily?: string;
  locked: boolean;
  visible: boolean;
  order: number;
  createdBy: string;
  updatedBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface Canvas {
  id: string;
  name: string;
  description: string;
  thumbnail: string;
  ownerId: string;
  isPublic: boolean;
  backgroundColor: string;
  width: number;
  height: number;
  zoom: number;
  createdAt: string;
  updatedAt: string;
}

export interface Collaborator {
  id: string;
  canvasId: string;
  userId: string;
  email: string;
  role: 'owner' | 'editor' | 'viewer';
  cursor?: Point;
  cursorUpdatedAt: string;
  joinedAt: string;
}

export interface LocalCanvasState {
  elements: CanvasElement[];
  viewportX: number;
  viewportY: number;
  zoom: number;
  selectedIds: string[];
  activeTool: ToolType;
  strokeColor: string;
  fillColor: string;
  strokeWidth: number;
  opacity: number;
}
