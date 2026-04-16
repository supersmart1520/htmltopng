// ============================================================================
// Editable object types — unified DTO that Konva renders and PropertyPanel edits
// ============================================================================

export type ObjectType = "text" | "shape" | "image";

export interface BaseObject {
  id: string;
  type: ObjectType;
  name: string;
  visible: boolean;
  locked: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity: number;
}

export interface TextObject extends BaseObject {
  type: "text";
  text: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: number; // 100..900
  fontStyle: "normal" | "italic";
  color: string;
  textAlign: "left" | "center" | "right";
  letterSpacing: number; // px
  lineHeight: number; // unitless multiplier
  /** If true, Konva autosizes width (no clipping for short inline labels). */
  autoWidth?: boolean;
}

export interface ShapeObject extends BaseObject {
  type: "shape";
  fill: string;
  stroke: string;
  strokeWidth: number;
  cornerRadius: number;
  // Optional gradient, stored as CSS string for reference. Primary fill above is used.
  gradientCss?: string;
}

export interface ImageObject extends BaseObject {
  type: "image";
  src: string; // dataURL or external URL
  // Overlay (applied as tinted rect above image in canvas)
  overlayColor?: string; // "#000000" or "#ffffff"
  overlayOpacity?: number; // 0..1
  // Crop (normalized 0..1)
  cropX?: number;
  cropY?: number;
  cropWidth?: number;
  cropHeight?: number;
}

export type EditableObject = TextObject | ShapeObject | ImageObject;

// ============================================================================
// Slide = one HTML upload, with its own canvas + objects
// ============================================================================

export interface Slide {
  id: string;
  name: string;
  width: number;
  height: number;
  background: string;
  objects: EditableObject[];
}

// ============================================================================
// Alignment directives
// ============================================================================

export type AlignDirection =
  | "left"
  | "hcenter"
  | "right"
  | "top"
  | "vcenter"
  | "bottom";

export type DistributeDirection = "horizontal" | "vertical";
