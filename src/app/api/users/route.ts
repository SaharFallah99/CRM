import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { ok, guard, ApiError } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { can, canManageUser } from "@/lib/rbac";
import { userCreateSchema } from "@/lib/validators";

export const runtime = "nodejs";

const COLORS = ["#6366f1", "#0ea5e9", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#14b8a6"];

export async function GET(req: NextRequest) {
  return guard(async () => {
    const actor = await requireUser();
    const withStats = req.nextUrl.searchParams.get("stats") === "1";

    if (withStats && !can(actor.role, "users:view")) {
      throw new ApiError(403, "شما به گزارش عملکرد کارشناسان دسترسی ندارید");
    }

    const users = await prisma.user.findMany({
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        name: true,
        phone: true,
        email: true,
        role: true,
        color: true,
        active: true,
        createdAt: true,
      },
    });

    if (!withStats) return ok({ users });

    const [byOwner, byLeadOwner, openTasks, wonValues] = await Promise.all([
      prisma.customer.groupBy({ by: ["ownerId"], _count: { _all: true } }),
      prisma.lead.groupBy({ by: ["ownerId"], _count: { _all: true } }),
      prisma.task.groupBy({
        by: ["assigneeId"],
        where: { status: { in: ["TODO", "IN_PROGRESS"] } },
        _count: { _all: true },
      }),
      prisma.customer.groupBy({
        by: ["ownerId"],
        where: { stage: "WON" },
        _sum: { value: true },
        _count: { _all: true },
      }),
    ]);

    const customersMap = new Map(byOwner.map((x) => [x.ownerId, x]));
    const leadsMap = new Map(byLeadOwner.map((x) => [x.ownerId, x]));
    const tasksMap = new Map(openTasks.map((x) => [x.assigneeId, x]));
    const wonMap = new Map(wonValues.map((x) => [x.ownerId, x]));

    return ok({
      users: users.map((u) => ({
        ...u,
        stats: {
          customers: customersMap.get(u.id)?._count._all ?? 0,
          leads: leadsMap.get(u.id)?._count._all ?? 0,
          openTasks: tasksMap.get(u.id)?._count._all ?? 0,
          wonCount: wonMap.get(u.id)?._count._all ?? 0,
          wonValue: wonMap.get(u.id)?._sum.value ?? 0,
        },
      })),
    });
  });
}

export async function POST(req: NextRequest) {
  return guard(async () => {
    const actor = await requireUser();
    if (!can(actor.role, "users:manage")) throw new ApiError(403, "شما اجازه ساخت کاربر را ندارید");

    const body = await req.json().catch(() => ({}));
    const data = userCreateSchema.parse(body);

    if (!canManageUser(actor.role, data.role)) {
      throw new ApiError(403, "شما فقط می‌توانید کارشناس فروش ایجاد کنید");
    }

    const exists = await prisma.user.findFirst({
      where: { OR: [{ phone: data.phone }, ...(data.email ? [{ email: data.email }] : [])] },
      select: { id: true },
    });
    if (exists) throw new ApiError(409, "کاربری با این شماره یا ایمیل قبلاً ثبت شده است");

    const passwordHash = await bcrypt.hash(data.password || "123456", 10);

    const user = await prisma.user.create({
      data: {
        name: data.name,
        phone: data.phone,
        email: data.email || null,
        role: data.role,
        passwordHash,
        color: data.color || COLORS[Math.floor(Math.random() * COLORS.length)],
      },
      select: {
        id: true,
        name: true,
        phone: true,
        email: true,
        role: true,
        color: true,
        active: true,
        createdAt: true,
      },
    });

    return ok({ user, temporaryPassword: data.password ? undefined : "123456" }, 201);
  });
}
