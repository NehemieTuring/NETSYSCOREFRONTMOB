import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type {
  DashboardSummaryResponse,
  OfficerSummaryResponse,
  ReportResponse,
} from "./contracts";
import { api } from "./api";
import { ConversationPanel } from "./ConversationPanel";
import { NEXT_STATUS, categoryLabel, severityLabel, statusLabel } from "./reportLabels";

export function OfficerSpace({
  session,
  officerId,
  wide,
  onEmergency,
}: {
  session: string;
  officerId: string;
  wide: boolean;
  onEmergency: () => void;
}) {
  const [reports, setReports] = useState<ReportResponse[]>([]);
  const [officers, setOfficers] = useState<OfficerSummaryResponse[]>([]);
  const [summary, setSummary] = useState<DashboardSummaryResponse | null>(null);
  const [selected, setSelected] = useState<ReportResponse | null>(null);
  const [assignee, setAssignee] = useState(officerId);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function refresh() {
    const [list, people, dash] = await Promise.all([
      api<ReportResponse[]>("/api/v1/reports", session),
      api<OfficerSummaryResponse[]>("/api/v1/officers", session),
      api<DashboardSummaryResponse>("/api/v1/dashboard/summary", session),
    ]);
    setReports(list);
    setOfficers(people);
    setSummary(dash);
  }

  useEffect(() => {
    refresh().catch((err: unknown) =>
      setError(err instanceof Error ? err.message : "File indisponible"),
    );
  }, [session]);

  async function openReport(id: string) {
    setError(null);
    try {
      const report = await api<ReportResponse>(`/api/v1/reports/${id}`, session);
      setSelected(report);
      setAssignee(report.assignedOfficerId ?? officerId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Dossier indisponible");
    }
  }

  async function mutate(path: string, method: string, body?: unknown) {
    if (!selected) return;
    setPending(true);
    setError(null);
    try {
      const updated = await api<ReportResponse>(path, session, {
        method,
        body: body ? JSON.stringify(body) : undefined,
      });
      setSelected(updated);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action impossible");
    } finally {
      setPending(false);
    }
  }

  const next = selected ? NEXT_STATUS[selected.status] : undefined;

  return (
    <View style={styles.stack}>
      <Text style={styles.body}>
        Traitez les signalements identifiés de votre établissement. La messagerie chiffrée n’est pas
        encore activée.
      </Text>
      <Pressable onPress={onEmergency} style={styles.secondary} accessibilityRole="button">
        <Text style={styles.secondaryLabel}>Danger immédiat</Text>
      </Pressable>
      {summary && (
        <Text style={styles.note}>
          {summary.total} dossier{summary.total > 1 ? "s" : ""} reçu{summary.total > 1 ? "s" : ""}.
        </Text>
      )}
      <View style={[styles.columns, wide && styles.columnsWide]}>
      <View style={styles.column}>
      {reports.length === 0 ? (
        <Text style={styles.note}>Aucun signalement reçu.</Text>
      ) : (
        reports.map((report) => (
          <Pressable
            key={report.id}
            onPress={() => void openReport(report.id)}
            style={styles.row}
            accessibilityRole="button"
          >
            <Text style={styles.rowTitle}>
              {categoryLabel(report.category)} · {report.reporterDisplayName}
            </Text>
            <Text style={styles.note}>
              {statusLabel(report.status)} · {severityLabel(report.severity)}
            </Text>
          </Pressable>
        ))
      )}
      </View>

      {selected && (
        <View style={styles.column}>
          <Text style={styles.heading}>Dossier</Text>
          <Text style={styles.note}>Signalement identifié de {selected.reporterDisplayName}.</Text>
          {selected.severity === "IMMEDIATE" && (
            <Text style={styles.alert}>
              Gravité immédiate. Si une personne est en danger maintenant, orientez vers les secours.
              L’application ne remplace pas le 117.
            </Text>
          )}
          <Text style={styles.body}>{selected.narrative}</Text>
          <Text style={styles.note}>
            {statusLabel(selected.status)} · {severityLabel(selected.severity)}
            {selected.assignedOfficerName ? ` · ${selected.assignedOfficerName}` : " · Non affecté"}
          </Text>
          <Text style={styles.label}>Affecter à</Text>
          <View style={styles.chips}>
            {officers.map((officer) => (
              <Pressable
                key={officer.id}
                onPress={() => setAssignee(officer.id)}
                style={[styles.chip, assignee === officer.id && styles.chipActive]}
                accessibilityRole="button"
              >
                <Text style={[styles.chipLabel, assignee === officer.id && styles.chipLabelActive]}>
                  {officer.displayName}
                </Text>
              </Pressable>
            ))}
          </View>
          <Pressable
            onPress={() =>
              void mutate(`/api/v1/reports/${selected.id}/assignments`, "POST", { officerId: assignee })
            }
            disabled={pending}
            style={styles.secondary}
            accessibilityRole="button"
          >
            <Text style={styles.secondaryLabel}>Enregistrer l’affectation</Text>
          </Pressable>
          {next && (
            <Pressable
              onPress={() =>
                void mutate(`/api/v1/reports/${selected.id}/status`, "PATCH", { status: next })
              }
              disabled={pending}
              style={styles.primary}
              accessibilityRole="button"
            >
              <Text style={styles.primaryLabel}>Passer à « {statusLabel(next)} »</Text>
            </Pressable>
          )}
          {selected.status !== "CLOSED" && selected.severity !== "IMMEDIATE" && (
            <Pressable
              onPress={() =>
                void mutate(`/api/v1/reports/${selected.id}/escalations`, "POST", {
                  severity: "HIGH",
                  reasonCode: "ESCALATE",
                })
              }
              disabled={pending}
              style={styles.secondary}
              accessibilityRole="button"
            >
              <Text style={styles.secondaryLabel}>Escalader</Text>
            </Pressable>
          )}
          <ConversationPanel reportId={selected.id} session={session} />
        </View>
      )}
      </View>
      {error && (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 12, width: "100%" },
  columns: { gap: 12, width: "100%" },
  columnsWide: { flexDirection: "row", alignItems: "flex-start" },
  column: { gap: 12, flex: 1, minWidth: 0, width: "100%" },
  body: { fontSize: 17, lineHeight: 26, color: "#111111" },
  note: { fontSize: 15, lineHeight: 22, color: "#4a4a4a" },
  heading: { fontSize: 20, fontWeight: "700", color: "#111111" },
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
    flexBasis: 140,
    borderWidth: 1,
    borderColor: "#111111",
    paddingHorizontal: 12,
    paddingVertical: 8,
    justifyContent: "center",
  },
  chipActive: { backgroundColor: "#111111" },
  chipLabel: { color: "#111111", fontWeight: "600", textAlign: "center", flexShrink: 1 },
  chipLabelActive: { color: "#ffffff" },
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
