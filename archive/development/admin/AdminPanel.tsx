import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  Pressable,
  useWindowDimensions,
  AppState,
  TextInput,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../auth/AuthProvider";
import { devCall, visiblePositions, type Snapshot } from "./api";
import { Btn, Notice } from "../components/ui";
import { supabase } from "../auth/client";
import { LiveMonitor } from "../live/LiveMonitor";
import { CameraTest } from "./CameraTest";
import { MessageTest } from "./MessageTest";
import { Dialog } from "../components/ui";
import { C, font } from "../theme";
import AdminMap from "./AdminMap";
export function AdminPanel({ openApp }: { openApp: () => void }) {
  const { signOut } = useAuth();
  const [section, setSection] = useState<
    "map" | "camera" | "messages" | "live"
  >("map");
  const [deleting, setDeleting] = useState<{ id: string; email: string }>();
  const [confirmation, setConfirmation] = useState("");
  const [data, setData] = useState<Snapshot>();
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now());
  const wide = useWindowDimensions().width > 850;
  useEffect(() => {
    let alive = true;
    let loading = false;
    const load = async () => {
      if (loading) return;
      if (
        AppState.currentState !== "active" ||
        (Platform.OS === "web" && document.hidden)
      ) {
        if (alive) setData(undefined);
        return;
      }
      loading = true;
      try {
        const d = await devCall<Snapshot>("snapshot");
        if (alive) {
          setData(d);
          setError("");
          setNow(Date.now());
        }
      } catch {
        if (alive) {
          setData(undefined);
          setError(
            "Accès indisponible : droits administrateur, connexion ou déploiement à vérifier.",
          );
        }
      } finally {
        loading = false;
      }
    };
    void load();
    const timer = setInterval(load, 3000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, []);
  const positions = data?.enabled ? visiblePositions(data.users, now) : [];
  async function toggle() {
    setBusy(true);
    try {
      await devCall("toggle", { enabled: !data?.enabled });
      setData(await devCall<Snapshot>("snapshot"));
    } catch {
      setError("Impossible de modifier le suivi.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#FAF8FF" }}>
      <View
        style={{
          padding: 24,
          gap: 16,
          backgroundColor: C.butter,
          borderBottomWidth: 1,
          borderBottomColor: C.line,
        }}
      >
        <Text
          style={{
            fontSize: 30,
            fontFamily: font.bold,
            letterSpacing: -1,
            color: C.iris,
          }}
        >
          Administration · Développement
        </Text>
        <Text>
          Positions volontaires au premier plan · actualisation toutes les 3
          secondes · aucun historique des trajets.
        </Text>
        <View style={{ flexDirection: "row", gap: 10, flexWrap: "wrap" }}>
          <Btn disabled={busy || !data} onPress={() => void toggle()}>
            {data?.enabled
              ? "Désactiver le suivi et effacer les positions"
              : "Activer la période de test"}
          </Btn>
          <Btn
            secondary={section !== "live"}
            onPress={() => setSection("live")}
          >
            Directs caméra et micro
          </Btn>
          <Btn secondary={section !== "map"} onPress={() => setSection("map")}>
            Carte et comptes
          </Btn>
          <Btn
            secondary={section !== "messages"}
            onPress={() => setSection("messages")}
          >
            Tester les messages
          </Btn>
          <Btn
            secondary={section !== "camera"}
            onPress={() => setSection("camera")}
          >
            Tester ma caméra
          </Btn>
          <Btn onPress={openApp}>Ouvrir l’application</Btn>
          <Btn
            onPress={() =>
              void signOut().catch(() => setError("Déconnexion impossible."))
            }
          >
            Déconnexion
          </Btn>
        </View>
        {error ? (
          <Notice warning>{error}</Notice>
        ) : (
          <Text>
            {positions.length} position(s) récente(s) ·{" "}
            {data?.users.length ?? 0} compte(s) · Suivi{" "}
            {data?.enabled ? "activé" : "désactivé"}
          </Text>
        )}
      </View>
      {section === "live" ? (
        <LiveMonitor />
      ) : section === "camera" ? (
        <CameraTest />
      ) : section === "messages" ? (
        <MessageTest />
      ) : (
        <View
          style={{
            flex: 1,
            flexDirection: wide ? "row" : "column",
            minHeight: 0,
          }}
        >
          <View style={{ flex: 1, minHeight: 200 }}>
            <AdminMap users={positions} selected={selected} />
          </View>
          <FlatList
            style={wide ? { width: 330 } : { maxHeight: 210 }}
            data={data?.users ?? []}
            keyExtractor={(u) => u.id}
            ListEmptyComponent={
              <Text style={{ padding: 20 }}>Aucun compte à afficher.</Text>
            }
            renderItem={({ item: u }) => (
              <Pressable
                onPress={() => setSelected(u.id)}
                style={{
                  padding: 16,
                  borderBottomWidth: 1,
                  borderColor: "#E7E7EF",
                  backgroundColor: selected === u.id ? "#F1EEFF" : "white",
                }}
              >
                <Text style={{ fontWeight: "700" }}>{u.name}</Text>
                <Text style={{ fontSize: 12, color: "#666" }}>{u.email}</Text>
                <Text style={{ fontSize: 12, marginTop: 7 }}>
                  {positions.some((p) => p.id === u.id)
                    ? `Position reçue · ± ${Math.round(u.accuracy ?? 0)} m`
                    : u.sharing
                      ? "En attente de position récente"
                      : "Ne partage pas sa position"}
                </Text>
                <Btn
                  onPress={() => {
                    setDeleting({ id: u.id, email: u.email });
                    setConfirmation("");
                  }}
                >
                  Supprimer ce compte
                </Btn>
                {u.updated_at && (
                  <Text style={{ fontSize: 11, color: "#777" }}>
                    Dernière réception :{" "}
                    {new Date(u.updated_at).toLocaleTimeString("fr-FR")}
                  </Text>
                )}
              </Pressable>
            )}
          />
        </View>
      )}
      {deleting && (
        <Dialog
          title="Supprimer ce compte"
          close={() => {
            if (!busy) setDeleting(undefined);
          }}
        >
          <Text>
            Cette suppression de compte est irréversible dans l’application. Les
            données locales présentes sur ses appareils ne seront pas effacées à
            distance. Les comptes administrateurs sont protégés.
          </Text>
          <Text>Recopie l’adresse : {deleting.email}</Text>
          <TextInput
            accessibilityLabel="Confirmer l’adresse du compte à supprimer"
            value={confirmation}
            onChangeText={setConfirmation}
            autoCapitalize="none"
            style={{
              padding: 14,
              borderWidth: 1,
              borderColor: "#ccc",
              borderRadius: 12,
            }}
          />
          <Btn
            disabled={busy || confirmation !== deleting.email}
            onPress={async () => {
              setBusy(true);
              try {
                const { data: result, error } =
                  await supabase!.functions.invoke("admin-delete-user", {
                    body: { user_id: deleting.id, confirm_email: confirmation },
                  });
                if (error || !result?.deleted) throw new Error();
                setDeleting(undefined);
                setData(await devCall<Snapshot>("snapshot"));
              } catch {
                setError(
                  "Suppression refusée ou indisponible. Les comptes administrateurs ne peuvent pas être supprimés ici.",
                );
              } finally {
                setBusy(false);
              }
            }}
          >
            Confirmer la suppression
          </Btn>
        </Dialog>
      )}
    </SafeAreaView>
  );
}
