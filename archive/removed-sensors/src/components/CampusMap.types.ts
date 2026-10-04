import type { Campus, Position } from "../domain/types";
export type CampusMapProps = {
  campus: Campus;
  position: Position | null;
  follow: boolean;
  focusKey: number;
  editable: boolean;
  aerial: boolean;
  showPerimeter: boolean;
  onPan: () => void;
  onCenter: (lat: number, lng: number) => void;
};
