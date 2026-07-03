import React, { useState, useRef } from "react";
import {
  View, Text, StyleSheet, ScrollView, TextInput, Pressable, KeyboardAvoidingView,
  Platform, ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { api } from "@/src/api";
import { colors, radii, spacing } from "@/src/theme";

interface Msg { role: "user" | "assistant"; content: string; }

const SUGGESTIONS = [
  "Explain recursion",
  "How do I improve attendance?",
  "What companies match my profile?",
  "Give me a study plan for DBMS",
];

export default function Chatbot() {
  const router = useRouter();
  const [messages, setMessages] = useState<Msg[]>([
    { role: "assistant", content: "Hi! I'm your QuestPodAI assistant. Ask me anything about your studies, career, or the platform." },
  ]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  const send = async (m?: string) => {
    const msg = (m ?? text).trim();
    if (!msg || busy) return;
    setText("");
    const next = [...messages, { role: "user" as const, content: msg }];
    setMessages(next);
    setBusy(true);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 50);
    try {
      const r = await api<{ reply: string }>("/ai/chatbot", {
        method: "POST",
        body: JSON.stringify({ message: msg, history: next.slice(-6) }),
      });
      setMessages(m => [...m, { role: "assistant", content: r.reply || "Sorry, I couldn't respond." }]);
    } catch (e: any) {
      setMessages(m => [...m, { role: "assistant", content: "AI temporarily unavailable." }]);
    }
    setBusy(false);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.back}>
            <MaterialCommunityIcons name="arrow-left" size={22} color={colors.onSurface} />
          </Pressable>
          <View style={styles.avatar}><MaterialCommunityIcons name="robot-happy" size={20} color="#fff" /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.h1}>AI Assistant</Text>
            <Text style={styles.h2}>Powered by QuestPodAI</Text>
          </View>
        </View>

        <ScrollView ref={scrollRef} contentContainerStyle={styles.body}>
          {messages.map((m, i) => (
            <View key={i} style={[styles.msg, m.role === "user" ? styles.msgUser : styles.msgBot]}>
              <Text style={[styles.msgText, m.role === "user" && { color: "#fff" }]}>{m.content}</Text>
            </View>
          ))}
          {busy && (
            <View style={[styles.msg, styles.msgBot]}>
              <ActivityIndicator color={colors.brand} size="small" />
            </View>
          )}
          {messages.length <= 1 && (
            <View style={styles.suggestions}>
              {SUGGESTIONS.map(s => (
                <Pressable key={s} onPress={() => send(s)} testID={`suggest-${s.slice(0, 8)}`}
                           style={styles.suggChip}>
                  <Text style={styles.suggText}>{s}</Text>
                </Pressable>
              ))}
            </View>
          )}
        </ScrollView>

        <View style={styles.inputBar}>
          <TextInput testID="chat-input" value={text} onChangeText={setText}
                     placeholder="Ask anything…" placeholderTextColor={colors.onSurface3}
                     style={styles.input} onSubmitEditing={() => send()} />
          <Pressable testID="chat-send" onPress={() => send()} disabled={busy || !text.trim()}
                     style={[styles.sendBtn, (!text.trim() || busy) && { opacity: 0.5 }]}>
            <MaterialCommunityIcons name="send" size={20} color="#fff" />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  back: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.brand, alignItems: "center", justifyContent: "center" },
  h1: { fontWeight: "700", color: colors.onSurface, fontSize: 15 },
  h2: { fontSize: 11, color: colors.onSurface3 },
  body: { padding: spacing.md, gap: spacing.sm },
  msg: { padding: spacing.md, borderRadius: 16, marginBottom: 4, maxWidth: "85%" },
  msgUser: { backgroundColor: colors.brand, alignSelf: "flex-end", borderTopRightRadius: 4 },
  msgBot: { backgroundColor: colors.surface2, borderWidth: 1, borderColor: colors.border, alignSelf: "flex-start", borderTopLeftRadius: 4 },
  msgText: { fontSize: 14, color: colors.onSurface, lineHeight: 20 },
  suggestions: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginTop: spacing.md },
  suggChip: {
    paddingHorizontal: 12, paddingVertical: 8, backgroundColor: colors.brand + "18",
    borderRadius: radii.pill, borderWidth: 1, borderColor: colors.brand + "40",
  },
  suggText: { color: colors.brand, fontWeight: "600", fontSize: 12 },
  inputBar: {
    flexDirection: "row", padding: spacing.md, gap: spacing.sm, borderTopWidth: 1,
    borderTopColor: colors.border, backgroundColor: colors.surface2,
  },
  input: {
    flex: 1, backgroundColor: colors.surface3, borderRadius: radii.pill,
    paddingHorizontal: spacing.lg, paddingVertical: 10, color: colors.onSurface, fontSize: 14,
  },
  sendBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.brand, alignItems: "center", justifyContent: "center" },
});
