"use client";

import { SessionProvider } from "next-auth/react";
import { Toaster } from "react-hot-toast";

export default function Providers() {
  return (
    <SessionProvider>
      <Toaster
        position="top-right"
        toastOptions={{
          success: { style: { background: "#d1fae5", color: "#064e3b" } }, // green
          error: { style: { background: "#fee2e2", color: "#7f1d1d" } }, // red
        }}
      />
    </SessionProvider>
  );
}