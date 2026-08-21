import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { CreateRuleSchema } from '@/lib/validations';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const rules = await prisma.rule.findMany({
      orderBy: [{ category: 'asc' }, { priority: 'desc' }, { createdAt: 'desc' }],
    });
    return NextResponse.json(rules, { status: 200 });
  } catch (error: any) {
    return NextResponse.json(
      { error: 'Failed to fetch rules', details: error.message },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parseResult = CreateRuleSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        {
          error: 'Validation failed',
          issues: parseResult.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const data = parseResult.data;

    const rule = await prisma.rule.create({
      data: {
        name: data.name,
        category: data.category,
        conditions: data.conditions as any,
        discountType: data.discountType,
        discountValue: data.discountValue,
        priority: data.priority,
        stackable: data.stackable,
        active: data.active,
        startDate: data.startDate ? new Date(data.startDate) : null,
        endDate: data.endDate ? new Date(data.endDate) : null,
      },
    });

    return NextResponse.json(rule, { status: 201 });
  } catch (error: any) {
    return NextResponse.json(
      { error: 'Failed to create rule', details: error.message },
      { status: 500 }
    );
  }
}
