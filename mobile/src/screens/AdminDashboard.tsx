import { useCallback, useEffect, useState } from "react";
import { Button, FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { fetchOrders, type Order } from "../api";
import type { RootStackParamList } from "../../App";

type Props = NativeStackScreenProps<RootStackParamList, "AdminDashboard">;

export default function AdminDashboard({ navigation, route }: Props) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      setOrders(await fetchOrders());
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <View style={styles.container}>
      <Text style={styles.greeting}>Hello, {route.params.username}</Text>
      <View style={styles.actions}>
        <View style={styles.actionBtn}>
          <Button title="Manage Menu" onPress={() => navigation.navigate("AdminMenu")} />
        </View>
        <View style={styles.actionBtn}>
          <Button title="QR Codes" onPress={() => navigation.navigate("AdminQR")} />
        </View>
        <View style={styles.actionBtn}>
          <Button title="Kitchen" onPress={() => navigation.navigate("Kitchen")} />
        </View>
      </View>
      <Text style={styles.section}>Recent Orders</Text>
      <FlatList
        data={orders}
        keyExtractor={o => String(o.id)}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Text style={styles.id}>#{item.id}</Text>
            <Text>Table {item.table_number}</Text>
            <Text>{item.status}</Text>
            <Text>{item.total_price} THB</Text>
          </View>
        )}
        ListEmptyComponent={<Text style={styles.empty}>No orders yet</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: "#fafafa" },
  greeting: { fontSize: 18, marginBottom: 12 },
  actions: { flexDirection: "row", gap: 8, marginBottom: 16 },
  actionBtn: { flex: 1 },
  section: { fontSize: 16, fontWeight: "bold", marginBottom: 8, color: "#555" },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: "white",
    padding: 12,
    marginVertical: 4,
    borderRadius: 6,
  },
  id: { fontWeight: "bold", color: "#c0392b" },
  empty: { textAlign: "center", marginTop: 24, color: "#888" },
});
