import { randomBytes } from "node:crypto";

/** 32 bytes aleatórios (256 bits) em base64url: impossível de adivinhar. */
export function novoToken() {
  return randomBytes(32).toString("base64url");
}

export function tokenValido(t: string) {
  return /^[A-Za-z0-9_-]{43}$/.test(t);
}
