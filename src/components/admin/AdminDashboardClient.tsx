"use client";

import React from "react";
import Link from "next/link";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Bell,
  Crown,
  DollarSign,
  Flame,
  UserPlus,
  Users,
} from "lucide-react";
import { StatCard } from "@/components/ui/StatCard";
import { formatLKR } from "@/lib/utils";

export interface AdminOverviewProps {
  kpis: {
    totalUsers: number;
    newToday: number;
    newWeek: number;
    newMonth: number;
    freeUsers: number;
    premiumUsers: number;
    expiring7d: number;
    lifetimeMembers: number;
    totalRevenueLkr: number;
    revenueThisMonthLkr: number;
    conversionRate: number;
    hasFreeSignalToday: boolean;
    failedLogins24h: number;
  };
  charts: {
    monthlySeries: Array<{
      month: string;
      users: number;
      revenue: number;
      winRate: number;
    }>;
    planDistribution: Array<{ name: string; value: number }>;
  };
  activity: Array<{
    id: string;
    action: string;
    actor: string;
    detail: string;
    time: string;
  }>;
}

const PIE_COLORS = ["#52525B", "#E10600", "#FF5E5E", "#10B981"];

export function AdminDashboardClient({
  kpis,
  charts,
  activity,
}: AdminOverviewProps) {
  return (
    <div className="space-y-8">
      {/* Top Header + Quick Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="font-mono text-xs uppercase tracking-[0.2em] text-blaze-400">
            ENTERPRISE COMMAND CENTER
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
            Operations Overview
          </h1>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/admin/signals?new=free"
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 px-3.5 py-2 text-xs font-semibold text-white transition"
          >
            <Activity className="h-3.5 w-3.5 text-blaze-400" />
            Publish Free Signal
          </Link>
          <Link
            href="/admin/signals?new=premium"
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blaze-600 to-blaze-500 px-3.5 py-2 text-xs font-semibold text-white shadow-blaze-sm"
          >
            <Flame className="h-3.5 w-3.5" />
            Publish Premium Signal
          </Link>
          <Link
            href="/admin/announcements"
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 px-3.5 py-2 text-xs font-semibold text-white transition"
          >
            <Bell className="h-3.5 w-3.5 text-amber-400" />
            Send Announcement
          </Link>
          <Link
            href="/admin/users"
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 px-3.5 py-2 text-xs font-semibold text-white transition"
          >
            <UserPlus className="h-3.5 w-3.5 text-emerald-400" />
            Upgrade User
          </Link>
        </div>
      </div>

      {/* Alert Strip */}
      {(!kpis.hasFreeSignalToday || kpis.expiring7d > 0 || kpis.failedLogins24h >= 5) && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {!kpis.hasFreeSignalToday && (
            <Link
              href="/admin/signals"
              className="rounded-xl bg-blaze-600/15 border border-blaze-500/45 p-3.5 flex items-center justify-between text-xs text-blaze-200 hover:bg-blaze-600/25 transition"
            >
              <span className="flex items-center gap-2 font-medium">
                <AlertTriangle className="h-4 w-4 text-blaze-400 shrink-0" />
                No free signal published today
              </span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          )}
          {kpis.expiring7d > 0 && (
            <Link
              href="/admin/users"
              className="rounded-xl bg-amber-500/10 border border-amber-500/35 p-3.5 flex items-center justify-between text-xs text-amber-200 hover:bg-amber-500/20 transition"
            >
              <span className="flex items-center gap-2 font-medium">
                <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
                {kpis.expiring7d} subscription(s) expiring in 7d
              </span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          )}
          {kpis.failedLogins24h >= 5 && (
            <Link
              href="/admin/security"
              className="rounded-xl bg-blaze-600/15 border border-blaze-500/45 p-3.5 flex items-center justify-between text-xs text-blaze-200"
            >
              <span className="flex items-center gap-2 font-medium">
                <AlertTriangle className="h-4 w-4 text-blaze-400 shrink-0" />
                {kpis.failedLogins24h} failed logins (24h)
              </span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          )}
        </div>
      )}

      {/* 8 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Users"
          value={kpis.totalUsers}
          delta={`+${kpis.newToday} today · ${kpis.newWeek}w · ${kpis.newMonth}m`}
          icon={<Users className="h-4 w-4" />}
        />
        <StatCard
          label="Free vs Premium"
          value={`${kpis.freeUsers} / ${kpis.premiumUsers}`}
          delta={`${kpis.conversionRate}% conv`}
          icon={<Crown className="h-4 w-4" />}
        />
        <StatCard
          label="Lifetime VIP / Expiring 7d"
          value={`${kpis.lifetimeMembers} / ${kpis.expiring7d}`}
          delta="Active Tiers"
          icon={<Flame className="h-4 w-4" />}
        />
        <StatCard
          label="Total Revenue (LKR)"
          value={formatLKR(kpis.totalRevenueLkr)}
          delta={`${formatLKR(kpis.revenueThisMonthLkr)} this mo`}
          highlight
          icon={<DollarSign className="h-4 w-4" />}
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 glass-card rounded-2xl p-5 border border-white/10">
          <h3 className="font-display text-base font-bold text-white mb-4">
            Revenue by Month (LKR)
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.monthlySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="month" stroke="#71717A" fontSize={11} />
                <YAxis stroke="#71717A" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0D0D10",
                    border: "1px solid rgba(255,255,255,0.12)",
                    borderRadius: "12px",
                  }}
                />
                <Bar dataKey="revenue" fill="#E10600" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-6 glass-card rounded-2xl p-5 border border-white/10">
          <h3 className="font-display text-base font-bold text-white mb-4">
            User Growth & Signal Win Rate (%)
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts.monthlySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="month" stroke="#71717A" fontSize={11} />
                <YAxis stroke="#71717A" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0D0D10",
                    border: "1px solid rgba(255,255,255,0.12)",
                    borderRadius: "12px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="users"
                  stroke="#FF2D2D"
                  fill="rgba(255,45,45,0.22)"
                />
                <Area
                  type="monotone"
                  dataKey="winRate"
                  stroke="#10B981"
                  fill="rgba(16,185,129,0.14)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Plan Distribution Donut + Live Activity Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 glass-card rounded-2xl p-5 border border-white/10">
          <h3 className="font-display text-base font-bold text-white mb-4">
            Plan Distribution
          </h3>
          <div className="h-64 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={charts.planDistribution}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={55}
                  outerRadius={88}
                  paddingAngle={4}
                >
                  {charts.planDistribution.map((_, idx) => (
                    <Cell
                      key={idx}
                      fill={PIE_COLORS[idx % PIE_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0D0D10",
                    border: "1px solid rgba(255,255,255,0.12)",
                    borderRadius: "12px",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap justify-center gap-4 text-xs text-zinc-400">
            {charts.planDistribution.map((p, idx) => (
              <span key={p.name} className="inline-flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                />
                {p.name}: <strong className="text-white">{p.value}</strong>
              </span>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 glass-card rounded-2xl p-5 border border-white/10">
          <h3 className="font-display text-base font-bold text-white mb-4">
            Live Activity Feed
          </h3>
          <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
            {activity.length === 0 ? (
              <p className="text-xs text-zinc-500 py-8 text-center">
                No audit or member activity recorded yet.
              </p>
            ) : (
              activity.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl bg-black/45 border border-white/[0.06] px-4 py-3 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <span className="font-mono text-blaze-400 font-semibold">
                      {item.action}
                    </span>
                    <p className="text-zinc-300 truncate mt-0.5">{item.detail}</p>
                  </div>
                  <span className="font-mono text-[11px] text-zinc-500 shrink-0">
                    {new Date(item.time).toLocaleString()}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
