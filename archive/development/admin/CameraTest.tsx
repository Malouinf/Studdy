import React, { useEffect, useState } from "react";
import { View, Text, AppState, Platform } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { Btn, Notice } from "../components/ui";
export function CameraTest() {
  const [permission, request] = useCameraPermissions();
  const [on, setOn] = useState(false);
  const [facing, setFacing] = useState<"front" | "back">("front");
  const [error, setError] = useState("");
  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) => {
      if (s !== "active") setOn(false);
    });
    const hide = () => {
      if (document.hidden) setOn(false);
    };
    if (Platform.OS === "web")
      document.addEventListener("visibilitychange", hide);
    return () => {
      sub.remove();
      if (Platform.OS === "web")
        document.removeEventListener("visibilitychange", hide);
    };
  }, []);
  return (
    <View style={{ flex: 1, padding: 20, gap: 15 }}>
      <Text style={{ fontWeight: "700", fontSize: 22 }}>
        Test caméra · cet appareil uniquement
      </Text>
      <Text>
        Aperçu local, sans enregistrement ni transmission. La caméra s’arrête en
        quittant cet écran.
      </Text>
      {!!error && <Notice warning>{error}</Notice>}
      {on && permission?.granted ? (
        <>
          <CameraView
            style={{ flex: 1, minHeight: 240 }}
            facing={facing}
            onMountError={() => {
              setOn(false);
              setError(
                "Caméra indisponible. Ferme les autres applications qui l’utilisent.",
              );
            }}
          />
          <Btn
            onPress={() => setFacing((v) => (v === "front" ? "back" : "front"))}
          >
            Changer de caméra
          </Btn>
          <Btn onPress={() => setOn(false)}>Arrêter la caméra</Btn>
        </>
      ) : (
        <Btn
          onPress={async () => {
            setError("");
            try {
              if (Platform.OS === "web" && !window.isSecureContext)
                throw new Error(
                  "Utilise HTTPS sur téléphone ou une application native.",
                );
              const p = permission?.granted ? permission : await request();
              if (!p.granted)
                throw new Error(
                  "Autorisation caméra refusée. Tu peux la modifier dans les réglages de cet appareil.",
                );
              setOn(true);
            } catch (e) {
              setError(e instanceof Error ? e.message : "Caméra indisponible.");
            }
          }}
        >
          Autoriser et tester ma caméra
        </Btn>
      )}
    </View>
  );
}
