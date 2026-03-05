"use client";

import { useCallback, useEffect, useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { createSignMessage } from "@/lib/message";
import bs58 from "bs58";

const SUPPORTED_WALLET = "MetaMask";

export default function KYCPanel() {
  const { publicKey, signMessage, connected, wallet, disconnect } = useWallet();
  const [verified, setVerified] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unsupported, setUnsupported] = useState(false);

  const walletName = wallet?.adapter.name ?? "";
  const address = publicKey?.toBase58() ?? "";

  // Check if connected wallet is supported
  useEffect(() => {
    if (!connected) return;
    if (walletName && walletName !== SUPPORTED_WALLET) {
      setUnsupported(true);
      disconnect();
    } else if (walletName === SUPPORTED_WALLET) {
      setUnsupported(false);
    }
  }, [connected, walletName, disconnect]);

  // Check current KYC status
  const checkStatus = useCallback(async () => {
    if (!address) return;
    const res = await fetch(`/api/check/kyc?address=${address}`);
    const data = await res.json();
    setVerified(data.verified);
  }, [address]);

  useEffect(() => {
    if (connected && address && !unsupported) {
      checkStatus();
    } else {
      setVerified(null);
    }
  }, [connected, address, unsupported, checkStatus]);

  const handleToggle = async (action: "verify" | "unverify") => {
    if (!publicKey || !signMessage) return;
    setLoading(true);
    setError(null);

    try {
      const message = createSignMessage(address, action);
      const encoded = new TextEncoder().encode(message);
      const signatureBytes = await signMessage(encoded);
      const signature = bs58.encode(signatureBytes);

      const res = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, signature, publicKey: address }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error);
      } else {
        setVerified(data.verified);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-6 p-8">
      <h1 className="text-2xl font-bold">Wallet KYC Verification</h1>

      <WalletMultiButton />

      {unsupported && (
        <div className="w-full rounded-lg border border-amber-300 bg-amber-50 p-4 dark:border-amber-700 dark:bg-amber-950">
          <p className="font-medium text-amber-800 dark:text-amber-200">
            지원하지 않는 지갑입니다
          </p>
          <p className="mt-1 text-sm text-amber-700 dark:text-amber-300">
            이 시스템은 MetaMask 지갑만 지원합니다. MetaMask를 설치한 후 다시 연결해주세요.
          </p>
        </div>
      )}

      {connected && !unsupported && (
        <div className="w-full space-y-4 rounded-lg border border-neutral-200 p-6 dark:border-neutral-800">
          <div>
            <span className="text-sm text-neutral-500">Address</span>
            <p className="break-all font-mono text-sm">{address}</p>
          </div>

          <div>
            <span className="text-sm text-neutral-500">KYC Status</span>
            <p className="text-lg font-semibold">
              {verified === null
                ? "Loading..."
                : verified
                  ? "Verified"
                  : "Not Verified"}
            </p>
          </div>

          {verified === false && (
            <button
              onClick={() => handleToggle("verify")}
              disabled={loading}
              className="w-full rounded-lg bg-green-600 px-4 py-2 font-medium text-white hover:bg-green-700 disabled:opacity-50"
            >
              {loading ? "Signing..." : "Verify KYC"}
            </button>
          )}

          {verified === true && (
            <button
              onClick={() => handleToggle("unverify")}
              disabled={loading}
              className="w-full rounded-lg bg-red-600 px-4 py-2 font-medium text-white hover:bg-red-700 disabled:opacity-50"
            >
              {loading ? "Signing..." : "Unverify KYC"}
            </button>
          )}

          {error && (
            <p className="text-sm text-red-500">{error}</p>
          )}
        </div>
      )}
    </div>
  );
}
