export type UserLite = {
  id: string;
  name: string;
  color: string;
  role?: string;
  phone?: string;
  email?: string | null;
};

export type Customer = {
  id: string;
  name: string;
  company: string | null;
  phone: string;
  email: string | null;
  city: string | null;
  source: string | null;
  stage: string;
  value: number;
  notes: string | null;
  ownerId: string | null;
  lastContactAt: string | null;
  wonAt: string | null;
  createdAt: string;
  updatedAt: string;
  owner?: UserLite | null;
};

export type Lead = {
  id: string;
  name: string;
  company: string | null;
  phone: string;
  email: string | null;
  city: string | null;
  source: string;
  status: string;
  score: number;
  notes: string | null;
  ownerId: string | null;
  convertedCustomerId: string | null;
  createdAt: string;
  updatedAt: string;
  owner?: UserLite | null;
};

export type Activity = {
  id: string;
  type: string;
  body: string;
  createdAt: string;
  customerId: string | null;
  leadId: string | null;
  user: UserLite;
};

export type Task = {
  id: string;
  title: string;
  description: string | null;
  type: string;
  priority: string;
  status: string;
  dueAt: string;
  assigneeId: string;
  creatorId: string;
  customerId: string | null;
  leadId: string | null;
  createdAt: string;
  completedAt: string | null;
  assignee?: UserLite;
  creator?: { id: string; name: string };
  customer?: { id: string; name: string } | null;
  lead?: { id: string; name: string } | null;
};

export type Campaign = {
  id: string;
  name: string;
  channel: "SMS" | "EMAIL";
  subject: string | null;
  body: string;
  audience: string;
  status: string;
  totalCount: number;
  sentCount: number;
  failedCount: number;
  createdAt: string;
  startedAt: string | null;
  finishedAt: string | null;
  createdBy?: UserLite;
  _count?: { messages: number };
};

export type CampaignMessage = {
  id: string;
  recipient: string;
  recipientName: string | null;
  status: string;
  error: string | null;
  sentAt: string | null;
  createdAt: string;
};

export type TeamUser = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  role: string;
  color: string;
  active: boolean;
  createdAt: string;
  stats?: {
    customers: number;
    leads: number;
    openTasks: number;
    wonCount: number;
    wonValue: number;
  };
};

export type SessionUser = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  role: "ADMIN" | "SALES_MANAGER" | "SALES_AGENT";
  color: string;
};

export type DashboardData = {
  month: { jy: number; jm: number; label: string };
  kpi: {
    salesValue: number;
    salesDelta: number | null;
    salesCount: number;
    newCustomers: number;
    newCustomersDelta: number | null;
    leadsThisMonth: number;
    leadsDelta: number | null;
    convertedLeads: number;
    openPipelineValue: number;
    openPipelineCount: number;
    totalCustomers: number;
    totalLeads: number;
    wonTotal: number;
    lostTotal: number;
    overdueTasks: number;
    todayTasks: number;
    openTasks: number;
    conversionRate: number;
    avgDeal: number;
  };
  pipeline: { counts: Record<string, number>; values: Record<string, number> };
  monthlySeries: { jy: number; jm: number; label: string; value: number; count: number }[];
  topAgents: {
    id: string;
    name: string;
    color: string;
    active: boolean;
    customers: number;
    leads: number;
    openTasks: number;
    wonValue: number;
    wonCount: number;
  }[];
  sources: { source: string; count: number }[];
  recentActivities: (Activity & { customer?: { id: string; name: string } | null; lead?: { id: string; name: string } | null })[];
};
