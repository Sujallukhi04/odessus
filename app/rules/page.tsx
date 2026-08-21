'use client';

import React, { useState, useEffect } from 'react';
import Header from '@/components/Header';
import RuleModal from '@/components/RuleModal';
import {
  Sliders,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  Edit2,
  Trash2,
  Tag,
  Calendar,
  Layers,
  Sparkles,
} from 'lucide-react';

export default function RulesPage() {
  const [rules, setRules] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<any | null>(null);

  const fetchRules = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/rules');
      if (!res.ok) throw new Error('Failed to load rules');
      const data = await res.json();
      setRules(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRules();
  }, []);

  const handleToggleActive = async (rule: any) => {
    try {
      const res = await fetch(`/api/rules/${rule.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: !rule.active }),
      });
      if (res.ok) fetchRules();
    } catch (err) {
      console.error('Toggle active error:', err);
    }
  };

  const handleDeleteRule = async (id: string) => {
    if (!confirm('Are you sure you want to delete this rule?')) return;
    try {
      const res = await fetch(`/api/rules/${id}`, { method: 'DELETE' });
      if (res.ok) fetchRules();
    } catch (err) {
      console.error('Delete rule error:', err);
    }
  };

  // Filter logic
  const filteredRules = rules.filter((r) => {
    const matchesSearch = r.name.toLowerCase().includes(search.toLowerCase());
    const matchesCategory =
      categoryFilter === 'ALL' || r.category === categoryFilter;
    const matchesStatus =
      statusFilter === 'ALL' ||
      (statusFilter === 'ACTIVE' && r.active) ||
      (statusFilter === 'INACTIVE' && !r.active);
    return matchesSearch && matchesCategory && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <Header
        title="Discount Rules"
        subtitle="Configure pricing rules that determine dynamic customer discounts and conflict priority."
        action={
          <button
            onClick={() => {
              setEditingRule(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-lg shadow-indigo-600/25 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Create Rule</span>
          </button>
        }
      />

      {/* Filter Controls Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        {/* Search */}
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search rules by name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white"
          />
        </div>

        {/* Category & Status Dropdowns */}
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500 shrink-0">
            <Filter className="w-3.5 h-3.5" />
            <span>Filters:</span>
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="ALL">All Categories</option>
            <option value="LOYALTY">LOYALTY</option>
            <option value="CHANNEL">CHANNEL</option>
            <option value="QUANTITY">QUANTITY</option>
            <option value="SEASONAL">SEASONAL</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="ALL">All Status</option>
            <option value="ACTIVE">Active Only</option>
            <option value="INACTIVE">Inactive Only</option>
          </select>
        </div>
      </div>

      {/* Rules Table Component */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400 font-semibold">
            Loading rule catalog...
          </div>
        ) : filteredRules.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <Sliders className="w-6 h-6" />
            </div>
            <div className="text-sm font-bold text-slate-800">No Rules Found</div>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              No matching discount rules match your current search or filter criteria.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-100">
                <tr>
                  <th className="px-6 py-3.5">Rule Name</th>
                  <th className="px-6 py-3.5">Category</th>
                  <th className="px-6 py-3.5">Conditions Summary</th>
                  <th className="px-6 py-3.5">Discount</th>
                  <th className="px-6 py-3.5">Priority</th>
                  <th className="px-6 py-3.5">Stackable</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRules.map((rule) => {
                  const cond = rule.conditions || {};
                  const categoryBadgeMap: Record<string, string> = {
                    LOYALTY: 'bg-indigo-100 text-indigo-800',
                    CHANNEL: 'bg-blue-100 text-blue-800',
                    QUANTITY: 'bg-emerald-100 text-emerald-800',
                    SEASONAL: 'bg-amber-100 text-amber-800',
                  };

                  return (
                    <tr
                      key={rule.id}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      {/* Name */}
                      <td className="px-6 py-4 font-bold text-slate-900">
                        <div className="text-sm">{rule.name}</div>
                        <div className="text-[10px] font-mono text-slate-400">
                          ID: {rule.id}
                        </div>
                      </td>

                      {/* Category */}
                      <td className="px-6 py-4">
                        <span
                          className={`px-2.5 py-1 rounded-full font-bold text-[11px] ${
                            categoryBadgeMap[rule.category] ||
                            'bg-slate-100 text-slate-800'
                          }`}
                        >
                          {rule.category}
                        </span>
                      </td>

                      {/* Conditions Summary Badges */}
                      <td className="px-6 py-4 space-y-1">
                        <div className="flex flex-wrap gap-1">
                          {cond.customerType && (
                            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold text-[10px]">
                              Cust: {cond.customerType.join(', ')}
                            </span>
                          )}
                          {cond.loyaltyTier && (
                            <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-semibold text-[10px]">
                              Tier: {cond.loyaltyTier.join(', ')}
                            </span>
                          )}
                          {cond.channel && (
                            <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-semibold text-[10px]">
                              Channel: {cond.channel.join(', ')}
                            </span>
                          )}
                          {cond.minQuantity && (
                            <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold text-[10px]">
                              Qty $\ge$ {cond.minQuantity}
                            </span>
                          )}
                          {cond.dateRange && (
                            <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 font-semibold text-[10px] flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              <span>Windowed</span>
                            </span>
                          )}
                          {!cond.customerType &&
                            !cond.loyaltyTier &&
                            !cond.channel &&
                            !cond.minQuantity &&
                            !cond.dateRange && (
                              <span className="text-slate-400 italic text-[11px]">
                                Always Matches
                              </span>
                            )}
                        </div>
                      </td>

                      {/* Discount */}
                      <td className="px-6 py-4 font-extrabold text-slate-900 text-sm">
                        {rule.discountType === 'PERCENTAGE'
                          ? `${rule.discountValue}%`
                          : `$${rule.discountValue.toFixed(2)}`}
                      </td>

                      {/* Priority */}
                      <td className="px-6 py-4 font-bold text-slate-700">
                        <span className="w-6 h-6 rounded-lg bg-slate-100 text-slate-800 inline-flex items-center justify-center text-xs">
                          {rule.priority}
                        </span>
                      </td>

                      {/* Stackable */}
                      <td className="px-6 py-4">
                        {rule.stackable ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-bold text-[11px]">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Stackable</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-amber-800 font-bold text-[11px] bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Single Winner</span>
                          </span>
                        )}
                      </td>

                      {/* Active Status */}
                      <td className="px-6 py-4">
                        <button
                          onClick={() => handleToggleActive(rule)}
                          className={`px-3 py-1 rounded-full text-[11px] font-bold transition-all ${
                            rule.active
                              ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                              : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                          }`}
                        >
                          {rule.active ? 'Active' : 'Inactive'}
                        </button>
                      </td>

                      {/* Actions */}
                      <td className="px-6 py-4 text-right space-x-2">
                        <button
                          onClick={() => {
                            setEditingRule(rule);
                            setModalOpen(true);
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                          title="Edit rule"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteRule(rule.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                          title="Delete rule"
                        >
                          <Trash2 className="w-4 h-4" />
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

      {/* Rule Create/Edit Modal */}
      <RuleModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingRule(null);
        }}
        onSuccess={() => fetchRules()}
        initialData={editingRule}
      />
    </div>
  );
}
