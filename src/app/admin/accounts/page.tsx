"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { logClientEvent } from "@/lib/ui-log";

type Account = {
  id: string;
  accountNumber: string;
  status: "ACTIVE" | "INACTIVE";
  balance: string;
  user: { id: string; name: string; email: string; mobile: string; role: "ADMIN" | "USER"; image?: string; address?: string };
};

export default function AdminAccountsPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [form, setForm] = useState({ name: "", email: "", mobile: "", image: "" });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<{ id?: string; name?: string; email?: string; mobile?: string; image?: string; address?: string; role?: "ADMIN" | "USER"; accountStatus?: "ACTIVE" | "INACTIVE" }>({});

  async function load() {
    try {
      const res = await fetch("/api/admin/accounts");
      const data = await res.json();
      if (res.ok) {
        setAccounts(data.accounts ?? []);
        await logClientEvent("Admin viewed accounts");
      } else {
        toast.error(data?.error ?? "Failed to load accounts");
        await logClientEvent(`Admin accounts load error: ${data?.error ?? "unknown"}`, true);
      }
    } catch (err: any) {
      toast.error("Failed to load accounts");
      await logClientEvent(`Admin accounts load failed: ${err?.message ?? "unknown"}`, true);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await fetch("/api/admin/accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success("Account created");
        await logClientEvent("Admin created account");
        setForm({ name: "", email: "", mobile: "", image: "" });
        load();
      } else {
        toast.error(data?.error ?? "Create failed");
        await logClientEvent(`Admin create account error: ${data?.error ?? "unknown"}`, true);
      }
    } catch (err: any) {
      toast.error("Create failed");
      await logClientEvent(`Admin create account failed: ${err?.message ?? "unknown"}`, true);
    }
  }

  async function onDelete(accountNumber: string) {
    try {
      const res = await fetch(`/api/admin/accounts/${accountNumber}`, { method: "DELETE" });
      const data = await res.json();
      if (res.ok) {
        toast.success("Account deleted");
        await logClientEvent(`Admin deleted account ${accountNumber}`);
        load();
      } else {
        toast.error(data?.error ?? "Delete failed");
        await logClientEvent(`Admin delete account error: ${data?.error ?? "unknown"}`, true);
      }
    } catch (err: any) {
      toast.error("Delete failed");
      await logClientEvent(`Admin delete account failed: ${err?.message ?? "unknown"}`, true);
    }
  }

  async function onSave() {
    if (!editingId) return;
    try {
      const res = await fetch(`/api/admin/users/${editingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editForm),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success("User updated");
        await logClientEvent(`Admin updated user ${editingId}`);
        setEditingId(null);
        setEditForm({});
        load();
      } else {
        toast.error(data?.error ?? "Update failed");
        await logClientEvent(`Admin update user error: ${data?.error ?? "unknown"}`, true);
      }
    } catch (err: any) {
      toast.error("Update failed");
      await logClientEvent(`Admin update user failed: ${err?.message ?? "unknown"}`, true);
    }
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Accounts</h1>
        <a className="underline" href="/admin/transactions">Transactions</a>
      </div>

      <form onSubmit={onCreate} className="grid grid-cols-1 md:grid-cols-4 gap-3 border p-4 rounded">
        <input className="border p-2 rounded" placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        <input className="border p-2 rounded" type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
        <input className="border p-2 rounded" placeholder="Mobile" value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} required />
        <input className="border p-2 rounded" type="url" placeholder="Image URL (optional)" value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} />
        <button className="bg-black text-white p-2 rounded md:col-span-4">Create Account</button>
      </form>

      <div className="rounded border p-4">
        <table className="w-full text-left">
          <thead>
            <tr>
              <th>Name</th><th>Email</th><th>Mobile</th><th>Account</th><th>Status</th><th>Balance</th><th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {accounts.map((a) => (
              <tr key={a.id} className="border-t align-top">
                <td>{a.user.name}</td>
                <td>{a.user.email}</td>
                <td>{a.user.mobile}</td>
                <td>{a.accountNumber}</td>
                <td>{a.status}</td>
                <td>${Number(a.balance).toFixed(2)}</td>
                <td className="space-x-2">
                  <button
                    className="underline"
                    onClick={() => {
                      setEditingId(a.user.id);
                      setEditForm({
                        id: a.user.id,
                        name: a.user.name,
                        email: a.user.email,
                        mobile: a.user.mobile,
                        image: a.user.image,
                        address: a.user.address,
                        role: a.user.role,
                        accountStatus: a.status,
                      });
                    }}
                  >
                    Edit
                  </button>
                  <button className="underline text-red-700" onClick={() => onDelete(a.accountNumber)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Inline editor */}
        {editingId && (
          <div className="mt-6 border-t pt-4 space-y-3">
            <h2 className="font-semibold">Edit User</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input className="border p-2 rounded" placeholder="Name" value={editForm.name ?? ""} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
              <input className="border p-2 rounded" type="email" placeholder="Email" value={editForm.email ?? ""} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} />
              <input className="border p-2 rounded" placeholder="Mobile" value={editForm.mobile ?? ""} onChange={(e) => setEditForm({ ...editForm, mobile: e.target.value })} />
              <input className="border p-2 rounded" placeholder="Image URL" value={editForm.image ?? ""} onChange={(e) => setEditForm({ ...editForm, image: e.target.value })} />
              <input className="border p-2 rounded md:col-span-2" placeholder="Address" value={editForm.address ?? ""} onChange={(e) => setEditForm({ ...editForm, address: e.target.value })} />
              <select className="border p-2 rounded" value={editForm.role ?? "USER"} onChange={(e) => setEditForm({ ...editForm, role: e.target.value as "ADMIN" | "USER" })}>
                <option value="USER">User</option>
                <option value="ADMIN">Admin</option>
              </select>
              <select className="border p-2 rounded" value={editForm.accountStatus ?? "INACTIVE"} onChange={(e) => setEditForm({ ...editForm, accountStatus: e.target.value as "ACTIVE" | "INACTIVE" })}>
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </select>
            </div>
            <div className="space-x-2">
              <button className="bg-black text-white p-2 rounded" onClick={onSave}>Save</button>
              <button className="p-2 rounded border" onClick={() => { setEditingId(null); setEditForm({}); }}>Cancel</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}