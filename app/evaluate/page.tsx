'use client';

import React, { useState, useEffect } from 'react';
import Header from '@/components/Header';
import {
  Calculator,
  Zap,
  CheckCircle2,
  XCircle,
  Clock,
  User,
  ShoppingBag,
  DollarSign,
  Tag,
  HelpCircle,
  ArrowRight,
  Sparkles,
} from 'lucide-react';

interface AppliedRuleDetail {
  id: string;
  name: string;
  category: string;
  discountType: string;
  discountValue: number;
  calculatedDiscount: number;
}

interface RejectedRuleReason {
  ruleId: string;
  ruleName?: string;
  category?: string;
  reason: string;
}

interface EvaluationResultResponse {
  logId: string;
  basePrice: number;
  totalDiscount: number;
  finalPrice: number;
  matchedRuleIds: string[];
  appliedRuleIds: string[];
  appliedRulesDetails: AppliedRuleDetail[];
  rejectedRules: RejectedRuleReason[];
  timestamp: string;
}

export default function EvaluatePage() {
  const [basePrice, setBasePrice] = useState<number | ''>(100);
  const [customerType, setCustomerType] = useState<string>('LOYALTY_MEMBER');
  const [loyaltyTier, setLoyaltyTier] = useState<string>('GOLD');
  const [channel, setChannel] = useState<string>('CALL_CENTER');
  const [quantity, setQuantity] = useState<number | ''>(3);
  const [purchaseDate, setPurchaseDate] = useState<string>(
    new Date().toISOString().slice(0, 16)
  );

  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<EvaluationResultResponse | null>(null);
  const [recentLogs, setRecentLogs] = useState<any[]>([]);

  const fetchRecentLogs = async () => {
    try {
      const res = await fetch('/api/logs?limit=5');
      if (res.ok) {
        const data = await res.json();
        setRecentLogs(data);
      }
    } catch (e) {
      // Ignore log fetch errors
    }
  };

  useEffect(() => {
    fetchRecentLogs();
  }, []);

  const handleEvaluate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const context: any = {};
    if (customerType) context.customerType = customerType;
    if (customerType === 'LOYALTY_MEMBER' && loyaltyTier) context.loyaltyTier = loyaltyTier;
    if (channel) context.channel = channel;
    if (quantity !== '' && Number(quantity) > 0) context.quantity = Number(quantity);
    if (purchaseDate) context.purchaseDate = new Date(purchaseDate).toISOString();

    try {
      const res = await fetch('/api/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          basePrice: Number(basePrice),
          context,
        }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to evaluate purchase');
      }

      const data = await res.json();
      setResult(data);
      fetchRecentLogs();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <Header
        title="Price Evaluator & Explainability Demo"
        subtitle="Test a purchase context and see exactly how the rule engine reaches its decision step-by-step."
      />

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2">
          <XCircle className="w-4 h-4 text-red-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* 2-Column Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT COLUMN: PURCHASE CONTEXT FORM */}
        <div className="lg:col-span-5 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-6">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100 text-slate-900 font-bold text-base">
            <Calculator className="w-5 h-5 text-indigo-600" />
            <span>Purchase Context Input</span>
          </div>

          <form onSubmit={handleEvaluate} className="space-y-5">
            {/* Customer Group */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-3">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-indigo-500" />
                Customer Identity
              </span>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Customer Type</label>
                <select
                  value={customerType}
                  onChange={(e) => setCustomerType(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="NEW">NEW</option>
                  <option value="RETURNING">RETURNING</option>
                  <option value="LOYALTY_MEMBER">LOYALTY_MEMBER</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Loyalty Tier</label>
                <select
                  value={loyaltyTier}
                  onChange={(e) => setLoyaltyTier(e.target.value)}
                  disabled={customerType !== 'LOYALTY_MEMBER'}
                  className={`w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                    customerType !== 'LOYALTY_MEMBER' ? 'opacity-50 cursor-not-allowed bg-slate-100' : ''
                  }`}
                >
                  <option value="SILVER">SILVER</option>
                  <option value="GOLD">GOLD</option>
                  <option value="PLATINUM">PLATINUM</option>
                </select>
              </div>
            </div>

            {/* Purchase Details Group */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-3">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <ShoppingBag className="w-3.5 h-3.5 text-indigo-500" />
                Transaction Context
              </span>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Base Price ($) *</label>
                  <div className="relative">
                    <DollarSign className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="number"
                      step="any"
                      required
                      value={basePrice}
                      onChange={(e) =>
                        setBasePrice(e.target.value === '' ? '' : Number(e.target.value))
                      }
                      className="w-full pl-9 pr-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Quantity *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={quantity}
                    onChange={(e) =>
                      setQuantity(e.target.value === '' ? '' : Number(e.target.value))
                    }
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Sales Channel</label>
                <select
                  value={channel}
                  onChange={(e) => setChannel(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="WEB">WEB</option>
                  <option value="MOBILE_APP">MOBILE_APP</option>
                  <option value="CALL_CENTER">CALL_CENTER</option>
                  <option value="AGENT">AGENT</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Purchase Date & Time</label>
                <input
                  type="datetime-local"
                  value={purchaseDate}
                  onChange={(e) => setPurchaseDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-lg shadow-indigo-600/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Zap className="w-4 h-4 fill-current" />
              <span>{loading ? 'Evaluating Rules...' : '⚡ Evaluate Final Price'}</span>
            </button>
          </form>
        </div>

        {/* RIGHT COLUMN: EVALUATION RESULT & EXPLAINABILITY */}
        <div className="lg:col-span-7 space-y-6">
          {!result ? (
            /* EMPTY STATE BEFORE EVALUATION */
            <div className="bg-white p-12 rounded-2xl border border-slate-200/80 shadow-sm text-center space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto shadow-inner">
                <Zap className="w-8 h-8 fill-current" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-slate-900">Ready to Evaluate</h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                  Enter a purchase context on the left and submit to see which rules match, which win conflict resolution, and why others were rejected.
                </p>
              </div>
            </div>
          ) : (
            /* EVALUATION DECISION BREAKDOWN */
            <div className="space-y-6">
              {/* FINAL PRICE PROMINENT CARD */}
              <div className="bg-gradient-to-br from-indigo-900 via-slate-900 to-indigo-950 p-6 rounded-2xl text-white shadow-xl space-y-4 relative overflow-hidden">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold tracking-wider text-indigo-300 uppercase">
                    Final Computed Price
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">Log ID: {result.logId}</span>
                </div>

                <div className="flex items-baseline justify-between border-b border-indigo-800/60 pb-4">
                  <div className="text-4xl sm:text-5xl font-extrabold tracking-tight text-white">
                    ${result.finalPrice.toFixed(2)}
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-emerald-400 font-bold block">
                      Saved ${result.totalDiscount.toFixed(2)}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      Off ${result.basePrice.toFixed(2)} Base
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center text-xs pt-1">
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Base Price</span>
                    <span className="font-bold text-slate-200 text-sm">${result.basePrice.toFixed(2)}</span>
                  </div>
                  <div>
                    <span className="text-emerald-400 block text-[10px] uppercase font-bold">Total Discount</span>
                    <span className="font-bold text-emerald-400 text-sm">-${result.totalDiscount.toFixed(2)}</span>
                  </div>
                  <div>
                    <span className="text-indigo-300 block text-[10px] uppercase font-bold">Final Invoice</span>
                    <span className="font-bold text-indigo-200 text-sm">${result.finalPrice.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              {/* 3 EXPLAINABILITY SECTIONS */}

              {/* SECTION 1: MATCHED RULES */}
              <div className="bg-white rounded-2xl border border-blue-200 shadow-sm overflow-hidden">
                <div className="bg-blue-50 px-5 py-3.5 border-b border-blue-100 flex items-center justify-between">
                  <div className="flex items-center gap-2 font-bold text-blue-900 text-xs">
                    <Tag className="w-4 h-4 text-blue-600" />
                    <span>Matched Rules ({result.matchedRuleIds.length})</span>
                  </div>
                  <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800">
                    Step 1 Filter
                  </span>
                </div>

                <div className="p-5">
                  {result.matchedRuleIds.length === 0 ? (
                    <p className="text-xs text-slate-500 italic">No rules matched the purchase context.</p>
                  ) : (
                    <div className="space-y-2">
                      {result.matchedRuleIds.map((id) => (
                        <div
                          key={id}
                          className="flex items-center justify-between p-2.5 rounded-xl bg-blue-50/40 border border-blue-100 text-xs"
                        >
                          <span className="font-mono font-semibold text-slate-800">Rule ID: {id}</span>
                          <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded font-semibold text-[11px]">
                            Condition Passed
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* SECTION 2: APPLIED WINNING RULES */}
              <div className="bg-white rounded-2xl border border-emerald-200 shadow-sm overflow-hidden">
                <div className="bg-emerald-50 px-5 py-3.5 border-b border-emerald-100 flex items-center justify-between">
                  <div className="flex items-center gap-2 font-bold text-emerald-900 text-xs">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Applied Winning Rules ({result.appliedRulesDetails.length})</span>
                  </div>
                  <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                    Final Invoice Contribution
                  </span>
                </div>

                <div className="p-5">
                  {result.appliedRulesDetails.length === 0 ? (
                    <p className="text-xs text-slate-500 italic">No rules were applied to the final price.</p>
                  ) : (
                    <div className="space-y-3">
                      {result.appliedRulesDetails.map((rule) => (
                        <div
                          key={rule.id}
                          className="p-3.5 rounded-xl bg-emerald-50/50 border border-emerald-200/80 space-y-1.5"
                        >
                          <div className="flex items-center justify-between">
                            <h4 className="font-bold text-slate-900 text-xs sm:text-sm">{rule.name}</h4>
                            <span className="font-extrabold text-emerald-700 text-xs sm:text-sm">
                              -${rule.calculatedDiscount.toFixed(2)}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 text-xs text-slate-600">
                            <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded font-bold text-[10px]">
                              {rule.category}
                            </span>
                            <span className="text-xs">
                              Type:{' '}
                              <strong>
                                {rule.discountType === 'PERCENTAGE'
                                  ? `${rule.discountValue}% Percentage`
                                  : `$${rule.discountValue} Fixed`}
                              </strong>
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* SECTION 3: REJECTED RULES & RATIONALE */}
              <div className="bg-white rounded-2xl border border-amber-200 shadow-sm overflow-hidden">
                <div className="bg-amber-50 px-5 py-3.5 border-b border-amber-100 flex items-center justify-between">
                  <div className="flex items-center gap-2 font-bold text-amber-900 text-xs">
                    <HelpCircle className="w-4 h-4 text-amber-600" />
                    <span>Rejected Rules & Rationale ({result.rejectedRules.length})</span>
                  </div>
                  <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
                    Conflict Resolution Disqualifications
                  </span>
                </div>

                <div className="p-5">
                  {result.rejectedRules.length === 0 ? (
                    <p className="text-xs text-slate-500 italic">No matched rules were rejected.</p>
                  ) : (
                    <div className="space-y-3">
                      {result.rejectedRules.map((rej, idx) => (
                        <div
                          key={idx}
                          className="p-3.5 rounded-xl bg-amber-50/40 border border-amber-200/70 space-y-1 text-xs"
                        >
                          <div className="font-mono font-bold text-slate-800">
                            Rule ID: {rej.ruleId}
                          </div>
                          <div className="p-2 rounded-lg bg-amber-100/60 border border-amber-200 text-amber-900 font-semibold">
                            Reason: {rej.reason}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
