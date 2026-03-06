import { NextRequest, NextResponse } from "next/server";
import { verifySignature } from "@/lib/verify-signature";
import { parseSignMessage } from "@/lib/message";
import { isVerified, setVerified, removeVerified } from "@/lib/kyc-store";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { message, signature, publicKey } = body as {
    message: string;
    signature: string;
    publicKey: string;
  };

  if (!message || !signature || !publicKey) {
    return NextResponse.json(
      { error: "message, signature, publicKey are required" },
      { status: 400 },
    );
  }

  // Verify the signature
  const valid = verifySignature(message, signature, publicKey);
  if (!valid) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  // Parse message and validate address matches
  const parsed = parseSignMessage(message);
  if (parsed.address !== publicKey) {
    return NextResponse.json(
      { error: "Address mismatch" },
      { status: 400 },
    );
  }

  // Check timestamp (allow 5 min window)
  const msgTime = new Date(parsed.timestamp).getTime();
  if (Math.abs(Date.now() - msgTime) > 5 * 60 * 1000) {
    return NextResponse.json({ error: "Message expired" }, { status: 400 });
  }

  // Toggle KYC status
  if (parsed.action === "verify") {
    await setVerified(publicKey);
    return NextResponse.json({ address: publicKey, verified: true });
  } else if (parsed.action === "unverify") {
    await removeVerified(publicKey);
    return NextResponse.json({ address: publicKey, verified: false });
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
}
