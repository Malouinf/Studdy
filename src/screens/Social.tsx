import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  ActivityIndicator,
} from "react-native";
import { C, common } from "../theme";
import { Avatar, Btn, Chip, Empty, Notice } from "../components/ui";
import {
  asPerson,
  socialCall,
  useSocial,
  type SocialPerson,
} from "../social/SocialProvider";
import { UsernameCard } from "../social/UsernameCard";
import type { Person } from "../domain/types";
export function Friends({
  message,
  report,
  notify,
}: {
  message: (p: Person) => void;
  report: (id: string) => void;
  notify: (s: string) => void;
}) {
  const { data, error, loading, busy, act, refresh } = useSocial();
  const [tab, setTab] = useState("Mes amis");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SocialPerson[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [generation, setGeneration] = useState(0);
  const version = useRef(0);
  useEffect(() => {
    const current = ++version.current;
    setResults([]);
    setSearchError("");
    const q = query.trim().replace(/^@/, "").toLowerCase();
    if (tab !== "Rechercher" || q.length < 3) {
      setSearching(false);
      return;
    }
    setSearching(true);
    const timer = setTimeout(() => {
      void socialCall<SocialPerson[]>("search", { query: q })
        .then((r) => {
          if (current === version.current) setResults(r);
        })
        .catch(() => {
          if (current === version.current)
            setSearchError("Recherche indisponible. Réessaie.");
        })
        .finally(() => {
          if (current === version.current) setSearching(false);
        });
    }, 350);
    return () => {
      clearTimeout(timer);
      version.current++;
    };
  }, [query, tab, generation]);
  async function run(action: string, p: SocialPerson) {
    try {
      await act(action, { id: p.id });
      setGeneration((v) => v + 1);
      notify(
        action === "request"
          ? "Invitation envoyée."
          : action === "accept"
            ? "Invitation acceptée."
            : "Modification enregistrée.",
      );
    } catch (e) {
      notify(e instanceof Error ? e.message : "Action impossible.");
    }
  }
  const people =
    tab === "Rechercher"
      ? results
      : data.people.filter(
          (p) => p.friendship === (tab === "Mes amis" ? "accepted" : "pending"),
        );
  return (
    <View style={{ gap: 20 }}>
      <Text style={common.title}>La bonne équipe.</Text>
      <UsernameCard />
      <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
        {["Mes amis", "Invitations", "Rechercher"].map((t) => (
          <Chip
            key={t}
            label={t}
            active={tab === t}
            onPress={() => setTab(t)}
          />
        ))}
      </View>
      {tab === "Rechercher" && (
        <TextInput
          accessibilityLabel="Rechercher un pseudo"
          style={common.input}
          placeholder="@pseudo · 3 caractères minimum"
          autoCapitalize="none"
          autoCorrect={false}
          value={query}
          onChangeText={setQuery}
          maxLength={25}
        />
      )}
      <Btn
        secondary
        disabled={busy}
        onPress={() => {
          void refresh();
          setGeneration((v) => v + 1);
        }}
      >
        Actualiser
      </Btn>
      {!!(error || searchError) && (
        <Notice warning>{error || searchError}</Notice>
      )}
      {(loading || searching) && <ActivityIndicator color={C.iris} />}
      <FlatList
        scrollEnabled={false}
        data={people}
        keyExtractor={(p) => p.id}
        renderItem={({ item: p }) => (
          <View style={[common.panel, { gap: 12, marginBottom: 12 }]}>
            <View style={[common.row, { gap: 12 }]}>
              <Avatar
                name={p.name.slice(0, 2).toUpperCase()}
                color={C.butter}
              />
              <View>
                <Text style={common.sectionTitle}>{p.name}</Text>
                <Text style={common.subtitle}>@{p.username}</Text>
              </View>
            </View>
            <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
              {p.friendship === "accepted" ? (
                <>
                  <Btn
                    disabled={busy || !!error}
                    onPress={() => message(asPerson(p))}
                  >
                    Discuter
                  </Btn>
                  <Btn
                    secondary
                    disabled={busy || !!error}
                    onPress={() => void run("remove", p)}
                  >
                    Retirer
                  </Btn>
                </>
              ) : p.friendship === "pending" ? (
                p.incoming ? (
                  <>
                    <Btn
                      disabled={busy || !!error}
                      onPress={() => void run("accept", p)}
                    >
                      Accepter
                    </Btn>
                    <Btn
                      secondary
                      disabled={busy || !!error}
                      onPress={() => void run("remove", p)}
                    >
                      Refuser
                    </Btn>
                  </>
                ) : (
                  <Btn
                    secondary
                    disabled={busy || !!error}
                    onPress={() => void run("remove", p)}
                  >
                    Annuler la demande
                  </Btn>
                )
              ) : (
                <Btn
                  disabled={busy || !!error || !data.profile}
                  onPress={() => void run("request", p)}
                >
                  Ajouter
                </Btn>
              )}
              <Btn
                secondary
                disabled={busy || !!error || !data.profile}
                onPress={() => void run("block", p)}
              >
                Bloquer
              </Btn>
            </View>
          </View>
        )}
      />
      {!people.length && !loading && !searching && !error && !searchError && (
        <Empty
          title="Personne ici pour l’instant"
          detail={
            tab === "Rechercher"
              ? "Saisis le pseudo de ton ami. Il doit d’abord le choisir dans son profil."
              : "Les nouvelles invitations apparaîtront ici."
          }
        />
      )}
      <Text style={common.subtitle}>
        Les demandes sont synchronisées entre comptes. Les messages restent
        locaux pour le moment.
      </Text>
    </View>
  );
}
