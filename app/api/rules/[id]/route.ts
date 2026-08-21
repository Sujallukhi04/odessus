import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { UpdateRuleSchema } from '@/lib/validations';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const rule = await prisma.rule.findUnique({
      where: { id: params.id },
    });

    if (!rule) {
      return NextResponse.json({ error: 'Rule not found' }, { status: 404 });
    }

    return NextResponse.json(rule, { status: 200 });
  } catch (error: any) {
    return NextResponse.json(
      { error: 'Failed to fetch rule', details: error.message },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const parseResult = UpdateRuleSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        {
          error: 'Validation failed',
          issues: parseResult.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const existing = await prisma.rule.findUnique({ where: { id: params.id } });
    if (!existing) {
      return NextResponse.json({ error: 'Rule not found' }, { status: 404 });
    }

    const data = parseResult.data;
    const updateData: any = { ...data };

    if (data.startDate !== undefined) {
      updateData.startDate = data.startDate ? new Date(data.startDate) : null;
    }
    if (data.endDate !== undefined) {
      updateData.endDate = data.endDate ? new Date(data.endDate) : null;
    }

    const updatedRule = await prisma.rule.update({
      where: { id: params.id },
      data: updateData,
    });

    return NextResponse.json(updatedRule, { status: 200 });
  } catch (error: any) {
    return NextResponse.json(
      { error: 'Failed to update rule', details: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const existing = await prisma.rule.findUnique({ where: { id: params.id } });
    if (!existing) {
      return NextResponse.json({ error: 'Rule not found' }, { status: 404 });
    }

    const { searchParams } = new URL(request.url);
    const force = searchParams.get('force') === 'true';

    if (force) {
      await prisma.rule.delete({ where: { id: params.id } });
      return NextResponse.json(
        { message: 'Rule permanently deleted', id: params.id },
        { status: 200 }
      );
    }

    // Soft delete / deactivate by default
    const deactivatedRule = await prisma.rule.update({
      where: { id: params.id },
      data: { active: false },
    });

    return NextResponse.json(
      { message: 'Rule deactivated', rule: deactivatedRule },
      { status: 200 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { error: 'Failed to delete/deactivate rule', details: error.message },
      { status: 500 }
    );
  }
}
