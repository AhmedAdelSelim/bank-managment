"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { logClientEvent } from "@/lib/ui-log";

export default function AdminTransactionsPage() {
  const [accountNumber, setAccountNumber] = useState("");
  const [type, setType] = useState<"CREDIT" | "DEBIT">("CREDIT");
  const [amount, setAmount] = useState<number>(0);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await fetch("/api/admin/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accountNumber, type, amount }),
      });
      const data = await res.json();
      if (res.ok) {
        if (type === "DEBIT") {
          toast("Debit successful", { style: { background: "#fef3c7", color: "#7c2d12" } }); // yellow
          await logClientEvent(`Admin debit ${amount} on ${accountNumber}`);
        } else {
          toast.success("Credit successful"); // green via success style
          await logClientEvent(`Admin credit ${amount} on ${accountNumber}`);
        }
      } else {
        toast.error(data?.error ?? "Transaction failed"); // red
        await logClientEvent(`Admin transaction error: ${data?.error ?? "unknown"}`, true);
      }
    } catch (err: any) {
      toast.error("Transaction failed");
      await logClientEvent(`Admin transaction failed: ${err?.message ?? "unknown"}`, true);
    }
  }

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-semibold">Transactions</h1>
      <form onSubmit={onSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-3 border p-4 rounded">
        <input className="border p-2 rounded md:col-span-2" placeholder="Account number" value={accountNumber} onChange={(e) => setAccountNumber(e.target.value)} required />
        <select className="border p-2 rounded" value={type} onChange={(e) => setType(e.target.value as "CREDIT" | "DEBIT")}>
          <option value="CREDIT">Credit</option>
          <option value="DEBIT">Debit</option>
        </select>
        <input className="border p-2 rounded" type="number" min={0.01} step={0.01} placeholder="Amount" value={amount} onChange={(e) => setAmount(Number(e.target.value))} required />
        <button className="bg-black text-white p-2 rounded md:col-span-4">Submit</button>
      </form>
    </div>
  );
}