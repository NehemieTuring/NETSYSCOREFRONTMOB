import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import type { ReportCategory, ReportResponse, ReportSeverity } from "./contracts";
import { api } from "./api";
import { ConversationPanel } from "./ConversationPanel";
import { CATEGORIES, SEVERITIES, categoryLabel, severityLabel, statusLabel } from "./reportLabels";

export function StudentSpace({
  session,
  wide,
  onEmergency,
}: {
  session: string;
  wide: boolean;
  onEmergency: () => void;
}) {
  const [reports, setReports] = useState<ReportResponse[]>([]);
  const [selected, setSelected] = useState<ReportResponse | null>(null);
  const [category, setCategory] = useState<ReportCategory>("HARASSMENT");
  const [severity, setSeverity] = useState<ReportSeverity>("MEDIUM");
  const [narrative, setNarrative] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function refresh() {
    setReports(await api<ReportResponse[]>("/api/v1/reports", session));
  }

  useEffect(() => {
    refresh().catch((err: unknown) =>
      setError(err instanceof Error ? err.message : "Liste indisponible"),
    );
  }, [session]);

  async function save(submit: boolean) {
    if (!narrative.trim()) {
      setError("Décrivez ce qui s’est passé.");
      return;
    }
    setPending(true);
    setError(null);
    setMessage(null);
    try {
      const created = await api<ReportResponse>("/api/v1/reports", session, {
        method: "POST",
        body: JSON.stringify({ category, severity, narrative, submit }),
      });
      await refresh();
      setSelected(created);
      setNarrative("");
      setMessage(
        submit
          ? "Signalement envoyé. Les référents de votre établissement peuvent le lire."
          : "Brouillon enregistré. Vous pourrez l’envoyer plus tard.",
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Enregistrement impossible");
    } finally {
      setPending(false);
    }
  }

  async function submitDraft(id: string) {
    setPending(true);
    setError(null);
    try {
      const updated = await api<ReportResponse>(`/api/v1/reports/${id}/submit`, session, {
        method: "POST",
      });
      await refresh();
      setSelected(updated);
      setMessage("Signalement envoyé. Les référents de votre établissement peuvent le lire.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Envoi impossible");
    } finally {
      setPending(false);
    }
  }

  async function openReport(id: string) {
    setError(null);
    try {
      setSelected(await api<ReportResponse>(`/api/v1/reports/${id}`, session));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Dossier indisponible");
    }
  }

  return (
    <View style={styles.stack}>
      <Text style={styles.body}>
        Votre nom est visible par les référents de votre établissement. Le mode anonyme n’est pas
        encore disponible. Les messages chiffrés de bout en bout ne sont pas encore activés : le
        texte est conservé pour le traitement du dossier.
      </Text>
      <Text style={styles.alert}>
        En cas de danger immédiat, n’attendez pas cette application. Appelez le 117.
      </Text>
      <Pressable onPress={onEmergency} style={styles.secondary} accessibilityRole="button">
        <Text style={styles.secondaryLabel}>Danger immédiat</Text>
      </Pressable>

      <View style={[styles.stack, wide && styles.columns]}>
      <View style={[styles.column, wide && styles.columnWide]}>
      <Text style={styles.heading}>Nouveau signalement identifié</Text>
      <Text style={styles.label}>Catégorie</Text>
      <View style={styles.chips}>
        {CATEGORIES.map((value) => (
          <Pressable
            key={value}
            onPress={() => setCategory(value)}
            style={[styles.chip, category === value && styles.chipActive]}
            accessibilityRole="button"
            accessibilityState={{ selected: category === value }}
          >
            <Text style={[styles.chipLabel, category === value && styles.chipLabelActive]}>
              {categoryLabel(value)}
            </Text>
          </Pressable>
        ))}
      </View>
      <Text style={styles.label}>Gravité</Text>
      <View style={styles.chips}>
        {SEVERITIES.map((value) => (
          <Pressable
            key={value}
            onPress={() => setSeverity(value)}
            style={[styles.chip, severity === value && styles.chipActive]}
            accessibilityRole="button"
            accessibilityState={{ selected: severity === value }}
          >
            <Text style={[styles.chipLabel, severity === value && styles.chipLabelActive]}>
              {severityLabel(value)}
            </Text>
          </Pressable>
        ))}
      </View>
      <Text style={styles.label}>Ce qui s’est passé</Text>
      <TextInput
        style={styles.textarea}
        multiline
        maxLength={4000}
        value={narrative}
        onChangeText={setNarrative}
        textAlignVertical="top"
      />
      <Pressable
        onPress={() => void save(false)}
        disabled={pending}
        style={styles.secondary}
        accessibilityRole="button"
      >
        <Text style={styles.secondaryLabel}>Enregistrer le brouillon</Text>
      </Pressable>
      <Pressable
        onPress={() => void save(true)}
        disabled={pending}
        style={styles.primary}
        accessibilityRole="button"
      >
        <Text style={styles.primaryLabel}>{pending ? "Envoi…" : "Envoyer aux référents"}</Text>
      </Pressable>

      {message && <Text style={styles.note}>{message}</Text>}
      {error && (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      )}
      </View>

      <View style={[styles.column, wide && styles.columnWide]}>
      <Text style={styles.heading}>Mes signalements</Text>
      {reports.length === 0 ? (
        <Text style={styles.note}>Aucun signalement pour le moment.</Text>
      ) : (
        reports.map((report) => (
          <Pressable
            key={report.id}
            onPress={() => void openReport(report.id)}
            style={styles.row}
            accessibilityRole="button"
          >
            <Text style={styles.rowTitle}>{categoryLabel(report.category)}</Text>
            <Text style={styles.note}>
              {statusLabel(report.status)} · {severityLabel(report.severity)}
            </Text>
          </Pressable>
        ))
      )}

      {selected && (
        <View style={styles.stack}>
          <Text style={styles.heading}>{categoryLabel(selected.category)}</Text>
          <Text style={styles.note}>
            {statusLabel(selected.status)}
            {selected.assignedOfficerName ? ` · ${selected.assignedOfficerName}` : ""}
          </Text>
          <Text style={styles.body}>{selected.narrative}</Text>
          {selected.statusEvents.length > 0 && (
            <View style={styles.stack}>
              {selected.statusEvents.map((event, index) => (
                <Text key={`${event.createdAt}-${index}`} style={styles.note}>
                  {statusLabel(event.newStatus)}
                </Text>
              ))}
            </View>
          )}
          {selected.status === "DRAFT" && (
            <Pressable
              onPress={() => void submitDraft(selected.id)}
              disabled={pending}
              style={styles.primary}
              accessibilityRole="button"
            >
              <Text style={styles.primaryLabel}>Envoyer ce brouillon</Text>
            </Pressable>
          )}
          {selected.status !== "DRAFT" && <ConversationPanel reportId={selected.id} session={session} />}
        </View>
      )}
      </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 12, width: "100%" },
  columns: { flexDirection: "row", alignItems: "flex-start" },
  column: { gap: 12, width: "100%", minWidth: 0 },
  columnWide: { flex: 1 },
  body: { fontSize: 17, lineHeight: 26, color: "#111111" },
  note: { fontSize: 15, lineHeight: 22, color: "#4a4a4a" },
  heading: { fontSize: 20, fontWeight: "700", color: "#111111", marginTop: 8 },
  label: { fontWeight: "700", color: "#111111" },
  alert: {
    borderWidth: 1,
    borderColor: "#111111",
    padding: 12,
    color: "#111111",
    backgroundColor: "#f4f4f4",
  },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, width: "100%" },
  chip: {
    minHeight: 44,
    maxWidth: "100%",
    flexGrow: 1,
    flexBasis: 120,
    borderWidth: 1,
    borderColor: "#111111",
    paddingHorizontal: 12,
    paddingVertical: 8,
    justifyContent: "center",
  },
  chipActive: { backgroundColor: "#111111" },
  chipLabel: { color: "#111111", fontWeight: "600", textAlign: "center", flexShrink: 1 },
  chipLabelActive: { color: "#ffffff" },
  textarea: {
    minHeight: 140,
    width: "100%",
    borderWidth: 1,
    borderColor: "#111111",
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: "#ffffff",
    color: "#111111",
    fontSize: 16,
  },
  primary: {
    minHeight: 52,
    width: "100%",
    backgroundColor: "#111111",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  primaryLabel: { color: "#ffffff", fontWeight: "700", fontSize: 16, textAlign: "center" },
  secondary: {
    minHeight: 52,
    width: "100%",
    borderWidth: 1,
    borderColor: "#111111",
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  secondaryLabel: { color: "#111111", fontWeight: "700", fontSize: 16, textAlign: "center" },
  row: {
    minHeight: 56,
    borderWidth: 1,
    borderColor: "#d0d0d0",
    padding: 12,
    gap: 4,
  },
  rowTitle: { fontWeight: "700", color: "#111111" },
  error: {
    borderWidth: 2,
    borderColor: "#111111",
    padding: 12,
    color: "#111111",
    backgroundColor: "#f4f4f4",
  },
});
