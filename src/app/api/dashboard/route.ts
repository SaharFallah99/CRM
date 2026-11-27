import { prisma } from "@/lib/prisma";
import { ok, guard } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { ApiError } from "@/lib/http";
import { OPEN_STAGES } from "@/lib/constants";
import { JALALI_MONTHS, faDigits, jalaliToDate, shiftJalaliMonth, toJalali } from "@/lib/jalali";

export const runtime = "nodejs";

export async function GET() {
  return guard(async () => {
    const actor = await requireUser();
    if (!can(actor.role, "dashboard:view")) {
      throw new ApiError(403, "داشبورد مدیریت فروش فقط برای مدیران است");
    }

    const now = new Date();
    const j = toJalali(now);

    const monthStart = jalaliToDate(j.jy, j.jm, 1, 0, 0);
    const next = shiftJalaliMonth(j.jy, j.jm, 1);
    const nextStart = jalaliToDate(next.jy, next.jm, 1, 0, 0);
    const prev = shiftJalaliMonth(j.jy, j.jm, -1);
    const prevStart = jalaliToDate(prev.jy, prev.jm, 1, 0, 0);

    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfToday = new Date(startOfToday.getTime() + 24 * 3600 * 1000);

    const monthRange = { gte: monthStart, lt: nextStart };
    const prevRange = { gte: prevStart, lt: monthStart };

    const [
      salesThisMonth,
      salesPrevMonth,
      newCustomers,
      prevNewCustomers,
      leadsThisMonth,
      prevLeads,
      convertedLeads,
      openPipeline,
      stageGroups,
      totalCustomers,
      totalLeads,
      wonTotal,
      lostTotal,
      overdueTasks,
      todayTasks,
      openTasks,
      agents,
      customersByOwner,
      wonByOwner,
      leadsByOwner,
      tasksByOwner,
      recentActivities,
      sourceGroups,
      seriesRanges,
    ] = await Promise.all([
      prisma.customer.aggregate({
        where: { stage: "WON", wonAt: monthRange },
        _sum: { value: true },
        _count: { _all: true },
      }),
      prisma.customer.aggregate({
        where: { stage: "WON", wonAt: prevRange },
        _sum: { value: true },
        _count: { _all: true },
      }),
      prisma.customer.count({ where: { createdAt: monthRange } }),
      prisma.customer.count({ where: { createdAt: prevRange } }),
      prisma.lead.count({ where: { createdAt: monthRange } }),
      prisma.lead.count({ where: { createdAt: prevRange } }),
      prisma.lead.count({ where: { convertedCustomerId: { not: null }, updatedAt: monthRange } }),
      prisma.customer.aggregate({
        where: { stage: { in: OPEN_STAGES } },
        _sum: { value: true },
        _count: { _all: true },
      }),
      prisma.customer.groupBy({
        by: ["stage"],
        _count: { _all: true },
        _sum: { value: true },
      }),
      prisma.customer.count(),
      prisma.lead.count(),
      prisma.customer.count({ where: { stage: "WON" } }),
      prisma.customer.count({ where: { stage: "LOST" } }),
      prisma.task.count({
        where: { dueAt: { lt: now }, status: { in: ["TODO", "IN_PROGRESS"] } },
      }),
      prisma.task.count({ where: { dueAt: { gte: startOfToday, lt: endOfToday } } }),
      prisma.task.count({ where: { status: { in: ["TODO", "IN_PROGRESS"] } } }),
      prisma.user.findMany({
        where: { role: "SALES_AGENT" },
        select: { id: true, name: true, color: true, active: true },
        orderBy: { createdAt: "asc" },
      }),
      prisma.customer.groupBy({ by: ["ownerId"], _count: { _all: true } }),
      prisma.customer.groupBy({
        by: ["ownerId"],
        where: { stage: "WON", wonAt: monthRange },
        _sum: { value: true },
        _count: { _all: true },
      }),
      prisma.lead.groupBy({ by: ["ownerId"], _count: { _all: true } }),
      prisma.task.groupBy({
        by: ["assigneeId"],
        where: { status: { in: ["TODO", "IN_PROGRESS"] } },
        _count: { _all: true },
      }),
      prisma.activity.findMany({
        orderBy: { createdAt: "desc" },
        take: 8,
        include: {
          user: { select: { id: true, name: true, color: true } },
          customer: { select: { id: true, name: true } },
          lead: { select: { id: true, name: true } },
        },
      }),
      prisma.lead.groupBy({ by: ["source"], _count: { _all: true } }),
      Promise.all(
        Array.from({ length: 6 }, (_, i) => {
          const m = shiftJalaliMonth(j.jy, j.jm, -(5 - i));
          const start = jalaliToDate(m.jy, m.jm, 1, 0, 0);
          const n = shiftJalaliMonth(m.jy, m.jm, 1);
          const end = jalaliToDate(n.jy, n.jm, 1, 0, 0);
          return prisma.customer
            .aggregate({
              where: { stage: "WON", wonAt: { gte: start, lt: end } },
              _sum: { value: true },
              _count: { _all: true },
            })
            .then((r) => ({
              jy: m.jy,
              jm: m.jm,
              label: JALALI_MONTHS[m.jm - 1],
              value: r._sum.value ?? 0,
              count: r._count._all,
            }));
        }),
      ),
    ]);

    const stageCounts: Record<string, number> = {};
    const stageValues: Record<string, number> = {};
    for (const g of stageGroups) {
      stageCounts[g.stage] = g._count._all;
      stageValues[g.stage] = g._sum.value ?? 0;
    }

    const customerMap = new Map(customersByOwner.map((x) => [x.ownerId, x._count._all]));
    const wonMap = new Map(wonByOwner.map((x) => [x.ownerId, x]));
    const leadMap = new Map(leadsByOwner.map((x) => [x.ownerId, x._count._all]));
    const taskMap = new Map(tasksByOwner.map((x) => [x.assigneeId, x._count._all]));

    const salesValue = salesThisMonth._sum.value ?? 0;
    const prevSalesValue = salesPrevMonth._sum.value ?? 0;

    return ok({
      month: { jy: j.jy, jm: j.jm, label: `${JALALI_MONTHS[j.jm - 1]} ${faDigits(j.jy)}` },
      kpi: {
        salesValue,
        salesDelta: prevSalesValue ? Math.round(((salesValue - prevSalesValue) / prevSalesValue) * 100) : null,
        salesCount: salesThisMonth._count._all,
        newCustomers,
        newCustomersDelta: prevNewCustomers ? Math.round(((newCustomers - prevNewCustomers) / prevNewCustomers) * 100) : null,
        leadsThisMonth,
        leadsDelta: prevLeads ? Math.round(((leadsThisMonth - prevLeads) / prevLeads) * 100) : null,
        convertedLeads,
        openPipelineValue: openPipeline._sum.value ?? 0,
        openPipelineCount: openPipeline._count._all,
        totalCustomers,
        totalLeads,
        wonTotal,
        lostTotal,
        overdueTasks,
        todayTasks,
        openTasks,
        conversionRate: totalLeads ? Math.round((wonTotal / Math.max(totalLeads, 1)) * 100) : 0,
        avgDeal: wonTotal ? Math.round(((stageValues.WON ?? 0) / wonTotal) * 10) / 10 : 0,
      },
      pipeline: { counts: stageCounts, values: stageValues },
      monthlySeries: seriesRanges,
      topAgents: agents
        .map((a) => ({
          ...a,
          customers: customerMap.get(a.id) ?? 0,
          leads: leadMap.get(a.id) ?? 0,
          openTasks: taskMap.get(a.id) ?? 0,
          wonValue: wonMap.get(a.id)?._sum.value ?? 0,
          wonCount: wonMap.get(a.id)?._count._all ?? 0,
        }))
        .sort((a, b) => b.wonValue - a.wonValue),
      sources: sourceGroups
        .map((s) => ({ source: s.source, count: s._count._all }))
        .sort((a, b) => b.count - a.count),
      recentActivities,
    });
  });
}
