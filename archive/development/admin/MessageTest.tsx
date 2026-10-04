import React, { useState } from "react";
import { View, Text } from "react-native";
import { useStore } from "../store";
import { Messages } from "../features/messaging/screens/MessagingScreen";
import { Btn } from "../components/ui";
export function MessageTest() {
  const { state, update } = useStore();
  const [selected, select] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  return (
    <View style={{ flex: 1 }}>
      <View style={{ padding: 14, gap: 10 }}>
        <Text>
          Diagnostic local :{" "}
          {state.conversations.reduce((n, c) => n + c.messages.length, 0)}{" "}
          message(s) sur cet appareil. Les messages des autres comptes ne sont
          pas stockés dans Supabase.
        </Text>
        <Btn
          onPress={() => {
            const id = "admin-message-test";
            if (!state.conversations.some((c) => c.id === id))
              update((s) => ({
                ...s,
                conversations: [
                  ...s.conversations,
                  {
                    id,
                    title: "Test personnel des messages",
                    memberIds: ["me"],
                    initials: "TEST",
                    color: "#DDD5FF",
                    unread: 0,
                    messages: [],
                  },
                ],
              }));
            select(id);
          }}
        >
          Ouvrir une conversation de test
        </Btn>
        {!!notice && <Text>{notice}</Text>}
      </View>
      <Messages
        selected={selected}
        select={select}
        report={() => setNotice("Conversation de test personnelle.")}
        notify={setNotice}
      />
    </View>
  );
}
