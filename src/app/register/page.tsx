"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { logClientEvent } from "@/lib/ui-log";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", mobile: "", password: "", image: "" });
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success("Registered. Please login.");
        await logClientEvent("Register success");
        router.replace("/login");
      } else {
        toast.error(data?.error ?? "Registration failed");
        await logClientEvent(`Register error: ${data?.error ?? "unknown"}`, true);
      }
    } catch (err: any) {
      toast.error("Registration failed");
      await logClientEvent(`Register failed: ${err?.message ?? "unknown"}`, true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <form onSubmit={onSubmit} className="w-full max-w-sm space-y-4 border p-6 rounded-lg">
        <h1 className="text-xl font-semibold">Open Account</h1>
        <input className="w-full border p-2 rounded" placeholder="Full name" value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        <input className="w-full border p-2 rounded" type="email" placeholder="Email" value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })} required />
        <input className="w-full border p-2 rounded" placeholder="Mobile" value={form.mobile}
          onChange={(e) => setForm({ ...form, mobile: e.target.value })} required />
        <input className="w-full border p-2 rounded" type="password" placeholder="Password" value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })} required />
        <input className="w-full border p-2 rounded" type="url" placeholder="Profile image URL (optional)" value={form.image}
          onChange={(e) => setForm({ ...form, image: e.target.value })} />
        <button className="w-full bg-black text-white p-2 rounded disabled:opacity-50" type="submit" disabled={loading}>
          {loading ? "Registering..." : "Register"}
        </button>
        <p className="text-sm">
          Already registered? <a href="/login" className="underline">Login</a>
        </p>
      </form>
    </div>
  );
}