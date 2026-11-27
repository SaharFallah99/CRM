import { NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { ok, guard, ApiError } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { can, isScoped, scopeWhere } from "@/lib/rbac";
import { customerCreateSchema } from "@/lib/validators";
import { STAGE_MAP } from "@/lib/constants";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  return guard(async () => {
    const actor = await requireUser();
    if (!can(actor.role, "customers:view")) throw new ApiError(403, "دسترسی به مشتریان ندارید");

    const sp = req.nextUrl.searchParams;
    const q = sp.get("q")?.trim();
    const stage = sp.get("stage");
    const ownerFilter = sp.get("ownerId");
    const page = Math.max(1, Number(sp.get("page") || 1));
    const pageSize = Math.min(100, Math.max(5, Number(sp.get("pageSize") || 20)));
    const sort = sp.get("sort") || "newest";

    const base: Prisma.CustomerWhereInput = { ...scopeWhere(actor) };

    const where: Prisma.CustomerWhereInput = { ...base };
    if (q) {
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { company: { contains: q, mode: "insensitive" } },
        { phone: { contains: q } },
        { email: { contains: q, mode: "insensitive" } },
      ];
    }
    if (stage && stage !== "ALL") where.stage = stage;
    if (ownerFilter && ownerFilter !== "ALL" && !isScoped(actor.role)) {
      where.ownerId = ownerFilter === "unassigned" ? null : ownerFilter;
    }

    const orderBy: Prisma.CustomerOrderByWithRelationInput =
      sort === "value" ? { value: "desc" } : sort === "name" ? { name: "asc" } : { createdAt: "desc" };

    const [items, total, stageGroups, valueSum] = await Promise.all([
      prisma.customer.findMany({
        where,
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { owner: { select: { id: true, name: true, color: true } } },
      }),
      prisma.customer.count({ where }),
      prisma.customer.groupBy({ by: ["stage"], where: base, _count: { _all: true }, _sum: { value: true } }),
      prisma.customer.aggregate({ where: base, _sum: { value: true } }),
    ]);

    const stageCounts: Record<string, number> = {};
    const stageValues: Record<string, number> = {};
    for (const g of stageGroups) {
      stageCounts[g.stage] = g._count._all;
      stageValues[g.stage] = g._sum.value ?? 0;
    }

    return ok({
      items,
      total,
      page,
      pageSize,
      stageCounts,
      stageValues,
      totalValue: valueSum._sum.value ?? 0,
      stages: Object.keys(STAGE_MAP),
    });
  });
}

export async function POST(req: NextRequest) {
  return guard(async () => {
    const actor = await requireUser();
    if (!can(actor.role, "customers:create")) throw new ApiError(403, "اجازه افزودن مشتری ندارید");

    const body = await req.json().catch(() => ({}));
    const data = customerCreateSchema.parse(body);

    let ownerId = data.ownerId || null;
    if (isScoped(actor.role)) ownerId = actor.id;

    if (ownerId) {
      const owner = await prisma.user.findUnique({ where: { id: ownerId }, select: { id: true, active: true } });
      if (!owner || !owner.active) throw new ApiError(400, "کارشناس انتخابی معتبر نیست");
    }

    const customer = await prisma.customer.create({
      data: {
        name: data.name,
        company: data.company ?? null,
        phone: data.phone,
        email: data.email ?? null,
        city: data.city ?? null,
        source: data.source,
        stage: data.stage,
        value: data.value,
        notes: data.notes ?? null,
        ownerId,
      },
      include: { owner: { select: { id: true, name: true, color: true } } },
    });

    await prisma.activity.create({
      data: {
        type: "SYSTEM",
        body: `مشتری «${customer.name}» ایجاد شد`,
        userId: actor.id,
        customerId: customer.id,
      },
    });

    return ok({ customer }, 201);
  });
}
