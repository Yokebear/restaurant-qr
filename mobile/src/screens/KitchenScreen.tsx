import { useCallback, useEffect, useState } from "react";
import { Alert, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";

import { fetchOrders, updateOrderStatus, type Order } from "../api";

const ACTIVE: Order["status"][] = ["pending", "cooking", "served"];

export default function KitchenScreen() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      const all = await fetchOrders();
      setOrders(all.filter(o => ACTIVE.includes(o.status)));
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [load]);

  async function advance(o: Order, next: Order["status"]) {
    try {
      await updateOrderStatus(o.id, next);
      // Optimistic local patch — next poll will reconcile.
      setOrders(prev => {
        if (next === "paid" || next === "cancelled") {
          return prev.filter(x => x.id !== o.id);
        }
        return prev.map(x => x.id === o.id ? { ...x, status: next } : x);
      });
    } catch (e: any) {
      Alert.alert("Failed", e.message);
    }
  }

  return (
    <FlatList
      style={styles.list}
      data={orders}
      keyExtractor={o => String(o.id)}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}
      renderItem={({ item }) => (
        <View style={[styles.card, styles[item.status as keyof typeof styles] as any]}>
          <Text style={styles.title}>Order #{item.id}</Text>
          <Text>Table {item.table_number} · {item.status}</Text>
          <Text>{item.total_price} THB</Text>
          <View style={styles.actions}>
            <Pressable style={[styles.btn, { backgroundColor: "#e67e22" }]} onPress={() => advance(item, "cooking")}>
              <Text style={styles.btnText}>Cooking</Text>
            </Pressable>
            <Pressable style={[styles.btn, { backgroundColor: "#27ae60" }]} onPress={() => advance(item, "served")}>
              <Text style={styles.btnText}>Served</Text>
            </Pressable>
            <Pressable style={[styles.btn, { backgroundColor: "#2980b9" }]} onPress={() => advance(item, "paid")}>
              <Text style={styles.btnText}>Paid</Text>
            </Pressable>
          </View>
        </View>
      )}
      ListEmptyComponent={<Text style={styles.empty}>No active orders</Text>}
    />
  );
}

const styles = StyleSheet.create({
  list: { flex: 1, backgroundColor: "#1e272e" },
  card: { backgroundColor: "#34495e", margin: 8, padding: 12, borderRadius: 8, borderLeftWidth: 6, borderLeftColor: "#f39c12" },
  pending: { borderLeftColor: "#f39c12" },
  cooking: { borderLeftColor: "#e67e22" },
  served:  { borderLeftColor: "#27ae60" },
  title: { color: "white", fontSize: 18, fontWeight: "bold" },
  actions: { flexDirection: "row", marginTop: 8, gap: 8 },
  btn: { flex: 1, padding: 8, borderRadius: 4, alignItems: "center" },
  btnText: { color: "white", fontWeight: "bold" },
  empty: { color: "white", textAlign: "center", marginTop: 32 },
});
