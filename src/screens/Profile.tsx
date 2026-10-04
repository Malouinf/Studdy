import { UsernameCard } from "../social/UsernameCard";
import { useSocial } from "../social/SocialProvider";
import React, { useState } from "react";
import { View, Text, TextInput, Switch, Platform } from "react-native";
import {
  Code2,
  ShieldCheck,
  LogOut,
  Save,
  Download,
  Trash2,
  Ban,
  MapPin,
} from "lucide-react-native";
import { useStore } from "../store";
import { C, common, font } from "../theme";
import { Avatar, Btn, Chip, Dialog, Notice } from "../components/ui";
import type { Level } from "../domain/types";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";

import { useAuth } from "../auth/AuthProvider";
export function Profile({ notify }: { notify: (s: string) => void }) {
  const { session, signOut } = useAuth();
  const social = useSocial();
  const { state, update, reset } = useStore();
  const [name, setName] = useState(state.name);
  const [confirm, setConfirm] = useState(false);
  async function exportData() {
    const data = JSON.stringify(
      {
        ...state,
        sheets: state.sheets.map((s) => ({
          ...s,
          attachment: s.attachment
            ? {
                name: s.attachment.name,
                mime: s.attachment.mime,
                size: s.attachment.size,
              }
            : undefined,
        })),
      },
      null,
      2,
    );
    try {
      if (Platform.OS === "web") {
        const blob = new Blob([data], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "mes-donnees-studdy.json";
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      } else {
        const file = new File(Paths.cache, "mes-donnees-studdy.json");
        file.write(data);
        if (await Sharing.isAvailableAsync())
          await Sharing.shareAsync(file.uri);
        else notify("Le partage de fichiers est indisponible.");
      }
    } catch {
      notify("L’export n’a pas pu être créé.");
    }
  }
  return (
    <View style={{ gap: 24, maxWidth: 950 }}>
      <Btn
        onPress={() =>
          void signOut().catch(() =>
            notify("Déconnexion impossible. Vérifie ta connexion et réessaie."),
          )
        }
      >
        Me déconnecter
      </Btn>
      <View>
        <Text style={common.title}>Ton petit coin à toi.</Text>
        <Text style={common.subtitle}>
          Ton profil, tes préférences. Toujours sous ton contrôle.
        </Text>
      </View>
      <UsernameCard />
      <View style={[common.panel, { gap: 16 }]}>
        <Text style={common.sectionTitle}>Confidentialité & données</Text>
        <Notice icon={ShieldCheck}>
          Tes fiches et messages sont stockés sur cet appareil. Ils ne sont pas
          synchronisés entre utilisateurs.
        </Notice>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 9 }}>
          <Btn secondary icon={Download} onPress={exportData}>
            Exporter mes données
          </Btn>
          <Btn secondary icon={Trash2} onPress={() => setConfirm(true)}>
            Effacer mes données locales
          </Btn>
        </View>
        <Text style={[common.subtitle, { fontSize: 12 }]}>
          Ton compte est authentifié. La synchronisation des contenus et la
          transmission des signalements ne sont pas encore disponibles.
        </Text>
      </View>
      <View style={[common.panel, { gap: 16 }]}>
        <Text style={common.sectionTitle}>Comptes bloqués</Text>
        {state.blocked.length === 0 ? (
          <Text style={common.subtitle}>Tu n’as bloqué aucun compte.</Text>
        ) : (
          state.blocked.map((id) => {
            const p = state.people.find((x) => x.id === id);
            return (
              <View key={id} style={[common.row, { gap: 10 }]}>
                <Avatar name={p?.initials ?? "?"} color={p?.color} />
                <Text
                  style={{ fontFamily: font.medium, color: C.ink, flex: 1 }}
                >
                  {p?.name ?? id}
                </Text>
                <Btn
                  small
                  secondary
                  disabled={social.busy}
                  onPress={() =>
                    void social
                      .act("unblock", { id })
                      .catch((e) => notify(e.message))
                  }
                >
                  Débloquer
                </Btn>
              </View>
            );
          })
        )}
      </View>
      <View style={[common.panel, { gap: 12 }]}>
        <Text style={common.sectionTitle}>Mes signalements locaux</Text>
        {state.reports.length === 0 ? (
          <Text style={common.subtitle}>Aucun signalement enregistré.</Text>
        ) : (
          state.reports.map((r) => (
            <View
              key={r.id}
              style={{
                paddingVertical: 10,
                borderBottomWidth: 1,
                borderBottomColor: C.line,
              }}
            >
              <Text style={{ color: C.ink, fontFamily: font.medium }}>
                {r.reason}
              </Text>
              <Text style={[common.subtitle, { fontSize: 11 }]}>
                Enregistré le{" "}
                {new Date(r.createdAt).toLocaleDateString("fr-FR")} · Non
                transmis
              </Text>
            </View>
          ))
        )}
      </View>
      {confirm && (
        <Dialog title="Repartir de zéro ?" close={() => setConfirm(false)}>
          <Text style={[common.subtitle, { marginBottom: 20 }]}>
            Tes fiches, messages, favoris et signalements locaux seront effacés
            de cet appareil. Ton compte de connexion sera conservé.
          </Text>
          <Btn
            icon={Trash2}
            onPress={async () => {
              try {
                await reset();
                setName(
                  session?.user.user_metadata.display_name ?? "Mon compte",
                );
                setConfirm(false);
                notify("Les données locales ont été effacées.");
              } catch {
                notify("Impossible de réinitialiser le stockage.");
              }
            }}
          >
            Confirmer la réinitialisation
          </Btn>
        </Dialog>
      )}
    </View>
  );
}
