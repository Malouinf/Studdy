import React, { useEffect, useState } from "react";
import { View, Text, ActivityIndicator } from "react-native";
import { useAuth } from "../auth/AuthProvider";
import { devCall, type DevStatus } from "./api";
import { AdminPanel } from "./AdminPanel";
import { Btn } from "../components/ui";
export function AdminGate({ children }: { children: React.ReactNode }) {
  const { session } = useAuth();
  const [status, setStatus] = useState<DevStatus | null>(null);
  const [error, setError] = useState(false);
  const [app, setApp] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    setStatus(null);
    setError(false);
    const load = async () => {
      try {
        const value = await devCall<DevStatus>("status");
        if (active) {
          setStatus(value);
          setError(false);
        }
      } catch (e) {
        if (active) {
          const code = (e as { code?: string }).code;
          if (code === "PGRST202") {
            setStatus({ admin: false, enabled: false });
          } else {
            setStatus(null);
            setError(true);
          }
        }
      }
    };
    void load();
    const timer = setInterval(load, 15000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [session?.user.id, retry]);
  if (error)
    return (
      <View style={{ flex: 1, justifyContent: "center", padding: 30, gap: 15 }}>
        <Text>Impossible de vérifier les droits du compte.</Text>
        <Btn onPress={() => setRetry((v) => v + 1)}>Réessayer</Btn>
      </View>
    );
  if (!status) return <ActivityIndicator style={{ flex: 1 }} />;
  if (status.admin && !app) return <AdminPanel openApp={() => setApp(true)} />;
  return (
    <View style={{ flex: 1 }}>
      {status.admin && (
        <Btn onPress={() => setApp(false)}>
          Retour au panneau administrateur
        </Btn>
      )}
      {children}
    </View>
  );
}
