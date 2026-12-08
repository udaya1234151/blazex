import React from "react";
import Link from "next/link";
import { BlazeLogo } from "@/components/ui/BlazeLogo";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#050505] text-white flex items-center justify-center p-6">
      <div className="glass-card-red rounded-2xl p-8 max-w-md w-full text-center border border-blaze-500/40">
        <div className="flex justify-center mb-5">
          <BlazeLogo />
        </div>
        <p className="font-mono text-5xl font-bold text-blaze-500">404</p>
        <h1 className="mt-3 font-display text-2xl font-bold">
          Signal Route Not Found
        </h1>
        <p className="mt-2 text-sm text-zinc-400">
          The terminal endpoint you requested does not exist or has moved.
        </p>
        <Link
          href="/"
          className="mt-6 inline-block rounded-xl bg-gradient-to-r from-blaze-600 to-blaze-500 px-6 py-2.5 text-sm font-semibold text-white"
        >
          Back to Terminal Home
        </Link>
      </div>
    </div>
  );
}
