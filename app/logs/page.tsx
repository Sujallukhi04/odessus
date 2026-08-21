'use client';

import React, { useState, useEffect } from 'react';
import Header from '@/components/Header';
import {
  FileText,
  Search,
  Clock,
  ArrowRight,
  X,
  Tag,
  CheckCircle2,
  HelpCircle,
  Calculator,
  User,
  ShoppingBag,
} from 'lucide-react';

export default function LogsPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState('');
  const [selectedLog, setSelectedLog] = useState<any | null>(null);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/logs?limit=50');
      if (res.ok) {
        const data = await res.json();
        setLogs(data);
      }
    } catch (err) {
      console.error('Failed to load evaluation logs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const filteredLogs = logs.filter(
    (l) =>
      l.id.toLowerCase().includes(search.toLowerCase()) ||
      JSON.stringify(l.context).toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <Header
        title="Evaluation History & Audit Logs"
        subtitle="Review persisted pricing decisions and inspect conflict-resolution explainability logs."
      />

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between gap-4">
        <div className="relative w-full sm:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search log ID or purchase context..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white"
          />
        </div>
        <span className="text-xs font-bold text-slate-400">
          Showing {filteredLogs.length} logs
        </span>
      </div>

      {/* Logs Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400 font-semibold">
            Loading evaluation audit logs...
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <FileText className="w-6 h-6" />
            </div>
            <div className="text-sm font-bold text-slate-800">No Evaluation Logs</div>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Run price calculations on the Evaluator page to record audit logs.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-100">
                <tr>
                  <th className="px-6 py-3.5">Log ID</th>
                  <th className="px-6 py-3.5">Timestamp</th>
                  <th className="px-6 py-3.5">Base Price</th>
                  <th className="px-6 py-3.5">Total Discount</th>
                  <th className="px-6 py-3.5">Final Price</th>
                  <th className="px-6 py-3.5">Matched / Applied</th>
                  <th className="px-6 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLogs.map((log) => {
                  const matchedCount = Array.isArray(log.matchedRuleIds)
                    ? log.matchedRuleIds.length
                    : 0;
                  const appliedCount = Array.isArray(log.appliedRuleIds)
                    ? log.appliedRuleIds.length
                    : 0;

                  return (
                    <tr
                      key={log.id}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="px-6 py-4 font-mono font-bold text-slate-900">
                        {log.id}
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
                      <td className="px-6 py-4 font-extrabold text-slate-900 text-sm">
                        ${log.finalPrice.toFixed(2)}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-1.5 font-bold text-[11px]">
                          <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700">
                            {matchedCount} matched
                          </span>
                          <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">
                            {appliedCount} applied
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={() => setSelectedLog(log)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 font-bold text-xs hover:bg-indigo-100 transition-colors"
                        >
                          <span>Inspect</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Log Detail Inspector Modal */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm overflow-y-auto">
          <div className="relative w-full max-w-3xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-8 space-y-6 p-6">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">
                  Evaluation Audit Log
                </span>
                <h2 className="font-mono font-bold text-slate-900 text-base">
                  ID: {selectedLog.id}
                </h2>
              </div>
              <button
                onClick={() => setSelectedLog(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Price Summary Banner */}
            <div className="bg-slate-900 p-5 rounded-2xl text-white flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Final Price</span>
                <div className="text-3xl font-extrabold text-white">
                  ${selectedLog.finalPrice.toFixed(2)}
                </div>
              </div>
              <div className="text-right">
                <span className="text-xs text-emerald-400 font-bold block">
                  Total Saved: -${selectedLog.totalDiscount.toFixed(2)}
                </span>
                <span className="text-[11px] text-slate-400">
                  Off ${selectedLog.basePrice.toFixed(2)} Base
                </span>
              </div>
            </div>

            {/* Context Details */}
            <div className="space-y-2">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Submitted Purchase Context
              </h3>
              <pre className="p-4 rounded-xl bg-slate-900 text-indigo-300 font-mono text-xs overflow-x-auto">
                {JSON.stringify(selectedLog.context, null, 2)}
              </pre>
            </div>

            {/* Matched & Applied Rule IDs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-blue-50/50 border border-blue-100 space-y-2">
                <span className="font-bold text-blue-900">Matched Rule IDs</span>
                <div className="font-mono text-slate-700 space-y-1">
                  {Array.isArray(selectedLog.matchedRuleIds) &&
                  selectedLog.matchedRuleIds.length > 0 ? (
                    selectedLog.matchedRuleIds.map((id: string) => (
                      <div key={id} className="p-1 bg-white rounded border border-blue-100">
                        {id}
                      </div>
                    ))
                  ) : (
                    <span className="text-slate-400 italic">None matched</span>
                  )}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-100 space-y-2">
                <span className="font-bold text-emerald-900">Applied Rule IDs</span>
                <div className="font-mono text-slate-700 space-y-1">
                  {Array.isArray(selectedLog.appliedRuleIds) &&
                  selectedLog.appliedRuleIds.length > 0 ? (
                    selectedLog.appliedRuleIds.map((id: string) => (
                      <div key={id} className="p-1 bg-white rounded border border-emerald-100">
                        {id}
                      </div>
                    ))
                  ) : (
                    <span className="text-slate-400 italic">None applied</span>
                  )}
                </div>
              </div>
            </div>

            {/* Rejected Rules Details */}
            {Array.isArray(selectedLog.rejectedRules) &&
              selectedLog.rejectedRules.length > 0 && (
                <div className="space-y-2 text-xs">
                  <h3 className="font-bold text-amber-900">Rejected Rules & Rationale</h3>
                  <div className="space-y-2">
                    {selectedLog.rejectedRules.map((rej: any, idx: number) => (
                      <div
                        key={idx}
                        className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 font-medium"
                      >
                        <span className="font-mono font-bold">Rule ID: {rej.ruleId}</span>
                        <div className="text-amber-800 mt-0.5">Reason: {rej.reason}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setSelectedLog(null)}
                className="px-5 py-2 rounded-xl bg-slate-900 text-white font-bold text-xs"
              >
                Close Inspector
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
