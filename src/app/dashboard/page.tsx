"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { logClientEvent } from "@/lib/ui-log";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

type Tx = { id: string; type: "CREDIT" | "DEBIT"; amount: string; accountId: string; createdByUserId: string };
export default function DashboardPage() {
  const [balance, setBalance] = useState<number>(0);
  const [txs, setTxs] = useState<Tx[]>([]);
  const [loading, setLoading] = useState(true);
  const sessionState = useSession();
  const status = sessionState?.status ?? "loading";
  const router = useRouter();

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/login");
      return;
    }
    if (status !== "authenticated") return;

    async function load() {
      try {
        const res = await fetch("/api/users/me/transactions");
        const data = await res.json();
        if (res.ok) {
          setBalance(data.balance ?? 0);
          setTxs(data.transactions ?? []);
          await logClientEvent("User viewed dashboard");
        } else {
          toast.error(data?.error ?? "Failed to load");
          await logClientEvent(`Dashboard load error: ${data?.error ?? "unknown"}`, true);
        }
      } catch (err: any) {
        toast.error("Failed to load");
        await logClientEvent(`Dashboard load failed: ${err?.message ?? "unknown"}`, true);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [status, router]);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">My Account</h1>
        <a className="underline" href="/admin/accounts">Admin</a>
      </div>
      <div className="rounded border p-4">
        <p className="text-lg">Current Balance</p>
        <p className="text-3xl font-bold">${balance.toFixed(2)}</p>
      </div>
      <div className="rounded border p-4">
        <p className="text-lg mb-3">Recent Transactions</p>
        {loading ? (
          <p>Loading...</p>
        ) : txs.length === 0 ? (
          <p>No transactions</p>
        ) : (
          <ul className="space-y-2">
            {txs.map((t) => (
              <li key={t.id} className="flex justify-between">
                <span className={t.type === "CREDIT" ? "text-green-700" : "text-yellow-700"}>
                  {t.type}
                </span>
                <span>${Number(t.amount).toFixed(2)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}