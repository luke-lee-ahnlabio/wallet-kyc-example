import { readFileSync, writeFileSync, existsSync, mkdirSync } from "fs";
import { join } from "path";

const STORE_PATH = join(process.cwd(), "data", "kyc-store.json");

interface KycStore {
  addresses: Record<string, { verifiedAt: string }>;
}

function read(): KycStore {
  if (!existsSync(STORE_PATH)) {
    const dir = join(process.cwd(), "data");
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
    writeFileSync(STORE_PATH, JSON.stringify({ addresses: {} }));
  }
  return JSON.parse(readFileSync(STORE_PATH, "utf-8"));
}

function write(store: KycStore) {
  writeFileSync(STORE_PATH, JSON.stringify(store, null, 2));
}

export function isVerified(address: string): boolean {
  return address in read().addresses;
}

export function setVerified(address: string) {
  const store = read();
  store.addresses[address] = { verifiedAt: new Date().toISOString() };
  write(store);
}

export function removeVerified(address: string) {
  const store = read();
  delete store.addresses[address];
  write(store);
}
