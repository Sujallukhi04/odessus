import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { EvaluateRequestSchema } from '@/lib/validations';
import { evaluatePurchase, Rule } from '@/lib/rule-engine/evaluate';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parseResult = EvaluateRequestSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        {
          error: 'Validation failed',
          issues: parseResult.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { basePrice, context } = parseResult.data;

    // Fetch active rules from database
    const dbRules = await prisma.rule.findMany({
      where: { active: true },
    });

    // Format Prisma rules for rule-engine evaluator
    const rules: Rule[] = dbRules.map((r) => ({
      id: r.id,
      name: r.name,
      category: r.category as any,
      conditions: r.conditions,
      discountType: r.discountType as any,
      discountValue: r.discountValue,
      priority: r.priority,
      stackable: r.stackable,
      active: r.active,
      startDate: r.startDate,
      endDate: r.endDate,
    }));

    // Evaluate purchase using pure Rule Engine
    const evalResult = evaluatePurchase(context, rules, basePrice);

    // Persist EvaluationLog record
    const log = await prisma.evaluationLog.create({
      data: {
        context: context as any,
        basePrice: basePrice,
        matchedRuleIds: evalResult.matchedRuleIds as any,
        appliedRuleIds: evalResult.appliedRuleIds as any,
        rejectedRules: evalResult.rejectedRules as any,
        totalDiscount: evalResult.totalDiscount,
        finalPrice: evalResult.finalPrice,
      },
    });

    return NextResponse.json(
      {
        logId: log.id,
        basePrice,
        totalDiscount: evalResult.totalDiscount,
        finalPrice: evalResult.finalPrice,
        matchedRuleIds: evalResult.matchedRuleIds,
        appliedRuleIds: evalResult.appliedRuleIds,
        appliedRulesDetails: evalResult.appliedRulesDetails || [],
        rejectedRules: evalResult.rejectedRules,
        timestamp: log.createdAt,
      },
      { status: 200 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { error: 'Evaluation failed', details: error.message },
      { status: 500 }
    );
  }
}
