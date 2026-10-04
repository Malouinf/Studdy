import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  Switch,
  TextInput,
  useWindowDimensions,
  AppState,
  Pressable,
  StyleSheet,
} from "react-native";
import * as Location from "expo-location";

import {
  LocateFixed,
  MapPin,
  ShieldCheck,
  Settings2,
  Minus,
  Plus,
  Navigation,
  EyeOff,
  ArrowLeft,
  Layers,
  X,
  Save,
} from "lucide-react-native";
import { C, common, font } from "../theme";
import { Btn, Chip, Notice, Dialog } from "../components/ui";
import CampusMap from "../components/CampusMap";
import { useStore } from "../store";
import { confidentlyInside, ghostIsEffective } from "../domain/privacy";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Campus, Position } from "../domain/types";
const DEFAULT_CAMPUS: Campus = {
  latitude: 48.895811,
  longitude: 2.099729,
  radiusM: 95,
};

export function MapScreen({
  notify,
  onExit,
}: {
  onExit: () => void;
  notify: (s: string) => void;
}) {
  const { state, update } = useStore();
  const { width } = useWindowDimensions();
  const campus = DEFAULT_CAMPUS;
  const [position, setPosition] = useState<Position | null>(null);
  const [tracking, setTracking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [follow, setFollow] = useState(false);
  const [focusKey, setFocusKey] = useState(0);
  const [editable, setEditable] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [aerial, setAerial] = useState(false);
  const [showPerimeter, setShowPerimeter] = useState(false);
  const insets = useSafeAreaInsets();
  const [now, setNow] = useState(Date.now());
  const subscription = useRef<Location.LocationSubscription | null>(null);
  const generation = useRef(0);
  const active = useRef(true);
  const hasPosition =
    position && now - position.timestamp < 60000 ? position : null;
  const inside = hasPosition ? confidentlyInside(hasPosition, campus) : false;
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  function stop() {
    generation.current++;
    subscription.current?.remove();
    subscription.current = null;
    setTracking(false);
    setBusy(false);
    setPosition(null);
  }
  useEffect(() => {
    active.current = true;
    const listener = AppState.addEventListener("change", (s) => {
      if (s !== "active") stop();
    });
    return () => {
      active.current = false;
      generation.current++;
      subscription.current?.remove();
      listener.remove();
    };
  }, []);
  async function locate() {
    if (tracking || busy) {
      stop();
      return;
    }
    const gen = ++generation.current;
    setBusy(true);
    setError("");
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!active.current || gen !== generation.current) return;
      if (!permission.granted) {
        setError(
          "Localisation refusée. Tu peux l’autoriser dans les réglages de ton navigateur ou de ton téléphone.",
        );
        return;
      }
      const sub = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: 5000,
          distanceInterval: 5,
        },
        (result) => {
          if (gen !== generation.current || !active.current) return;
          const p = {
            latitude: result.coords.latitude,
            longitude: result.coords.longitude,
            accuracy: result.coords.accuracy ?? Infinity,
            timestamp: result.timestamp,
          };
          if (!confidentlyInside(p, campus)) {
            setPosition(null);
            setError(
              "Position hors périmètre ou trop imprécise : elle n’est ni affichée ni partagée en vue élève.",
            );
            return;
          }
          setPosition(p);
          setNow(Date.now());
          setError("");
        },
        (reason) => {
          if (gen === generation.current && active.current) {
            setError(`Position indisponible : ${reason}`);
            stop();
          }
        },
      );
      if (!active.current || gen !== generation.current) {
        sub.remove();
        return;
      }
      subscription.current = sub;
      setTracking(true);
      setFollow(true);
    } catch {
      if (active.current && gen === generation.current)
        setError(
          "Impossible d’obtenir ta position. Vérifie la permission et utilise localhost ou HTTPS.",
        );
    } finally {
      if (active.current && gen === generation.current) setBusy(false);
    }
  }
  const effectiveGhost = ghostIsEffective(state, now);
  return (
    <View style={{ flex: 1 }} testID="fullscreen-map-screen">
      <View style={StyleSheet.absoluteFill}>
        <CampusMap
          campus={campus}
          position={hasPosition}
          follow={follow}
          focusKey={focusKey}
          editable={false}
          onCenter={() => {}}
          aerial={aerial}
          showPerimeter={showPerimeter}
          onPan={() => setFollow(false)}
        />
      </View>
      <View
        pointerEvents="box-none"
        style={{
          position: "absolute",
          top: Math.max(insets.top, 16),
          left: 16,
          right: 16,
          flexDirection: "row",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: 10,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 10,
            flexShrink: 1,
          }}
        >
          <MapControl
            icon={ArrowLeft}
            label="Quitter la carte"
            onPress={onExit}
          />
          {width >= 600 && (
            <View style={styles.pill}>
              <Text
                style={{ color: C.ink, fontFamily: font.bold, fontSize: 13 }}
              >
                Saint-Érembert
              </Text>
              <Text
                style={{
                  color: C.muted,
                  fontFamily: font.regular,
                  fontSize: 10,
                }}
              >
                Ma carte
              </Text>
            </View>
          )}
        </View>
        <View style={{ flexDirection: "row", gap: 8 }}>
          <MapControl
            icon={Settings2}
            label="Réglages de la carte"
            onPress={() => setSettingsOpen(true)}
          />
        </View>
      </View>
      {(state.visibility === "public" || editable || !!error) && (
        <View
          pointerEvents="box-none"
          style={{
            position: "absolute",
            top: Math.max(insets.top, 16) + 62,
            left: 16,
            right: 16,
            gap: 8,
            alignItems: "center",
          }}
        >
          {state.visibility === "public" && (
            <View style={[styles.pill, { maxWidth: 650 }]}>
              <Text style={styles.status}>
                Position privée ·{" "}
                {effectiveGhost
                  ? "Ghost te garde invisible."
                  : "Ta position reste sur cet appareil."}{" "}
                Aucun partage réel.
              </Text>
            </View>
          )}
          {editable && (
            <View
              style={[
                styles.pill,
                { flexDirection: "row", gap: 12, alignItems: "center" },
              ]}
            >
              <Text style={styles.status}>
                Touche la carte pour placer le centre.
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Terminer le placement"
                onPress={() => {
                  setEditable(false);
                  setSettingsOpen(true);
                }}
              >
                <CheckIcon />
              </Pressable>
            </View>
          )}
          {!!error && (
            <View
              style={[
                styles.pill,
                { maxWidth: 650, flexDirection: "row", gap: 10 },
              ]}
            >
              <Text
                accessibilityRole="alert"
                style={[styles.status, { flex: 1 }]}
              >
                {error}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Fermer l’erreur"
                onPress={() => setError("")}
              >
                <X size={18} color={C.ink} />
              </Pressable>
            </View>
          )}
        </View>
      )}
      <View
        pointerEvents="box-none"
        style={{
          position: "absolute",
          bottom: Math.max(insets.bottom, 0) + 32,
          left: 16,
          gap: 10,
          alignItems: "flex-start",
        }}
      >
        <View
          style={[styles.pill, { padding: 5, flexDirection: "row", gap: 3 }]}
        >
          {(
            [
              { value: false, label: "Plan" },
              { value: true, label: "Vue aérienne" },
            ] as const
          ).map((item) => (
            <Pressable
              key={item.label}
              accessibilityRole="button"
              accessibilityState={{ selected: aerial === item.value }}
              aria-selected={aerial === item.value}
              onPress={() => setAerial(item.value)}
              style={{
                backgroundColor: aerial === item.value ? C.ink : "transparent",
                borderRadius: 10,
                paddingHorizontal: 13,
                paddingVertical: 11,
              }}
            >
              <Text
                style={{
                  fontFamily: font.bold,
                  fontSize: 12,
                  color: aerial === item.value ? C.white : C.ink,
                }}
              >
                {item.label}
              </Text>
            </Pressable>
          ))}
        </View>
        <View style={{ flexDirection: "row", gap: 8 }}>
          <MapControl
            icon={LocateFixed}
            label={
              busy
                ? "Annuler la recherche"
                : tracking
                  ? "Arrêter ma localisation"
                  : "Voir ma position"
            }
            onPress={locate}
            active={tracking || busy}
          />
          <MapControl
            icon={MapPin}
            label="Recentrer sur le lycée"
            onPress={() => {
              setFollow(false);
              setFocusKey((x) => x + 1);
            }}
          />
          {!!hasPosition && (
            <MapControl
              icon={Navigation}
              label="Me recentrer"
              onPress={() => {
                setFollow(true);
                setFocusKey((x) => x + 1);
              }}
            />
          )}
        </View>
      </View>
      {settingsOpen && (
        <Dialog
          title="Réglages de la carte"
          close={() => setSettingsOpen(false)}
        >
          <View style={{ gap: 16 }}>
            <Notice icon={ShieldCheck}>
              Ta position reste sur cet appareil et s’affiche uniquement dans le
              périmètre du lycée.
            </Notice>
            <View
              style={[common.row, { justifyContent: "space-between", gap: 12 }]}
            >
              <Text style={[common.label, { flex: 1 }]}>
                Afficher le périmètre du lycée
              </Text>
              <Switch
                accessibilityLabel="Afficher le périmètre du lycée"
                value={showPerimeter}
                onValueChange={setShowPerimeter}
              />
            </View>
            <Text style={[common.subtitle, { fontSize: 12 }]}>
              Le cercle est approximatif et ne représente pas les limites
              officielles du lycée. Le plan utilise OpenStreetMap ; la vue
              aérienne Web utilise les photographies IGN. Ces fonds externes
              reçoivent les requêtes des zones affichées. Cela améliore la
              lisibilité, pas la précision du GPS.
            </Text>
            {hasPosition && (
              <View style={[common.panel, { padding: 20 }]}>
                <Text style={common.label}>Ma mesure GPS</Text>
                <Text selectable style={[common.subtitle, { fontSize: 12 }]}>
                  {hasPosition.latitude.toFixed(6)},{" "}
                  {hasPosition.longitude.toFixed(6)}
                  {`\n`}Précision estimée : ±{Math.round(hasPosition.accuracy)}{" "}
                  m{`\n`}
                  {inside
                    ? "À l’intérieur du périmètre du lycée"
                    : "Hors périmètre ou précision insuffisante"}
                  {`\n`}Mesure reçue il y a{" "}
                  {Math.max(
                    0,
                    Math.floor((now - hasPosition.timestamp) / 1000),
                  )}{" "}
                  s
                </Text>
              </View>
            )}
          </View>
        </Dialog>
      )}
    </View>
  );
}
function CheckIcon() {
  return (
    <Text style={{ fontFamily: font.bold, color: C.green }}>Terminer</Text>
  );
}
function MapControl({
  icon: Icon,
  label,
  onPress,
  active = false,
}: {
  icon: typeof MapPin;
  label: string;
  onPress: () => void;
  active?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.control,
        {
          backgroundColor: active ? C.coral : C.white,
          opacity: pressed ? 0.7 : 1,
        },
      ]}
    >
      <Icon size={21} color={active ? C.white : C.ink} />
    </Pressable>
  );
}
const styles = StyleSheet.create({
  control: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: "#2412471A",
    justifyContent: "center",
    alignItems: "center",
    elevation: 3,
  },
  pill: {
    backgroundColor: C.white,
    borderRadius: 15,
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: "#2412471A",
    elevation: 3,
  },
  status: {
    fontFamily: font.medium,
    color: C.ink,
    fontSize: 12,
    lineHeight: 18,
  },
});
