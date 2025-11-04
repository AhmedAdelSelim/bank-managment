"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { logClientEvent } from "@/lib/ui-log";

export default function ProfilePage() {
  const [form, setForm] = useState({ name: "", image: "", address: "" });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/users/me");
        const data = await res.json();
        if (res.ok) {
          setForm({
            name: data.user?.name ?? "",
            image: data.user?.image ?? "",
            address: data.user?.address ?? "",
          });
          await logClientEvent("User opened profile");
        } else {
          toast.error(data?.error ?? "Failed to load profile");
          await logClientEvent(`Profile load error: ${data?.error ?? "unknown"}`, true);
        }
      } catch (err: any) {
        toast.error("Failed to load profile");
        await logClientEvent(`Profile load failed: ${err?.message ?? "unknown"}`, true);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await fetch("/api/users/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success("Profile updated");
        await logClientEvent("User updated profile");
      } else {
        toast.error(data?.error ?? "Update failed");
        await logClientEvent(`Profile update error: ${data?.error ?? "unknown"}`, true);
      }
    } catch (err: any) {
      toast.error("Update failed");
      await logClientEvent(`Profile update failed: ${err?.message ?? "unknown"}`, true);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <form onSubmit={onSubmit} className="w-full max-w-lg space-y-4 border p-6 rounded-lg">
        <h1 className="text-xl font-semibold">My Profile</h1>
        <input className="w-full border p-2 rounded" placeholder="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} disabled={loading} />
        <input className="w-full border p-2 rounded" type="url" placeholder="Profile image URL" value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} disabled={loading} />
        <input className="w-full border p-2 rounded" placeholder="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} disabled={loading} />
        <button className="w-full bg-black text-white p-2 rounded disabled:opacity-50" type="submit" disabled={loading}>
          {loading ? "Loading..." : "Save"}
        </button>
      </form>
    </div>
  );
}