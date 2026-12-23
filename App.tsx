import { StatusBar } from "expo-status-bar";
import { useMemo, useState, type ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import type { MeResponse } from "./contracts";
import { api } from "./api";
import { OfficerSpace } from "./OfficerSpace";
import { StudentSpace } from "./StudentSpace";

const API_BASE = process.env.EXPO_PUBLIC_API_BASE_URL ?? "http://localhost:8080";

type Screen = "home" | "login" | "password" | "emergency" | "help" | "space";

export default function App() {
  const { width, height } = useWindowDimensions();
  const compact = width < 420;
  const wide = width >= 768;
  const landscape = width > height && height < 520;
  const gutter = compact ? 16 : wide ? 32 : 20;
  const contentWidth = Math.min(Math.max(width - gutter * 2, 0), wide ? 960 : 720);

  const [screen, setScreen] = useState<Screen>("home");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [nextPassword, setNextPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [session, setSession] = useState<string | null>(null);
  const [me, setMe] = useState<MeResponse | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const title = useMemo(() => {
    switch (screen) {
      case "login":
        return "Connexion";
      case "password":
        return "Nouveau mot de passe";
      case "emergency":
        return "Danger immédiat";
      case "help":
        return "Aide";
      case "space":
        return "Mon espace";
      default:
        return "Bienvenue";
    }
  }, [screen]);

  async function login() {
    setMessage(null);
    try {
      const response = await fetch(`${API_BASE}/api/v1/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const body = await response.json();
      if (!response.ok) {
        throw new Error(body.message ?? "Connexion impossible");
      }
      if (body.status === "PASSWORD_CHANGE_REQUIRED" && body.sessionToken) {
        setSession(body.sessionToken);
        setScreen("password");
        return;
      }
      if (body.sessionToken && body.status === "AUTHENTICATED") {
        await openSpace(body.sessionToken);
        return;
      }
      setMessage("Une vérification supplémentaire est requise. Utilisez le site web pour le code.");
    } catch (error) {
      setMessage(
        error instanceof TypeError
          ? "Impossible de joindre le service. Vérifiez votre connexion."
          : error instanceof Error
            ? error.message
            : "Erreur réseau",
      );
    }
  }

  async function changePassword() {
    setMessage(null);
    if (nextPassword !== confirm) {
      setMessage("Les deux mots de passe ne correspondent pas.");
      return;
    }
    try {
      const response = await fetch(`${API_BASE}/api/v1/auth/password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session}`,
        },
        body: JSON.stringify({ currentPassword: password, newPassword: nextPassword }),
      });
      const body = await response.json();
      if (!response.ok) {
        throw new Error(body.message ?? "Changement impossible");
      }
      if (body.status === "AUTHENTICATED" && session) {
        setPassword("");
        await openSpace(session);
        return;
      }
      setMessage("Une vérification supplémentaire est requise. Continuez sur le site web.");
    } catch (error) {
      setMessage(
        error instanceof TypeError
          ? "Impossible de joindre le service. Vérifiez votre connexion."
          : error instanceof Error
            ? error.message
            : "Erreur réseau",
      );
    }
  }

  async function openSpace(token: string) {
    const profile = await api<MeResponse>("/api/v1/me", token);
    setSession(token);
    setMe(profile);
    setScreen("space");
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={[styles.topbar, { paddingHorizontal: gutter }]}>
          <View style={[styles.topbarInner, { maxWidth: contentWidth }]}>
            <Text style={styles.brand}>NETSYSCORE</Text>
            {screen !== "home" && (
              <Pressable onPress={() => setScreen("home")} accessibilityRole="button" style={styles.topLink}>
                <Text style={styles.topLinkLabel}>Accueil</Text>
              </Pressable>
            )}
          </View>
        </View>
        <ScrollView
          contentContainerStyle={[
            styles.scroll,
            { paddingHorizontal: gutter, paddingBottom: landscape ? 24 : 40 },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={[styles.container, { maxWidth: contentWidth, width: "100%" }]}>
            <Text
              style={[
                styles.title,
                compact && styles.titleCompact,
                landscape && styles.titleLandscape,
                wide && styles.titleWide,
              ]}
            >
              {title}
            </Text>

            {screen === "home" && (
              <View style={styles.stack}>
                <Text style={styles.body}>
                  Connectez-vous pour contacter les référents de votre établissement.
                </Text>
                <PrimaryButton label="Se connecter" onPress={() => setScreen("login")} />
                <SecondaryButton label="Aide" onPress={() => setScreen("help")} />
                <SecondaryButton label="Danger immédiat" onPress={() => setScreen("emergency")} />
              </View>
            )}

            {screen === "login" && (
              <View style={styles.stack}>
                <Text style={styles.note}>
                  Utilisez l’identifiant reçu. Pour un élève ou un référent, c’est l’e-mail du compte.
                </Text>
                <Field label="Identifiant">
                  <TextInput
                    style={styles.input}
                    autoCapitalize="none"
                    autoComplete="username"
                    value={email}
                    onChangeText={setEmail}
                  />
                </Field>
                <Field label="Mot de passe">
                  <TextInput
                    style={styles.input}
                    secureTextEntry={!showPassword}
                    autoComplete="password"
                    value={password}
                    onChangeText={setPassword}
                  />
                </Field>
                <SecondaryButton
                  label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                  onPress={() => setShowPassword((value) => !value)}
                />
                <PrimaryButton label="Continuer" onPress={login} />
              </View>
            )}

            {screen === "password" && (
              <View style={styles.stack}>
                <Text style={styles.note}>Le mot de passe reçu par e-mail doit être remplacé maintenant.</Text>
                <Field label="Nouveau mot de passe">
                  <TextInput
                    style={styles.input}
                    secureTextEntry={!showPassword}
                    value={nextPassword}
                    onChangeText={setNextPassword}
                  />
                </Field>
                <Field label="Confirmer le mot de passe">
                  <TextInput
                    style={styles.input}
                    secureTextEntry={!showPassword}
                    value={confirm}
                    onChangeText={setConfirm}
                  />
                </Field>
                <PrimaryButton label="Enregistrer" onPress={changePassword} />
              </View>
            )}

            {screen === "help" && (
              <View style={styles.stack}>
                <Text style={styles.body}>
                  Votre établissement crée le compte. Vous recevez un e-mail avec votre identifiant et un
                  mot de passe temporaire. Si vous êtes en danger maintenant, n’attendez pas l’application.
                </Text>
                <PrimaryButton label="Voir les numéros d’urgence" onPress={() => setScreen("emergency")} />
              </View>
            )}

            {screen === "emergency" && (
              <View style={styles.stack}>
                <Text style={styles.body}>
                  Si vous êtes en danger immédiat, contactez les secours. N’attendez pas une réponse ici.
                </Text>
                <PhoneRow label="Police secours" number="117" />
                <PhoneRow label="Gendarmerie" number="113" />
                <PhoneRow label="Sapeurs-pompiers" number="118" />
                <PhoneRow label="SAMU" number="119" />
                <PhoneRow label="Enfants en détresse" number="116" />
              </View>
            )}

            {screen === "space" && session && me?.role === "STUDENT" && (
              <StudentSpace
                session={session}
                wide={wide}
                onEmergency={() => setScreen("emergency")}
              />
            )}

            {screen === "space" && session && me?.role === "REFERRAL_OFFICER" && (
              <OfficerSpace
                session={session}
                officerId={me.id}
                wide={wide}
                onEmergency={() => setScreen("emergency")}
              />
            )}

            {screen === "space" && me && me.role !== "STUDENT" && me.role !== "REFERRAL_OFFICER" && (
              <View style={styles.stack}>
                <Text style={styles.body}>
                  La gestion des comptes se fait sur le site web.
                </Text>
              </View>
            )}

            {screen === "space" && (
              <PrimaryButton
                label="Se déconnecter"
                onPress={() => {
                  setSession(null);
                  setMe(null);
                  setScreen("home");
                }}
              />
            )}

            {message && (
              <Text style={styles.error} accessibilityRole="alert">
                {message}
              </Text>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      {children}
    </View>
  );
}

function PrimaryButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.buttonPrimary} accessibilityRole="button">
      <Text style={styles.buttonPrimaryLabel}>{label}</Text>
    </Pressable>
  );
}

function SecondaryButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.buttonSecondary} accessibilityRole="button">
      <Text style={styles.buttonSecondaryLabel}>{label}</Text>
    </Pressable>
  );
}

function PhoneRow({ label, number }: { label: string; number: string }) {
  return (
    <Pressable
      onPress={() => Linking.openURL(`tel:${number}`)}
      style={styles.phoneRow}
      accessibilityRole="button"
      accessibilityLabel={`${label} ${number}`}
    >
      <Text style={styles.phoneLabel}>{label}</Text>
      <Text style={styles.phoneNumber}>{number}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#ffffff" },
  flex: { flex: 1 },
  topbar: {
    minHeight: 56,
    borderBottomWidth: 1,
    borderBottomColor: "#d0d0d0",
    alignItems: "center",
  },
  topbarInner: {
    width: "100%",
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  brand: { color: "#111111", fontWeight: "700", letterSpacing: 0.6, flexShrink: 1 },
  topLink: { minHeight: 44, justifyContent: "center", paddingHorizontal: 8 },
  topLinkLabel: { color: "#111111", fontWeight: "600" },
  scroll: { flexGrow: 1, alignItems: "center", paddingTop: 20 },
  container: { gap: 16, alignSelf: "center" },
  title: { fontSize: 28, fontWeight: "700", color: "#111111", flexShrink: 1 },
  titleCompact: { fontSize: 24 },
  titleWide: { fontSize: 34 },
  titleLandscape: { fontSize: 22 },
  body: { fontSize: 17, lineHeight: 26, color: "#111111" },
  note: { fontSize: 15, lineHeight: 22, color: "#4a4a4a" },
  stack: { gap: 12 },
  field: { gap: 6 },
  label: { fontWeight: "700", color: "#111111" },
  input: {
    minHeight: 52,
    width: "100%",
    borderWidth: 1,
    borderColor: "#111111",
    paddingHorizontal: 12,
    backgroundColor: "#ffffff",
    color: "#111111",
    fontSize: 16,
  },
  buttonPrimary: {
    minHeight: 52,
    width: "100%",
    backgroundColor: "#111111",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  buttonPrimaryLabel: { color: "#ffffff", fontWeight: "700", fontSize: 16, textAlign: "center" },
  buttonSecondary: {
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
  buttonSecondaryLabel: { color: "#111111", fontWeight: "700", fontSize: 16, textAlign: "center" },
  phoneRow: {
    minHeight: 56,
    borderWidth: 1,
    borderColor: "#111111",
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  phoneLabel: { color: "#111111", fontSize: 16, flexShrink: 1 },
  phoneNumber: { color: "#111111", fontWeight: "700", fontSize: 18 },
  error: {
    marginTop: 8,
    borderWidth: 2,
    borderColor: "#111111",
    padding: 12,
    color: "#111111",
    backgroundColor: "#f4f4f4",
  },
});
