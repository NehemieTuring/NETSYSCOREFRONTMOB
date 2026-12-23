# NETSYSCORE Mobile

Application Expo SDK 58 de la plateforme NETSYSCORE.

## Prérequis

- Node.js 22.13+
- npm
- API NETSYSCORE joignable (par défaut `http://localhost:8080`)

## Démarrage

```bash
cp .env.example .env
npm install
npm run start
```

- Téléphone : installer **Expo Go** compatible SDK 58, puis scanner le QR code
- Navigateur : `npm run web`
- Android : `npm run android`
- iOS : `npm run ios` sur macOS avec Xcode

Sur un appareil physique, remplacez `localhost` par l’IP de la machine de développement dans `EXPO_PUBLIC_API_BASE_URL`.

L’E2EE MLS et le mode anonyme cryptographique ne sont pas activés.
