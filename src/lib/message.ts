export function createSignMessage(
  address: string,
  action: "verify" | "unverify",
): string {
  const domain = typeof window !== "undefined" ? window.location.host : "localhost";
  const timestamp = new Date().toISOString();
  return [
    `Domain: ${domain}`,
    `Address: ${address}`,
    `Action: ${action}`,
    `Timestamp: ${timestamp}`,
  ].join("\n");
}

export function parseSignMessage(message: string) {
  const lines = message.split("\n");
  const map = Object.fromEntries(
    lines.map((l) => {
      const [key, ...rest] = l.split(": ");
      return [key.toLowerCase(), rest.join(": ")];
    }),
  );
  return {
    domain: map.domain ?? "",
    address: map.address ?? "",
    action: map.action as "verify" | "unverify",
    timestamp: map.timestamp ?? "",
  };
}
