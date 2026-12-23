import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import type { ConversationResponse, EnvelopeResponse } from "./contracts";
import { api } from "./api";
import { disabledMessagingCrypto } from "./messagingCrypto";

export function ConversationPanel({ reportId, session }: { reportId: string; session: string }) {
  const [conversation, setConversation] = useState<ConversationResponse | null>(null);
  const [envelopes, setEnvelopes] = useState<EnvelopeResponse[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setInterval> | null = null;

    async function refresh(conversationId: string) {
      const list = await api<EnvelopeResponse[]>(
        `/api/v1/conversations/${conversationId}/envelopes`,
        session,
      );
      if (!cancelled) setEnvelopes(list);
    }

    async function load() {
      try {
        const current = await api<ConversationResponse>(
          `/api/v1/reports/${reportId}/conversation`,
          session,
        );
        if (cancelled) return;
        setConversation(current);
        await refresh(current.id);
        timer = setInterval(() => {
          refresh(current.id).catch(() => undefined);
        }, 1000);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Conversation indisponible");
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
      if (timer) clearInterval(timer);
    };
  }, [reportId, session]);

  if (error) {
    return (
      <Text style={styles.error} accessibilityRole="alert">
        {error}
      </Text>
    );
  }
  if (!conversation) {
    return <Text style={styles.note}>Ouverture de la conversation…</Text>;
  }

  return (
    <View style={styles.stack}>
      <Text style={styles.heading}>Conversation du dossier</Text>
      <Text style={styles.alert}>
        Chiffrement de bout en bout : {conversation.e2eeActive ? "actif" : "non activé"}. Aucun
        message en clair n’est proposé tant que MLS n’est pas validé.
      </Text>
      <Text style={styles.note}>
        {conversation.members.length} membre{conversation.members.length > 1 ? "s" : ""} ·{" "}
        {envelopes.length} enveloppe{envelopes.length > 1 ? "s" : ""}
      </Text>
      <Text style={styles.note}>
        Interface crypto : {disabledMessagingCrypto.e2eeActive ? "active" : "désactivée"}.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 8 },
  heading: { fontSize: 18, fontWeight: "700", color: "#111111" },
  note: { fontSize: 15, lineHeight: 22, color: "#4a4a4a" },
  alert: {
    borderWidth: 1,
    borderColor: "#111111",
    padding: 12,
    color: "#111111",
    backgroundColor: "#f4f4f4",
  },
  error: {
    borderWidth: 2,
    borderColor: "#111111",
    padding: 12,
    color: "#111111",
    backgroundColor: "#f4f4f4",
  },
});
