import { router } from "expo-router";
import { useEffect } from "react";
import { Text, View } from "react-native";

export default function Index() {
  useEffect(() => { setTimeout(() => router.push('/auth/login'), 10); }, []);
  return (
    <View style={{flex:1,alignItems:'center',justifyContent:'center'}}>
      <Text>Redirecting…</Text>
    </View>
  );
}
