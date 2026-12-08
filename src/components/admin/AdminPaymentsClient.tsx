"use client";

import React, { useMemo, useState } from "react";
import { CheckCircle2, Plus, Printer, XCircle } from "lucide-react";
import type { Payment, PaymentRequest } from "@/types/database";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { StatCard } from "@/components/ui/StatCard";
import { ImageUploader } from "@/components/ui/ImageUploader";
import { formatLKR } from "@/lib/utils";
import { useToast } from "@/components/providers/ToastProvider";

export function AdminPaymentsClient({
  initialPayments,
  initialRequests,
}: {
  initialPayments: Payment[];
  initialRequests: PaymentRequest[];
}) {
  const { toast } = useToast();
  const [payments, setPayments] = useState<Payment[]>(initialPayments);
  const [requests, setRequests] = useState<PaymentRequest[]>(initialRequests);
  const [receiptPayment, setReceiptPayment] = useState<Payment | null>(null);
  const [manual, setManual] = useState({
    userEmail: "",
    userName: "",
    packageName: "1 Month Pro",
    amountLkr: 4900,
    method: "WhatsApp",
    receiptUrl: "",
    notes: "",
  });

  const stats = useMemo(() => {
    const confirmed = payments.filter((p) => p.status === "confirmed");
    const total = confirmed.reduce((a, p) => a + p.amount_lkr, 0);
    const pendingCount = requests.filter((r) => r.status === "pending").length;
    return { total, count: confirmed.length, pendingCount };
  }, [payments, requests]);

  const confirmRequest = async (id: string) => {
    const res = await fetch("/api/admin/payments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "confirm_request", id }),
    });
    if (!res.ok) {
      toast({ type: "error", title: "Could not confirm request" });
      return;
    }
    toast({
      type: "success",
      title: "Payment confirmed & user upgraded!",
      description: "Welcome inbox message + Android APK link dispatched.",
    });
    window.location.reload();
  };

  const rejectRequest = async (id: string) => {
    await fetch("/api/admin/payments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "reject_request", id }),
    });
    setRequests((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: "rejected" } : r))
    );
    toast({ type: "info", title: "Request rejected" });
  };

  const logManualPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/payments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(manual),
    });
    const json = await res.json();
    if (!res.ok) {
      toast({ type: "error", title: json.error || "Failed" });
      return;
    }
    setPayments((prev) => [json.payment, ...prev]);
    toast({ type: "success", title: "Manual payment recorded" });
    setManual({ ...manual, userEmail: "", userName: "", receiptUrl: "", notes: "" });
  };

  const paymentCols: ColumnDef<Payment>[] = [
    {
      key: "user",
      header: "Member",
      sortable: true,
      sortValue: (p) => p.user_email,
      exportValue: (p) => p.user_email,
      render: (p) => (
        <div>
          <p className="font-semibold text-white">{p.user_name || p.user_email}</p>
          <p className="text-xs text-zinc-400">{p.user_email}</p>
        </div>
      ),
    },
    {
      key: "plan",
      header: "Plan & Method",
      exportValue: (p) => `${p.package_name} (${p.method})`,
      render: (p) => (
        <div className="text-xs">
          <p className="text-white font-medium">{p.package_name}</p>
          <p className="text-zinc-400">{p.method}</p>
        </div>
      ),
    },
    {
      key: "amount",
      header: "Amount",
      sortable: true,
      sortValue: (p) => p.amount_lkr,
      exportValue: (p) => p.amount_lkr,
      render: (p) => (
        <span className="font-mono font-bold text-emerald-400">
          {formatLKR(p.amount_lkr)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      exportValue: (p) => p.status,
      render: (p) => (
        <span
          className={`font-mono text-[11px] px-2 py-0.5 rounded-full border ${
            p.status === "confirmed"
              ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
              : "bg-amber-500/15 text-amber-300 border-amber-500/30"
          }`}
        >
          {p.status}
        </span>
      ),
    },
    {
      key: "date",
      header: "Date",
      sortable: true,
      sortValue: (p) => p.paid_at,
      exportValue: (p) => p.paid_at,
      render: (p) => (
        <span className="font-mono text-xs text-zinc-400">
          {new Date(p.paid_at).toLocaleDateString()}
        </span>
      ),
    },
    {
      key: "receipt",
      header: "Receipt",
      render: (p) => (
        <button
          onClick={() => setReceiptPayment(p)}
          className="inline-flex items-center gap-1 rounded-lg bg-white/5 hover:bg-white/10 px-2.5 py-1.5 text-xs text-white"
        >
          <Printer className="h-3.5 w-3.5" />
          PDF / Print
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <span className="font-mono text-xs uppercase tracking-[0.2em] text-blaze-400">
          REVENUE & VERIFICATION
        </span>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
          Payments & Revenue
        </h1>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Confirmed Revenue"
          value={formatLKR(stats.total)}
          highlight
        />
        <StatCard label="Confirmed Transactions" value={stats.count} />
        <StatCard label="Pending WhatsApp Requests" value={stats.pendingCount} />
      </div>

      {/* Pending Payment Requests Inbox */}
      <div className="glass-card-red rounded-2xl p-5 border border-blaze-500/35 space-y-3">
        <h2 className="font-display text-lg font-bold text-white">
          Pending &quot;Buy via WhatsApp&quot; Quotation Requests
        </h2>
        {requests.filter((r) => r.status === "pending").length === 0 ? (
          <p className="text-xs text-zinc-400">
            No pending payment requests at the moment.
          </p>
        ) : (
          <div className="space-y-2.5">
            {requests
              .filter((r) => r.status === "pending")
              .map((req) => (
                <div
                  key={req.id}
                  className="rounded-xl bg-black/60 border border-white/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-semibold text-white text-sm">
                      {req.user_email} ·{" "}
                      <span className="text-blaze-400">{req.package_name}</span>
                    </p>
                    <p className="font-mono text-xs text-zinc-400 mt-0.5">
                      {formatLKR(req.amount_lkr)}
                      {req.coupon_code && ` (Coupon: ${req.coupon_code})`} ·{" "}
                      {new Date(req.created_at).toLocaleString()}
                    </p>
                    {req.notes && (
                      <p className="font-mono text-[11px] text-emerald-400 mt-0.5">
                        {req.notes}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => confirmRequest(req.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-white"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Confirm Payment & Upgrade User
                    </button>
                    <button
                      onClick={() => rejectRequest(req.id)}
                      className="inline-flex items-center gap-1 rounded-xl bg-white/5 hover:bg-white/10 px-3 py-2 text-xs text-zinc-300"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Reject
                    </button>
                  </div>
                </div>
              ))}
          </div>
        )}
      </div>

      {/* Log Manual Payment */}
      <form
        onSubmit={logManualPayment}
        className="glass-card rounded-2xl p-5 border border-white/10 space-y-4"
      >
        <h2 className="font-display text-base font-bold text-white">
          Log Manual Payment (WhatsApp / Bank Transfer)
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            required
            type="email"
            placeholder="Member Email"
            value={manual.userEmail}
            onChange={(e) => setManual({ ...manual, userEmail: e.target.value })}
            className="rounded-xl bg-black/60 border border-white/10 px-3 py-2 text-xs text-white"
          />
          <input
            placeholder="Member Name"
            value={manual.userName}
            onChange={(e) => setManual({ ...manual, userName: e.target.value })}
            className="rounded-xl bg-black/60 border border-white/10 px-3 py-2 text-xs text-white"
          />
          <select
            value={manual.packageName}
            onChange={(e) => {
              const name = e.target.value;
              setManual({
                ...manual,
                packageName: name,
                amountLkr:
                  name === "Lifetime VIP"
                    ? 25000
                    : name === "3 Months Elite"
                    ? 10000
                    : 4900,
              });
            }}
            className="rounded-xl bg-black/60 border border-white/10 px-3 py-2 text-xs text-white"
          >
            <option value="1 Month Pro">1 Month Pro</option>
            <option value="3 Months Elite">3 Months Elite</option>
            <option value="Lifetime VIP">Lifetime VIP</option>
          </select>
          <input
            type="number"
            required
            value={manual.amountLkr}
            onChange={(e) =>
              setManual({ ...manual, amountLkr: Number(e.target.value) })
            }
            className="rounded-xl bg-black/60 border border-white/10 px-3 py-2 font-mono text-xs text-white"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <select
            value={manual.method}
            onChange={(e) => setManual({ ...manual, method: e.target.value })}
            className="rounded-xl bg-black/60 border border-white/10 px-3 py-2 text-xs text-white"
          >
            <option value="WhatsApp">WhatsApp</option>
            <option value="Bank Transfer">Bank Transfer</option>
            <option value="Card">Card</option>
            <option value="Crypto">Crypto</option>
            <option value="Other">Other</option>
          </select>
          <ImageUploader
            value={manual.receiptUrl}
            onChange={(receiptUrl) => setManual({ ...manual, receiptUrl })}
            folder="receipts"
            label="Receipt Slip (Optional)"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blaze-600 px-4 py-2.5 text-xs font-semibold text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            Record Payment
          </button>
        </div>
      </form>

      {/* Payments Table */}
      <DataTable
        data={payments}
        columns={paymentCols}
        getRowId={(p) => p.id}
        searchPlaceholder="Search email, package, or method..."
        searchKeys={(p) => `${p.user_email} ${p.package_name} ${p.method}`}
        csvFilename="blazex-payments.csv"
      />

      {/* Printable Receipt Modal */}
      {receiptPayment && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center p-4">
          <div
            onClick={() => setReceiptPayment(null)}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm no-print"
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl bg-white text-black p-7 shadow-2xl">
            <div className="flex items-center justify-between border-b pb-4">
              <div>
                <h3 className="font-display text-xl font-bold">
                  BLAZEX SOFTWARE SOLUTIONS
                </h3>
                <p className="text-xs text-zinc-500">Official Payment Receipt</p>
              </div>
              <span className="font-mono text-xs px-2 py-1 rounded bg-emerald-100 text-emerald-700 font-bold">
                {receiptPayment.status.toUpperCase()}
              </span>
            </div>
            <div className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-zinc-500">Receipt ID</span>
                <span className="font-mono text-xs">{receiptPayment.id.slice(0, 12)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Member</span>
                <span>{receiptPayment.user_email}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Plan</span>
                <span className="font-semibold">{receiptPayment.package_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Method</span>
                <span>{receiptPayment.method}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Date</span>
                <span>{new Date(receiptPayment.paid_at).toLocaleString()}</span>
              </div>
              <div className="flex justify-between pt-3 border-t text-base font-bold">
                <span>Total Paid</span>
                <span>{formatLKR(receiptPayment.amount_lkr)}</span>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2 no-print">
              <button
                onClick={() => setReceiptPayment(null)}
                className="rounded-lg bg-zinc-200 px-4 py-2 text-xs font-semibold"
              >
                Close
              </button>
              <button
                onClick={() => window.print()}
                className="rounded-lg bg-black text-white px-4 py-2 text-xs font-semibold"
              >
                Print / Save PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
