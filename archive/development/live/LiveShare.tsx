import React from "react";
import { Text, View } from "react-native";
export function LiveShare() {
  return (
    <View style={{ padding: 16 }}>
      <Text>
        Le direct caméra et micro est disponible dans la version Safari HTTPS de
        la démo. Expo Go ne prend pas en charge ce module.
      </Text>
    </View>
  );
}
