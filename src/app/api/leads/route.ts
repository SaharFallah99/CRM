import { NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { ok, guard, ApiError } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { can, isScoped, scopeWhere } from "@/lib/rbac";
import { leadCreateSchema } from "@/lib/validators";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  return guard(async () => {
    const actor = await requireUser();
    if (!can(actor.role, "leads:view")) throw new ApiError(403, "دسترسی به لیدها ندارید");

    const sp = req.nextUrl.searchParams;
    const q = sp.get("q")?.trim();
    const status = sp.get("status");
    const source = sp.get("source");
    const ownerFilter = sp.get("ownerId");
    const page = Math.max(1, Number(sp.get("page") || 1));
    const pageSize = Math.min(100, Math.max(5, Number(sp.get("pageSize") || 20)));

    const base: Prisma.LeadWhereInput = { ...scopeWhere(actor) };
    const where: Prisma.LeadWhereInput = { ...base };

    if (q) {
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { company: { contains: q, mode: "insensitive" } },
        { phone: { contains: q } },
        { email: { contains: q, mode: "insensitive" } },
      ];
    }
    if (status && status !== "ALL") where.status = status;
    if (source && source !== "ALL") where.source = source;
    if (ownerFilter && ownerFilter !== "ALL" && !isScoped(actor.role)) {
      where.ownerId = ownerFilter === "unassigned" ? null : ownerFilter;
    }

    const [items, total, statusGroups, sourceGroups] = await Promise.all([
      prisma.lead.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { owner: { select: { id: true, name: true, color: true } } },
      }),
      prisma.lead.count({ where }),
      prisma.lead.groupBy({ by: ["status"], where: base, _count: { _all: true } }),
      prisma.lead.groupBy({ by: ["source"], where: base, _count: { _all: true } }),
    ]);

    const statusCounts: Record<string, number> = {};
    statusGroups.forEach((g) => (statusCounts[g.status] = g._count._all));
    const sourceCounts: Record<string, number> = {};
    sourceGroups.forEach((g) => (sourceCounts[g.source] = g._count._all));

    return ok({ items, total, page, pageSize, statusCounts, sourceCounts });
  });
}

export async function POST(req: NextRequest) {
  return guard(async () => {
    const actor = await requireUser();
    if (!can(actor.role, "leads:create")) throw new ApiError(403, "اجازه افزودن لید ندارید");

    const body = await req.json().catch(() => ({}));
    const data = leadCreateSchema.parse(body);

    let ownerId = data.ownerId || null;
    if (isScoped(actor.role)) ownerId = actor.id;

    if (ownerId) {
      const owner = await prisma.user.findUnique({ where: { id: ownerId }, select: { active: true } });
      if (!owner || !owner.active) throw new ApiError(400, "کارشناس انتخابی معتبر نیست");
    }

    const lead = await prisma.lead.create({
      data: {
        name: data.name,
        company: data.company ?? null,
        phone: data.phone,
        email: data.email ?? null,
        city: data.city ?? null,
        source: data.source,
        status: data.status,
        score: data.score,
        notes: data.notes ?? null,
        ownerId,
      },
      include: { owner: { select: { id: true, name: true, color: true } } },
    });

    await prisma.activity.create({
      data: {
        type: "SYSTEM",
        body: `لید «${lead.name}» از منبع ثبت شد`,
        userId: actor.id,
        leadId: lead.id,
      },
    });

    return ok({ lead }, 201);
  });
}
