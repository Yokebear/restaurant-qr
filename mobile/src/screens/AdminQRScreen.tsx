import { useCallback, useEffect, useState } from "react";
import {
  Alert, FlatList, Image, Pressable, RefreshControl,
  StyleSheet, Text, TextInput, View,
} from "react-native";

import { fetchTables, fetchTableQR, type TableQR } from "../api";

export default function AdminQRScreen() {
  const [qrs, setQrs] = useState<TableQR[]>([]);
  const [base, setBase] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      const tables = await fetchTables();
      const results = await Promise.all(
        tables.map(t => fetchTableQR(t.id, base.trim() || undefined))
      );
      setQrs(results);
    } catch (e: any) {
      Alert.alert("Failed to load QR codes", e.message);
    } finally {
      setRefreshing(false);
    }
  }, [base]);

  useEffect(() => { load(); }, []); // initial load only; user taps Regenerate after edits

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Customer URL base</Text>
      <TextInput
        style={styles.input}
        value={base}
        onChangeText={setBase}
        placeholder="http://192.168.1.10:5500/customer/?table="
        autoCapitalize="none"
        keyboardType="url"
      />
      <Pressable style={styles.regenBtn} onPress={load}>
        <Text style={styles.regenBtnText}>Regenerate</Text>
      </Pressable>

      <FlatList
        data={qrs}
        keyExtractor={q => String(q.table_id)}
        numColumns={2}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.title}>Table {item.table_number}</Text>
            <Image source={{ uri: item.data_url }} style={styles.qr} resizeMode="contain" />
            <Text style={styles.url} numberOfLines={2}>{item.url}</Text>
          </View>
        )}
        ListEmptyComponent={!refreshing ? <Text style={styles.empty}>No tables found</Text> : null}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 12, backgroundColor: "#fafafa" },
  label: { fontSize: 13, color: "#555", marginBottom: 4 },
  input: {
    borderWidth: 1, borderColor: "#ccc", borderRadius: 4,
    padding: 10, marginBottom: 8, backgroundColor: "white",
  },
  regenBtn: {
    backgroundColor: "#c0392b", padding: 10, borderRadius: 4,
    alignItems: "center", marginBottom: 12,
  },
  regenBtnText: { color: "white", fontWeight: "bold" },
  card: {
    flex: 1, margin: 4, padding: 10,
    backgroundColor: "white", borderRadius: 8, alignItems: "center",
  },
  title: { fontWeight: "bold", marginBottom: 6 },
  qr: { width: "100%", aspectRatio: 1 },
  url: { fontSize: 10, color: "#666", marginTop: 6, textAlign: "center" },
  empty: { textAlign: "center", marginTop: 24, color: "#888" },
});
