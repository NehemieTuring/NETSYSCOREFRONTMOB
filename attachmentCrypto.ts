const keys = new Map<string, ArrayBuffer>();

export async function encryptAttachment(bytes: Uint8Array): Promise<{ packed: Uint8Array; rawKey: ArrayBuffer }> {
  if (!globalThis.crypto?.subtle) {
    throw new Error("Le chiffrement local n'est pas disponible sur cet appareil.");
  }
  const key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, [
    "encrypt",
    "decrypt",
  ]);
  const nonce = crypto.getRandomValues(new Uint8Array(12));
  const cipher = new Uint8Array(
    await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, key, bytes),
  );
  const packed = new Uint8Array(1 + nonce.length + cipher.length);
  packed[0] = 1;
  packed.set(nonce, 1);
  packed.set(cipher, 13);
  return { packed, rawKey: await crypto.subtle.exportKey("raw", key) };
}

export function rememberAttachmentKey(id: string, rawKey: ArrayBuffer) {
  keys.set(id, rawKey);
}

export function forgetAttachmentKeys() {
  keys.clear();
}
