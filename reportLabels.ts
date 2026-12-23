import type { ReportCategory, ReportSeverity, ReportStatus } from "./contracts";

export const CATEGORIES: ReportCategory[] = [
  "HARASSMENT",
  "VIOLENCE",
  "INTIMIDATION",
  "DISCRIMINATION",
  "OTHER",
];

export const SEVERITIES: ReportSeverity[] = ["LOW", "MEDIUM", "HIGH", "IMMEDIATE"];

export function categoryLabel(category: ReportCategory) {
  switch (category) {
    case "HARASSMENT":
      return "Harcèlement";
    case "VIOLENCE":
      return "Violence";
    case "INTIMIDATION":
      return "Intimidation";
    case "DISCRIMINATION":
      return "Discrimination";
    default:
      return "Autre situation";
  }
}

export function severityLabel(severity: ReportSeverity) {
  switch (severity) {
    case "LOW":
      return "Faible";
    case "MEDIUM":
      return "Modérée";
    case "HIGH":
      return "Élevée";
    default:
      return "Danger immédiat";
  }
}

export function statusLabel(status: ReportStatus) {
  switch (status) {
    case "DRAFT":
      return "Brouillon";
    case "SUBMITTED":
      return "Envoyé";
    case "RECEIVED":
      return "Reçu";
    case "ACKNOWLEDGED":
      return "Pris en charge";
    case "IN_PROGRESS":
      return "En traitement";
    case "RESOLVED":
      return "Résolu";
    default:
      return "Clôturé";
  }
}

export const NEXT_STATUS: Partial<Record<ReportStatus, ReportStatus>> = {
  RECEIVED: "ACKNOWLEDGED",
  ACKNOWLEDGED: "IN_PROGRESS",
  IN_PROGRESS: "RESOLVED",
  RESOLVED: "CLOSED",
};
