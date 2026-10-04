import React, { useEffect, useState } from "react";
import { View, Text, TextInput } from "react-native";
import { useSocial } from "./SocialProvider";
import { useStore } from "../store";
import { Btn, Notice } from "../components/ui";
import { common } from "../theme";
export function UsernameCard() {
  const { data, act, busy, loading, error, refresh } = useSocial();
  const { state } = useStore();
  const [username, setUsername] = useState("");
  const [name, setName] = useState(state.name);
  const [feedback, setFeedback] = useState("");
  useEffect(() => {
    setUsername(data.profile?.username ?? "");
    if (data.profile) setName(data.profile.name);
  }, [data.profile?.username, data.profile?.name]);
  return (
    <View style={[common.panel, { gap: 12 }]}>
      <Text style={common.sectionTitle}>
        {data.profile
          ? `@${data.profile.username}`
          : "Choisis ton pseudo unique"}
      </Text>
      <Text style={common.subtitle}>
        Tes amis te retrouveront avec ce pseudo. 3 à 24 lettres sans accents,
        chiffres ou tirets bas. Les majuscules et minuscules désignent le même
        pseudo.
      </Text>
      <TextInput
        accessibilityLabel="Pseudo unique"
        placeholder="ton_pseudo"
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={24}
        value={username}
        onChangeText={setUsername}
        style={common.input}
      />
      <TextInput
        accessibilityLabel="Prénom public"
        placeholder="Prénom affiché"
        value={name}
        onChangeText={setName}
        maxLength={30}
        style={common.input}
      />
      <Btn
        disabled={
          busy ||
          loading ||
          !!error ||
          !name.trim() ||
          !/^[a-z0-9][a-z0-9_]{2,23}$/.test(username.trim().toLowerCase())
        }
        onPress={() => {
          void act("save_profile", {
            username: username.trim().toLowerCase(),
            name: name.trim(),
          })
            .then(() => setFeedback("Profil enregistré."))
            .catch((e) => setFeedback(e.message));
        }}
      >
        Enregistrer mon pseudo
      </Btn>
      {!!feedback && <Notice>{feedback}</Notice>}
      {!!error && (
        <>
          <Notice warning>{error}</Notice>
          <Btn secondary onPress={() => void refresh()}>
            Réessayer
          </Btn>
        </>
      )}
    </View>
  );
}
