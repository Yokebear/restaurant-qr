import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";

import {
  createMenuItem,
  deleteMenuItem,
  fetchAdminMenu,
  fetchCategories,
  updateMenuItem,
  type Category,
  type MenuItem,
  type MenuItemInput,
} from "../api";

type FormState = {
  id: number | null;
  name: string;
  price: string;
  category_id: number | null;
  image_url: string;
  is_available: boolean;
};

const blankForm: FormState = {
  id: null, name: "", price: "", category_id: null, image_url: "", is_available: true,
};

export default function AdminMenuScreen() {
  const [items, setItems] = useState<MenuItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<FormState>(blankForm);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      const [m, c] = await Promise.all([fetchAdminMenu(), fetchCategories()]);
      setItems(m);
      setCategories(c);
    } catch (e: any) {
      Alert.alert("Failed to load menu", e.message);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  function openAdd() {
    setForm({ ...blankForm, category_id: categories[0]?.id ?? null });
    setError("");
    setModalOpen(true);
  }

  function openEdit(item: MenuItem) {
    setForm({
      id: item.id,
      name: item.name,
      price: String(item.price),
      category_id: item.category_id,
      image_url: item.image_url ?? "",
      is_available: item.is_available,
    });
    setError("");
    setModalOpen(true);
  }

  async function save() {
    setError("");
    const price = Number(form.price);
    if (!form.name.trim()) return setError("Name is required");
    if (!Number.isFinite(price) || price < 0) return setError("Price must be a non-negative number");
    if (form.category_id == null) return setError("Pick a category");

    const payload: MenuItemInput = {
      name: form.name.trim(),
      price,
      category_id: form.category_id,
      image_url: form.image_url.trim() || null,
      is_available: form.is_available,
    };
    setSaving(true);
    try {
      if (form.id) await updateMenuItem(form.id, payload);
      else         await createMenuItem(payload);
      setModalOpen(false);
      load();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete(item: MenuItem) {
    Alert.alert("Delete item", `Delete "${item.name}"?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteMenuItem(item.id);
            load();
          } catch (e: any) {
            Alert.alert("Delete failed", e.message);
          }
        },
      },
    ]);
  }

  async function toggleAvailable(item: MenuItem, available: boolean) {
    // Optimistic update so the switch responds instantly.
    setItems(prev => prev.map(i => i.id === item.id ? { ...i, is_available: available } : i));
    try {
      await updateMenuItem(item.id, {
        name: item.name,
        price: item.price,
        category_id: item.category_id,
        image_url: item.image_url,
        is_available: available,
      });
    } catch (e: any) {
      Alert.alert("Update failed", e.message);
      load();
    }
  }

  return (
    <View style={styles.container}>
      <Pressable style={styles.addBtn} onPress={openAdd}>
        <Text style={styles.addBtnText}>+ Add Menu Item</Text>
      </Pressable>

      <FlatList
        data={items}
        keyExtractor={i => String(i.id)}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.itemName}>{item.name}</Text>
              <Text style={styles.itemMeta}>{item.category_name} · {item.price} THB</Text>
            </View>
            <Switch
              value={item.is_available}
              onValueChange={v => toggleAvailable(item, v)}
            />
            <Pressable style={styles.iconBtn} onPress={() => openEdit(item)}>
              <Text style={styles.iconBtnText}>Edit</Text>
            </Pressable>
            <Pressable style={[styles.iconBtn, styles.danger]} onPress={() => confirmDelete(item)}>
              <Text style={[styles.iconBtnText, { color: "white" }]}>Delete</Text>
            </Pressable>
          </View>
        )}
        ListEmptyComponent={<Text style={styles.empty}>No menu items yet</Text>}
      />

      <Modal visible={modalOpen} transparent animationType="fade" onRequestClose={() => setModalOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{form.id ? "Edit menu item" : "Add menu item"}</Text>
            {error ? <Text style={styles.error}>{error}</Text> : null}

            <Text style={styles.label}>Name</Text>
            <TextInput
              style={styles.input}
              value={form.name}
              onChangeText={v => setForm(s => ({ ...s, name: v }))}
            />

            <Text style={styles.label}>Price (THB)</Text>
            <TextInput
              style={styles.input}
              value={form.price}
              onChangeText={v => setForm(s => ({ ...s, price: v }))}
              keyboardType="decimal-pad"
            />

            <Text style={styles.label}>Category</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
              {categories.map(c => (
                <Pressable
                  key={c.id}
                  style={[styles.chip, form.category_id === c.id && styles.chipActive]}
                  onPress={() => setForm(s => ({ ...s, category_id: c.id }))}
                >
                  <Text style={form.category_id === c.id ? styles.chipTextActive : styles.chipText}>
                    {c.name}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            <Text style={styles.label}>Image URL (optional)</Text>
            <TextInput
              style={styles.input}
              value={form.image_url}
              onChangeText={v => setForm(s => ({ ...s, image_url: v }))}
              autoCapitalize="none"
              keyboardType="url"
              placeholder="https://..."
            />

            <View style={styles.switchRow}>
              <Switch
                value={form.is_available}
                onValueChange={v => setForm(s => ({ ...s, is_available: v }))}
              />
              <Text style={{ marginLeft: 8 }}>Available</Text>
            </View>

            <View style={styles.modalActions}>
              <Pressable style={styles.cancelBtn} onPress={() => setModalOpen(false)}>
                <Text>Cancel</Text>
              </Pressable>
              <Pressable style={styles.saveBtn} onPress={save} disabled={saving}>
                <Text style={styles.saveBtnText}>{saving ? "Saving..." : "Save"}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 12, backgroundColor: "#fafafa" },
  addBtn: { backgroundColor: "#c0392b", padding: 12, borderRadius: 6, alignItems: "center", marginBottom: 12 },
  addBtnText: { color: "white", fontWeight: "bold" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "white",
    padding: 12,
    marginBottom: 6,
    borderRadius: 6,
    gap: 8,
  },
  itemName: { fontWeight: "bold", fontSize: 16 },
  itemMeta: { color: "#666", marginTop: 2 },
  iconBtn: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 4, borderWidth: 1, borderColor: "#bdc3c7" },
  iconBtnText: { color: "#222" },
  danger: { backgroundColor: "#e74c3c", borderColor: "#c0392b" },
  empty: { textAlign: "center", marginTop: 24, color: "#888" },

  modalBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "center", padding: 16 },
  modalCard: { backgroundColor: "white", borderRadius: 8, padding: 16 },
  modalTitle: { fontSize: 18, fontWeight: "bold", marginBottom: 12 },
  label: { fontSize: 13, color: "#555", marginTop: 4, marginBottom: 4 },
  input: { borderWidth: 1, borderColor: "#ccc", borderRadius: 4, padding: 10, fontSize: 16 },
  switchRow: { flexDirection: "row", alignItems: "center", marginTop: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, borderWidth: 1, borderColor: "#bdc3c7", marginRight: 6 },
  chipActive: { backgroundColor: "#c0392b", borderColor: "#c0392b" },
  chipText: { color: "#222" },
  chipTextActive: { color: "white", fontWeight: "bold" },
  modalActions: { flexDirection: "row", justifyContent: "flex-end", gap: 8, marginTop: 16 },
  cancelBtn: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 4, borderWidth: 1, borderColor: "#ccc" },
  saveBtn: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 4, backgroundColor: "#c0392b" },
  saveBtnText: { color: "white", fontWeight: "bold" },
  error: { color: "#c0392b", marginBottom: 8 },
});
