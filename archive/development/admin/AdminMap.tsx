import React, { useRef, useEffect } from "react";
import MapView, { Marker, Circle } from "react-native-maps";
import type { DevUser } from "./api";
export default function AdminMap({
  users,
  selected,
}: {
  users: DevUser[];
  selected?: string;
}) {
  const ref = useRef<MapView>(null);
  useEffect(() => {
    const u = users.find((u) => u.id === selected);
    if (u?.latitude != null && u.longitude != null)
      ref.current?.animateToRegion({
        latitude: u.latitude,
        longitude: u.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      });
  }, [selected]);
  return (
    <MapView
      ref={ref}
      style={{ flex: 1 }}
      initialRegion={{
        latitude: 48.895811,
        longitude: 2.099729,
        latitudeDelta: 0.03,
        longitudeDelta: 0.03,
      }}
    >
      {users.map((u) => (
        <React.Fragment key={u.id}>
          <Marker
            coordinate={{ latitude: u.latitude!, longitude: u.longitude! }}
            title={u.name}
            description={`${u.email} · précision ${Math.round(u.accuracy ?? 0)} m`}
          />
          <Circle
            center={{ latitude: u.latitude!, longitude: u.longitude! }}
            radius={u.accuracy ?? 1}
            strokeColor="#3A0CA3"
            fillColor="#3A0CA311"
          />
        </React.Fragment>
      ))}
    </MapView>
  );
}
