import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ok, guard, ApiError } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { can, isScoped } from "@/lib/rbac";
import { leadConvertSchema } from "@/lib/validators";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, ctx: Ctx) {
  return guard(async () => {
    const actor = await requireUser();
    if (!can(actor.role, "leads:convert")) throw new ApiError(403, "اجازه تبدیل لید ندارید");
    const { id } = await ctx.params;

    const lead = await prisma.lead.findUnique({ where: { id } });
    if (!lead) throw new ApiError(404, "لید یافت نشد");
    if (isScoped(actor.role) && lead.ownerId !== actor.id) {
      throw new ApiError(403, "این لید به کارشناس دیگری تخصیص یافته است");
    }
    if (lead.status === "CONVERTED" || lead.convertedCustomerId) {
      throw new ApiError(400, "این لید قبلاً به مشتری تبدیل شده است");
    }

    const body = await req.json().catch(() => ({}));
    const data = leadConvertSchema.parse(body);

    let ownerId = data.ownerId || lead.ownerId || actor.id;
    if (isScoped(actor.role)) ownerId = actor.id;

    const result = await prisma.$transaction(async (tx) => {
      const customer = await tx.customer.create({
        data: {
          name: lead.name,
          company: lead.company,
          phone: lead.phone,
          email: lead.email,
          city: lead.city,
          source: lead.source,
          stage: data.stage,
          value: data.value,
          notes: lead.notes,
          ownerId,
          lastContactAt: new Date(),
          wonAt: data.stage === "WON" ? new Date() : null,
        },
        include: { owner: { select: { id: true, name: true, color: true } } },
      });

      const updatedLead = await tx.lead.update({
        where: { id },
        data: { status: "CONVERTED", convertedCustomerId: customer.id },
      });

      await tx.activity.create({
        data: {
          type: "SYSTEM",
          body: `لید به مشتری «${customer.name}» تبدیل شد`,
          userId: actor.id,
          leadId: id,
          customerId: customer.id,
        },
      });

      return { customer, lead: updatedLead };
    });

    return ok(result, 201);
  });
}
