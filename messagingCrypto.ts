export interface MessagingCrypto {
  readonly e2eeActive: boolean;
  encrypt(plaintext: string): Promise<string>;
  decrypt(ciphertext: string): Promise<string>;
}

export const disabledMessagingCrypto: MessagingCrypto = {
  e2eeActive: false,
  async encrypt() {
    throw new Error("La messagerie chiffree de bout en bout n'est pas activee.");
  },
  async decrypt() {
    throw new Error("La messagerie chiffree de bout en bout n'est pas activee.");
  },
};
