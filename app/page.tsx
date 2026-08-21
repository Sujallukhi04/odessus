'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import {
  Sliders,
  CheckCircle2,
  FileText,
  Percent,
  Calculator,
  ArrowRight,
  TrendingDown,
  Clock,
  Layers,
  Sparkles,
} from 'lucide-react';

export default function DashboardPage() {
  const [rules, setRules] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [rulesRes, logsRes] = await Promise.all([
          fetch('/api/rules'),
          fetch('/api/logs?limit=10'),
        ]);

        if (rulesRes.ok) {
          const rulesData = await rulesRes.json();
          setRules(rulesData);
        }
        if (logsRes.ok) {
          const logsData = await logsRes.json();
          setLogs(logsData);
        }
      } catch (err) {
        console.error('Failed to load dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const totalRules = rules.length;
  const activeRules = rules.filter((r) => r.active).length;
  const totalEvaluations = logs.length;
  const avgDiscount =
    logs.length > 0
      ? logs.reduce((acc, curr) => acc + (curr.totalDiscount || 0), 0) / logs.length
      : 0;

  // Rule categories distribution
  const categories = ['LOYALTY', 'CHANNEL', 'QUANTITY', 'SEASONAL'];
  const categoryCounts = categories.reduce((acc, cat) => {
    acc[cat] = rules.filter((r) => r.category === cat).length;
    return acc;
  }, {} as Record<string, number>);

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <Header
        title="Discount Rule Engine"
        subtitle="Manage pricing rules, evaluate purchases, and inspect conflict-resolution decisions."
        action={
          <div className="flex items-center gap-3">
            <Link
              href="/rules"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 font-semibold text-xs shadow-sm hover:bg-slate-50 transition-all"
            >
              <Sliders className="w-4 h-4 text-slate-500" />
              <span>Manage Rules</span>
            </Link>
            <Link
              href="/evaluate"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-lg shadow-indigo-600/25 transition-all"
            >
              <Calculator className="w-4 h-4 fill-current" />
              <span>Test Evaluator</span>
            </Link>
          </div>
        }
      />

      {/* Summary Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Rules */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Total Rules
            </span>
            <div className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              {loading ? '...' : totalRules}
            </div>
            <span className="text-[11px] font-medium text-slate-400">Configured in DB</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Sliders className="w-6 h-6" />
          </div>
        </div>

        {/* Active Rules */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Active Rules
            </span>
            <div className="text-2xl sm:text-3xl font-extrabold text-emerald-600">
              {loading ? '...' : activeRules}
            </div>
            <span className="text-[11px] font-medium text-emerald-600">
              {totalRules > 0 ? `${Math.round((activeRules / totalRules) * 100)}% enabled` : '0%'}
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>

        {/* Evaluations */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Evaluations
            </span>
            <div className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              {loading ? '...' : totalEvaluations}
            </div>
            <span className="text-[11px] font-medium text-slate-400">Audit logs saved</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <FileText className="w-6 h-6" />
          </div>
        </div>

        {/* Avg Discount */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Avg Discount
            </span>
            <div className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              {loading ? '...' : `$${avgDiscount.toFixed(2)}`}
            </div>
            <span className="text-[11px] font-medium text-slate-400">Per evaluation</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <TrendingDown className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Main Grid: Rule Distribution & Features */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Rule Distribution Card */}
        <div className="lg:col-span-6 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Layers className="w-5 h-5 text-indigo-600" />
              <h2 className="font-bold text-slate-900 text-base">Rule Category Distribution</h2>
            </div>
            <span className="text-xs font-semibold text-slate-400">{totalRules} rules</span>
          </div>

          <div className="space-y-4">
            {categories.map((cat) => {
              const count = categoryCounts[cat] || 0;
              const pct = totalRules > 0 ? (count / totalRules) * 100 : 0;
              const colorMap: Record<string, { bg: string; fill: string }> = {
                LOYALTY: { bg: 'bg-indigo-50', fill: 'bg-indigo-600' },
                CHANNEL: { bg: 'bg-blue-50', fill: 'bg-blue-600' },
                QUANTITY: { bg: 'bg-emerald-50', fill: 'bg-emerald-600' },
                SEASONAL: { bg: 'bg-amber-50', fill: 'bg-amber-600' },
              };
              const color = colorMap[cat] || { bg: 'bg-slate-100', fill: 'bg-slate-600' };

              return (
                <div key={cat} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                    <span>{cat}</span>
                    <span className="text-slate-500 font-semibold">
                      {count} rule{count === 1 ? '' : 's'} ({Math.round(pct)}%)
                    </span>
                  </div>
                  <div className={`w-full h-2.5 rounded-full ${color.bg} overflow-hidden`}>
                    <div
                      className={`h-full ${color.fill} rounded-full transition-all duration-500`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Quick Demo Guidance Card */}
        <div className="lg:col-span-6 bg-gradient-to-br from-slate-900 to-indigo-950 p-6 rounded-2xl text-white shadow-xl space-y-4">
          <div className="flex items-center gap-2 text-indigo-400 font-bold text-xs uppercase tracking-wider">
            <Sparkles className="w-4 h-4 fill-current" />
            <span>Conflict Resolution Architecture</span>
          </div>
          <h3 className="text-lg font-bold text-white leading-snug">
            Deterministic Price Evaluation Strategy
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            Rules are evaluated in 5 deterministic steps: condition filtering, category winner selection (highest discount $\rightarrow$ priority desc $\rightarrow$ ID asc), non-stackable override checks, and cross-category stacking.
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            <Link
              href="/evaluate"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-lg shadow-indigo-600/30 transition-all"
            >
              <span>Test Live Evaluator</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/logs"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs border border-slate-700 transition-all"
            >
              <span>Inspect Evaluation Logs</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Recent Evaluations Section */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden space-y-4">
        <div className="p-6 pb-0 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-indigo-600" />
            <h2 className="font-bold text-slate-900 text-base">Recent Evaluations History</h2>
          </div>
          <Link
            href="/logs"
            className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
          >
            <span>View All Logs</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">Loading recent evaluations...</div>
        ) : logs.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <FileText className="w-6 h-6" />
            </div>
            <div className="text-sm font-bold text-slate-700">No Evaluations Recorded</div>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Run a price calculation on the Evaluator page to record evaluation logs.
            </p>
            <Link
              href="/evaluate"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white font-bold text-xs"
            >
              Open Evaluator
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-y border-slate-100">
                <tr>
                  <th className="px-6 py-3.5">Log ID</th>
                  <th className="px-6 py-3.5">Timestamp</th>
                  <th className="px-6 py-3.5">Base Price</th>
                  <th className="px-6 py-3.5">Discount</th>
                  <th className="px-6 py-3.5">Final Price</th>
                  <th className="px-6 py-3.5">Applied Rules</th>
                  <th className="px-6 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-6 py-4 font-mono font-bold text-slate-900">
                      {log.id.slice(0, 12)}...
                    </td>
                    <td className="px-6 py-4 text-slate-500 font-medium">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 font-semibold text-slate-800">
                      ${log.basePrice.toFixed(2)}
                    </td>
                    <td className="px-6 py-4 font-bold text-emerald-600">
                      -${log.totalDiscount.toFixed(2)}
                    </td>
                    <td className="px-6 py-4 font-extrabold text-slate-900">
                      ${log.finalPrice.toFixed(2)}
                    </td>
                    <td className="px-6 py-4 font-medium text-slate-600">
                      <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-bold text-[11px]">
                        {Array.isArray(log.appliedRuleIds) ? log.appliedRuleIds.length : 0} rules
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link
                        href={`/logs?id=${log.id}`}
                        className="inline-flex items-center gap-1 font-bold text-indigo-600 hover:text-indigo-700"
                      >
                        <span>View</span>
                        <ArrowRight className="w-3 h-3" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
