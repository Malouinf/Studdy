import React, { useEffect, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Circle,
  CircleMarker,
  Popup,
  ZoomControl,
  ScaleControl,
  useMap,
  useMapEvents,
} from "react-leaflet";
import { Browser } from "leaflet";
import "leaflet/dist/leaflet.css";
import "./map.web.css";
import type { CampusMapProps } from "./CampusMap.types";
const ORTHO =
  "https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ORTHOIMAGERY.ORTHOPHOTOS&STYLE=normal&TILEMATRIXSET=PM&FORMAT=image/jpeg&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}";
function Controller({
  campus,
  position,
  follow,
  focusKey,
  editable,
  onCenter,
  onPan,
}: CampusMapProps) {
  const map = useMap();
  useEffect(() => {
    const observer = new ResizeObserver(() =>
      map.invalidateSize({ pan: false }),
    );
    observer.observe(map.getContainer());
    map.invalidateSize();
    return () => observer.disconnect();
  }, [map]);
  useEffect(() => {
    if (follow && position)
      map.setView(
        [position.latitude, position.longitude],
        Math.max(map.getZoom(), 17),
      );
    else if (!follow) map.setView([campus.latitude, campus.longitude], 18);
  }, [focusKey, campus.latitude, campus.longitude]);
  useEffect(() => {
    if (follow && position) map.panTo([position.latitude, position.longitude]);
  }, [follow, position?.timestamp]);
  useMapEvents({
    click(e) {
      if (editable) onCenter(e.latlng.lat, e.latlng.lng);
    },
    dragstart() {
      onPan();
    },
  });
  return null;
}
function BaseLayer({ aerial }: { aerial: boolean }) {
  const [failed, setFailed] = useState(false);
  return (
    <>
      <TileLayer
        url={aerial ? ORTHO : "https://tile.openstreetmap.org/{z}/{x}/{y}.png"}
        attribution={
          aerial
            ? '&copy; <a href="https://cartes.gouv.fr/">IGN — Géoplateforme</a>'
            : '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        }
        detectRetina
        maxZoom={20}
        // Retina requests z+1. Never fetch beyond the provider's native z=19.
        maxNativeZoom={Browser.retina ? 18 : 19}
        keepBuffer={2}
        eventHandlers={{
          tileerror: () => setFailed(true),
          load: () => {},
          tileload: () => setFailed(false),
        }}
      />
      {failed && (
        <div className="map-load-error" role="status">
          Certaines tuiles ne sont pas disponibles. Déplace la carte ou change
          de fond.
        </div>
      )}
    </>
  );
}
export default function CampusMap(props: CampusMapProps) {
  const { campus, position, aerial, showPerimeter } = props;
  return (
    <MapContainer
      className="campus-map"
      center={[campus.latitude, campus.longitude]}
      zoom={18}
      minZoom={3}
      maxZoom={19}
      zoomControl={false}
      style={{
        width: "100%",
        height: "100%",
        background: aerial ? "#28362C" : "#F1F0E8",
        zIndex: 0,
      }}
      scrollWheelZoom
    >
      <BaseLayer key={aerial ? "aerial" : "plan"} aerial={aerial} />
      <ZoomControl position="bottomright" />
      <ScaleControl position="bottomright" imperial={false} />
      {showPerimeter && (
        <Circle
          center={[campus.latitude, campus.longitude]}
          radius={campus.radiusM}
          pathOptions={{
            color: aerial ? "#FFE1A4" : "#3A0CA3",
            fillOpacity: 0.025,
            weight: 2,
            dashArray: "6 8",
          }}
        >
          <Popup>Périmètre indicatif du lycée</Popup>
        </Circle>
      )}
      <CircleMarker
        center={[campus.latitude, campus.longitude]}
        radius={8}
        pathOptions={{
          color: "#FFFFFF",
          fillColor: "#3A0CA3",
          fillOpacity: 1,
          weight: 3,
        }}
      >
        <Popup>Saint-Érembert · centre du périmètre du lycée</Popup>
      </CircleMarker>
      {position && (
        <>
          <Circle
            center={[position.latitude, position.longitude]}
            radius={position.accuracy}
            pathOptions={{ color: "#3A0CA3", weight: 1, fillOpacity: 0.07 }}
          />
          <CircleMarker
            center={[position.latitude, position.longitude]}
            radius={9}
            pathOptions={{
              color: "white",
              fillColor: "#3A0CA3",
              fillOpacity: 1,
              weight: 3,
            }}
          >
            <Popup>
              Ta position personnelle · précision estimée{" "}
              {Math.round(position.accuracy)} m
            </Popup>
          </CircleMarker>
        </>
      )}
      <Controller {...props} />
    </MapContainer>
  );
}
