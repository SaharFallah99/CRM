import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ok, guard, ApiError } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { campaignCreateSchema } from "@/lib/validators";

export const runtime = "nodejs";

export async function GET() {
  return guard(async () => {
    const actor = await requireUser();
    if (!can(actor.role, "campaigns:view")) throw new ApiError(403, "دسترسی به کمپین‌ها ندارید");

    const campaigns = await prisma.campaign.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        createdBy: { select: { id: true, name: true, color: true } },
        _count: { select: { messages: true } },
      },
    });

    return ok({ campaigns });
  });
}

export async function POST(req: NextRequest) {
  return guard(async () => {
    const actor = await requireUser();
    if (!can(actor.role, "campaigns:create")) throw new ApiError(403, "اجازه ساخت کمپین ندارید");

    const body = await req.json().catch(() => ({}));
    const data = campaignCreateSchema.parse(body);

    const needEmail = data.channel === "EMAIL";
    const recipients: { recipient: string; recipientName: string }[] = [];

    if (data.audience === "LEADS") {
      const leads = await prisma.lead.findMany({
        where: {
          status: { notIn: ["CONVERTED", "LOST"] },
          ...(needEmail ? { email: { not: null } } : {}),
        },
        select: { name: true, phone: true, email: true },
      });
      for (const l of leads) {
        const value = needEmail ? l.email : l.phone;
        if (value) recipients.push({ recipient: value, recipientName: l.name });
      }
    } else {
      const customers = await prisma.customer.findMany({
        where: data.audience === "SELECTED" ? { id: { in: data.recipientIds || [] } } : {},
        select: { name: true, phone: true, email: true },
      });
      for (const c of customers) {
        const value = needEmail ? c.email : c.phone;
        if (value) recipients.push({ recipient: value, recipientName: c.name });
      }
    }

    const seen = new Set<string>();
    const unique = recipients.filter((r) => {
      const key = r.recipient.trim().toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    if (unique.length === 0) {
      throw new ApiError(400, "هیچ مخاطبی با اطلاعات تماس لازم برای این کانال پیدا نشد");
    }

    const campaign = await prisma.campaign.create({
      data: {
        name: data.name,
        channel: data.channel,
        subject: data.subject ?? null,
        body: data.body,
        audience: data.audience,
        status: "DRAFT",
        totalCount: unique.length,
        createdById: actor.id,
        messages: {
          create: unique.map((r) => ({
            recipient: r.recipient,
            recipientName: r.recipientName,
          })),
        },
      },
      include: {
        createdBy: { select: { id: true, name: true, color: true } },
        _count: { select: { messages: true } },
      },
    });

    return ok({ campaign }, 201);
  });
}
