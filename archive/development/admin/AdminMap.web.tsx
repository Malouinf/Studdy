import React, { useEffect } from "react";
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Circle,
  Popup,
  useMap,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import "../components/map.web.css";
import type { DevUser } from "./api";
function Focus({ point }: { point?: DevUser }) {
  const map = useMap();
  useEffect(() => {
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [map]);
  useEffect(() => {
    if (point?.latitude != null && point.longitude != null)
      map.setView([point.latitude, point.longitude], 16);
  }, [point?.id]);
  return null;
}
export default function AdminMap({
  users,
  selected,
}: {
  users: DevUser[];
  selected?: string;
}) {
  return (
    <MapContainer
      center={[48.895811, 2.099729]}
      zoom={13}
      style={{ height: "100%", width: "100%" }}
    >
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution="&copy; OpenStreetMap"
        maxZoom={19}
      />
      <Focus point={users.find((u) => u.id === selected)} />
      {users.map((u) => (
        <React.Fragment key={u.id}>
          <Circle
            center={[u.latitude!, u.longitude!]}
            radius={u.accuracy ?? 1}
            pathOptions={{ color: "#3A0CA3", weight: 1, fillOpacity: 0.07 }}
          />
          <CircleMarker
            center={[u.latitude!, u.longitude!]}
            radius={9}
            pathOptions={{
              color: "#fff",
              fillColor: "#3A0CA3",
              fillOpacity: 1,
            }}
          >
            <Popup>
              <strong>{u.name}</strong>
              <br />
              {u.email}
              <br />
              Précision : {Math.round(u.accuracy ?? 0)} m
            </Popup>
          </CircleMarker>
        </React.Fragment>
      ))}
    </MapContainer>
  );
}
