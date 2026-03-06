import { Redis } from "@upstash/redis";

const redis = new Redis({
  url: process.env.KV_REST_API_URL!,
  token: process.env.KV_REST_API_TOKEN!,
});

const KEY_PREFIX = "kyc:";

export async function isVerified(address: string): Promise<boolean> {
  const result = await redis.get(`${KEY_PREFIX}${address}`);
  return result !== null;
}

export async function setVerified(address: string) {
  await redis.set(`${KEY_PREFIX}${address}`, {
    verifiedAt: new Date().toISOString(),
  });
}

export async function removeVerified(address: string) {
  await redis.del(`${KEY_PREFIX}${address}`);
}
