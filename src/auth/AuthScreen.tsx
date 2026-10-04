import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { supabase, redirectUrl } from "./client";
import { useAuth } from "./AuthProvider";
import { C, common, font } from "../theme";
import { Logo } from "../components/illustrations";
import { Btn, Notice } from "../components/ui";
export function AuthScreen() {
  const { recovery, finishRecovery, error: sessionError, signOut } = useAuth();
  const [mode, setMode] = useState<"login" | "signup" | "forgot">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [show, setShow] = useState(false);
  async function submit() {
    if (!supabase) return;
    setError("");
    setMessage("");
    if (!recovery && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Saisis une adresse e-mail valide.");
      return;
    }
    if (
      (recovery || mode === "signup") &&
      (password.length < 10 || password !== confirm)
    ) {
      setError(
        "Utilise au moins 10 caractères et confirme le même mot de passe.",
      );
      return;
    }
    if (mode === "signup" && !recovery && !name.trim()) {
      setError("Indique ton prénom.");
      return;
    }
    setBusy(true);
    try {
      if (recovery) {
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        setPassword("");
        setConfirm("");
        finishRecovery();
      } else if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: redirectUrl(),
            data: { display_name: name.trim() },
          },
        });
        if (error) throw error;
        if (!data.session)
          setMessage(
            "Vérifie ta boîte mail pour confirmer ton adresse, puis connecte-toi.",
          );
        setPassword("");
        setConfirm("");
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(
          email.trim(),
          { redirectTo: redirectUrl() },
        );
        if (error) throw error;
        setMessage(
          "Si cette adresse correspond à un compte, un e-mail de réinitialisation sera envoyé. Ouvre le lien sur cet appareil.",
        );
      }
    } catch (e) {
      const code = (e as { code?: string }).code;
      setError(
        code === "invalid_credentials"
          ? "E-mail ou mot de passe incorrect."
          : code === "email_not_confirmed"
            ? "Confirme ton adresse e-mail avant de te connecter."
            : code === "over_email_send_rate_limit" ||
                code === "over_request_rate_limit"
              ? "Trop de tentatives. Patiente quelques minutes."
              : code === "weak_password"
                ? "Choisis un mot de passe plus robuste."
                : "Impossible de terminer cette demande. Vérifie ta connexion et réessaie.",
      );
    } finally {
      setBusy(false);
    }
  }
  const input = {
    backgroundColor: C.bg,
    borderRadius: 14,
    padding: 16,
    fontFamily: font.regular,
    color: C.ink,
    fontSize: 16,
  };
  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: C.bg }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: "flex-start",
          alignItems: "center",
          padding: 24,
        }}
      >
        <View
          style={{
            width: "100%",
            maxWidth: 480,
            gap: 20,
            backgroundColor: C.white,
            borderRadius: 32,
            padding: 28,
            borderWidth: 1,
            borderColor: C.line,
          }}
        >
          <View
            style={{
              backgroundColor: C.butter,
              borderRadius: 24,
              padding: 22,
              gap: 16,
            }}
          >
            <Logo size={52} />
            <Text
              style={{
                fontFamily: font.bold,
                fontSize: 30,
                lineHeight: 34,
                letterSpacing: -1,
                color: C.iris,
              }}
            >
              Les bons potes.{"\n"}Au bon endroit.
            </Text>
          </View>
          <Text style={{ fontFamily: font.bold, color: C.coral, fontSize: 18 }}>
            Studdy
          </Text>
          <Text style={[common.title, { fontSize: 34 }]}>
            {recovery
              ? "Un nouveau départ."
              : mode === "signup"
                ? "Rejoins tes potes."
                : mode === "forgot"
                  ? "Mot de passe oublié ?"
                  : "Content de te revoir."}
          </Text>
          <Text style={common.subtitle}>
            Saint-Érembert · Ton compte personnel
          </Text>
          {!supabase && (
            <Notice warning>
              La connexion est temporairement indisponible. Réessaie plus tard.
            </Notice>
          )}
          {!!(error || sessionError) && (
            <Notice warning>{error || sessionError}</Notice>
          )}
          {!!message && <Notice>{message}</Notice>}
          {mode === "signup" && !recovery && (
            <TextInput
              accessibilityLabel="Prénom"
              placeholder="Ton prénom"
              value={name}
              onChangeText={setName}
              style={input}
              maxLength={60}
            />
          )}{" "}
          {!recovery && (
            <TextInput
              accessibilityLabel="Adresse e-mail"
              placeholder="Adresse e-mail"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              autoComplete="email"
              style={input}
            />
          )}{" "}
          {(recovery || mode !== "forgot") && (
            <>
              <TextInput
                accessibilityLabel="Mot de passe"
                placeholder={
                  recovery || mode === "signup"
                    ? "Mot de passe · 10 caractères minimum"
                    : "Mot de passe"
                }
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!show}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete={
                  recovery || mode === "signup"
                    ? "new-password"
                    : "current-password"
                }
                style={input}
              />
              <Pressable
                accessibilityRole="button"
                onPress={() => setShow((v) => !v)}
              >
                <Text style={{ color: C.muted }}>
                  {show ? "Masquer" : "Afficher"} le mot de passe
                </Text>
              </Pressable>
            </>
          )}
          {(recovery || mode === "signup") && (
            <TextInput
              accessibilityLabel="Confirmer le mot de passe"
              placeholder="Confirmer le mot de passe"
              value={confirm}
              onChangeText={setConfirm}
              secureTextEntry={!show}
              autoCapitalize="none"
              autoComplete="new-password"
              style={input}
            />
          )}
          <Btn disabled={busy || !supabase} onPress={() => void submit()}>
            {busy
              ? "Un instant…"
              : recovery
                ? "Enregistrer le mot de passe"
                : mode === "signup"
                  ? "Créer mon compte"
                  : mode === "forgot"
                    ? "Recevoir un lien"
                    : "Me connecter"}
          </Btn>
          {!recovery && (
            <>
              <Pressable
                disabled={busy}
                onPress={() => {
                  setMode(mode === "signup" ? "login" : "signup");
                  setError("");
                  setMessage("");
                  setPassword("");
                  setConfirm("");
                }}
              >
                <Text style={{ color: C.coral, textAlign: "center" }}>
                  {mode === "signup"
                    ? "J’ai déjà un compte"
                    : "Créer un compte"}
                </Text>
              </Pressable>
              <Pressable
                disabled={busy}
                onPress={() => {
                  setMode(mode === "forgot" ? "login" : "forgot");
                  setError("");
                  setMessage("");
                  setPassword("");
                }}
              >
                <Text style={{ color: C.muted, textAlign: "center" }}>
                  {mode === "forgot"
                    ? "Retour à la connexion"
                    : "Mot de passe oublié ?"}
                </Text>
              </Pressable>
            </>
          )}
          {recovery && (
            <Btn
              onPress={() =>
                void signOut().catch(() =>
                  setError("Déconnexion impossible. Réessaie."),
                )
              }
            >
              Annuler et me déconnecter
            </Btn>
          )}
          <Text style={{ color: C.muted, fontSize: 12, textAlign: "center" }}>
            Ton adresse e-mail sert à sécuriser ton compte. Les fiches et
            messages restent locaux pour le moment.
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
