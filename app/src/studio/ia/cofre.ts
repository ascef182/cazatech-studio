// Cifra as chaves de IA antes de irem para o banco (AES-256-GCM).
// O dono entra na cifra: um valor copiado para a conta de outra pessoa não abre.
import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";

const chaveDe = (segredo: string) => Buffer.from(hkdfSync("sha256", segredo, "cazatech-studio", "chaves-de-ia", 32));

export function trancar(valor: string, dono: string, segredo: string): string {
  const iv = randomBytes(12);
  const cifra = createCipheriv("aes-256-gcm", chaveDe(segredo), iv);
  cifra.setAAD(Buffer.from(dono));
  const corpo = Buffer.concat([cifra.update(valor, "utf8"), cifra.final()]);
  return [iv, cifra.getAuthTag(), corpo].map((b) => b.toString("base64")).join(".");
}

export function destrancar(guardado: string, dono: string, segredo: string): string {
  const [iv, marca, corpo] = guardado.split(".").map((p) => Buffer.from(p, "base64"));
  const cifra = createDecipheriv("aes-256-gcm", chaveDe(segredo), iv, { authTagLength: 16 });
  cifra.setAAD(Buffer.from(dono));
  cifra.setAuthTag(marca);
  return Buffer.concat([cifra.update(corpo), cifra.final()]).toString("utf8");
}
