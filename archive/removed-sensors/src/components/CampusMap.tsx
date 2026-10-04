import React, { useEffect, useRef } from "react";
import MapView, { Circle, Marker } from "react-native-maps";
import type { CampusMapProps } from "./CampusMap.types";
export default function CampusMap({
  campus,
  position,
  follow,
  focusKey,
  editable,
  onCenter,
  aerial,
  showPerimeter,
  onPan,
}: CampusMapProps) {
  const ref = useRef<MapView>(null);
  useEffect(() => {
    const point = follow && position ? position : campus;
    ref.current?.animateToRegion({
      latitude: point.latitude,
      longitude: point.longitude,
      latitudeDelta: 0.002,
      longitudeDelta: 0.002,
    });
  }, [focusKey, campus.latitude, campus.longitude]);
  useEffect(() => {
    if (follow && position) ref.current?.animateCamera({ center: position });
  }, [follow, position?.timestamp]);
  return (
    <MapView
      ref={ref}
      style={{ flex: 1 }}
      mapType={aerial ? "hybrid" : "standard"}
      onPanDrag={onPan}
      showsCompass
      showsScale
      showsBuildings
      initialRegion={{ ...campus, latitudeDelta: 0.002, longitudeDelta: 0.002 }}
      onPress={(e) => {
        if (editable)
          onCenter(
            e.nativeEvent.coordinate.latitude,
            e.nativeEvent.coordinate.longitude,
          );
      }}
    >
      {showPerimeter && (
        <Circle
          center={campus}
          radius={campus.radiusM}
          strokeColor="#3A0CA3"
          fillColor="#3A0CA308"
          strokeWidth={2}
        />
      )}
      <Marker
        coordinate={campus}
        title="Saint-Érembert"
        description="Centre du périmètre du lycée"
      />
      {position && (
        <>
          <Circle
            center={position}
            radius={position.accuracy}
            strokeColor="#3A0CA3"
            fillColor="#3A0CA322"
          />
          <Marker
            coordinate={position}
            title="Ma position personnelle"
            pinColor="#3A0CA3"
          />
        </>
      )}
    </MapView>
  );
}
