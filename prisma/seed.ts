import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const now = new Date();
const daysAgo = (n: number, hour = 10, minute = 0) => {
  const d = new Date(now);
  d.setDate(d.getDate() - n);
  d.setHours(hour, minute, 0, 0);
  return d;
};
const daysAhead = (n: number, hour = 10, minute = 0) => daysAgo(-n, hour, minute);

async function main() {
  console.log("🌱 seeding Rahbar CRM ...");

  await prisma.message.deleteMany();
  await prisma.campaign.deleteMany();
  await prisma.activity.deleteMany();
  await prisma.task.deleteMany();
  await prisma.lead.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash("123456", 10);

  const admin = await prisma.user.create({
    data: {
      name: "علی رضایی",
      phone: "09120000001",
      email: "admin@rahbar.ir",
      role: "ADMIN",
      color: "#ef4444",
      passwordHash,
    },
  });

  const manager = await prisma.user.create({
    data: {
      name: "سارا محمدی",
      phone: "09120000002",
      email: "manager@rahbar.ir",
      role: "SALES_MANAGER",
      color: "#6366f1",
      passwordHash,
    },
  });

  const agent1 = await prisma.user.create({
    data: {
      name: "محمد کریمی",
      phone: "09120000003",
      email: "mohammad@rahbar.ir",
      role: "SALES_AGENT",
      color: "#0ea5e9",
      passwordHash,
    },
  });

  const agent2 = await prisma.user.create({
    data: {
      name: "نگار احمدی",
      phone: "09120000004",
      email: "negar@rahbar.ir",
      role: "SALES_AGENT",
      color: "#10b981",
      passwordHash,
    },
  });

  const agent3 = await prisma.user.create({
    data: {
      name: "رضا موسوی",
      phone: "09120000005",
      email: "reza@rahbar.ir",
      role: "SALES_AGENT",
      color: "#f59e0b",
      passwordHash,
    },
  });

  const customerSeed = [
    {
      name: "امیرحسین توکلی",
      company: "صنایع غذایی گلستان",
      phone: "02144556677",
      email: "tavakoli@golestan.co",
      city: "تهران",
      stage: "SENT_TO_PRODUCTION",
      value: 480_000_000,
      ownerId: agent1.id,
      source: "REFERRAL",
      created: 12,
      note: "قرارداد اولیه امضا شده و منتظر برنامه تولید است.",
    },
    {
      name: "مریم صادقی",
      company: "پتروشیمی آریا",
      phone: "02188776655",
      email: "sadeghi@aria-petro.ir",
      city: "تهران",
      stage: "INVOICE_APPROVED",
      value: 720_000_000,
      ownerId: agent2.id,
      source: "WEBSITE",
      created: 25,
      note: "فاکتور تایید مالی شده، منتظر زمان‌بندی ارسال.",
    },
    {
      name: "حسین نوری",
      company: "فروشگاه زنجیره‌ای افق",
      phone: "03132224455",
      email: "nouri@ofogh.ir",
      city: "اصفهان",
      stage: "FOLLOW_UP",
      value: 150_000_000,
      ownerId: agent1.id,
      source: "EXHIBITION",
      created: 5,
      note: "نیاز به نمونه محصول و پیش‌فاکتور اصلاح‌شده دارد.",
    },
    {
      name: "فرهاد عبدی",
      company: "ساختمانی پارس‌بنا",
      phone: "02166554433",
      email: "abdi@parsbana.com",
      city: "تهران",
      stage: "INITIAL_NEGOTIATION",
      value: 900_000_000,
      ownerId: agent3.id,
      source: "COLD_CALL",
      created: 3,
      note: "پروژه بزرگ مسکونی؛ جلسه حضوری هفته آینده.",
    },
    {
      name: "شیرین کاظمی",
      company: "داروسازی سلامت",
      phone: "02144332211",
      email: "k.kazemi@salama-pharma.ir",
      city: "تهران",
      stage: "WON",
      value: 610_000_000,
      ownerId: agent2.id,
      source: "REFERRAL",
      created: 40,
      wonAt: 2,
      note: "قرارداد سالانه بسته شد. مشتری وفادار.",
    },
    {
      name: "بابک شریفی",
      company: "لوازم خانگی نوین",
      phone: "02155667788",
      email: "sharifi@novin-app.ir",
      city: "تهران",
      stage: "WON",
      value: 380_000_000,
      ownerId: agent1.id,
      source: "GOOGLE_ADS",
      created: 55,
      wonAt: 4,
      note: "سفارش دوم ثبت شد.",
    },
    {
      name: "سینا مرادی",
      company: "هلدینگ داده‌پرداز",
      phone: "02191001100",
      email: "moradi@datapardaz.ir",
      city: "تهران",
      stage: "INVOICE_SENT",
      value: 260_000_000,
      ownerId: agent3.id,
      source: "WEBSITE",
      created: 9,
      note: "فاکتور ارسال شد؛ پیگیری تایید مالی.",
    },
    {
      name: "زهرا فتحی",
      company: "چاپ و بسته‌بندی رنگین",
      phone: "03133445566",
      email: "fathi@rangin-print.ir",
      city: "اصفهان",
      stage: "FOLLOW_UP",
      value: 95_000_000,
      ownerId: agent2.id,
      source: "INSTAGRAM",
      created: 14,
      note: "مشکل بودجه دارد؛ پیشنهاد پلکانی ارسال شد.",
    },
    {
      name: "کاوه رستمی",
      company: "تجهیزات پزشکی امید",
      phone: "05137654321",
      email: "rostami@omidmed.ir",
      city: "مشهد",
      stage: "SENT_TO_PRODUCTION",
      value: 540_000_000,
      ownerId: agent1.id,
      source: "EXHIBITION",
      created: 30,
      note: "تولید نمونه اولیه آغاز شده است.",
    },
    {
      name: "سحر یوسفی",
      company: "پوشاک آرتین",
      phone: "02177889900",
      email: "yousefi@artinwear.ir",
      city: "تهران",
      stage: "INITIAL_NEGOTIATION",
      value: 75_000_000,
      ownerId: agent3.id,
      source: "INSTAGRAM",
      created: 2,
      note: "درخواست کاتالوگ و لیست قیمت.",
    },
    {
      name: "مهدی زمانی",
      company: "قطعات خودرو البرز",
      phone: "02644556600",
      email: "zamani@alborzauto.ir",
      city: "کرج",
      stage: "INVOICE_APPROVED",
      value: 830_000_000,
      ownerId: agent2.id,
      source: "REFERRAL",
      created: 22,
      note: "تایید فاکتور انجام شد؛ ارسال مرحله اول هفته آینده.",
    },
    {
      name: "آرش نیک‌پور",
      company: "چوب و مبلمان جنگل",
      phone: "01333445577",
      email: "nikpour@jangalwood.ir",
      city: "رشت",
      stage: "LOST",
      value: 120_000_000,
      ownerId: agent1.id,
      source: "COLD_CALL",
      created: 60,
      note: "قیمت رقیب پایین‌تر بود.",
    },
    {
      name: "الهام قاسمی",
      company: "لبنیات دشت سبز",
      phone: "03155566677",
      email: "ghasemi@dashtesabz.ir",
      city: "اصفهان",
      stage: "WON",
      value: 290_000_000,
      ownerId: agent3.id,
      source: "WEBSITE",
      created: 70,
      wonAt: 35,
      note: "مشتری تکرارخرید.",
    },
    {
      name: "پریسا اکبری",
      company: "آرایشی بهداشتی نیلوفر",
      phone: "02122113344",
      email: "akbari@niloofar.ir",
      city: "تهران",
      stage: "FOLLOW_UP",
      value: 180_000_000,
      ownerId: agent1.id,
      source: "GOOGLE_ADS",
      created: 7,
      note: "جلسه دمو برگزار شد؛ منتظر بازخورد مدیرعامل.",
    },
    {
      name: "بهروز جعفری",
      company: "کاشی و سرامیک هنر",
      phone: "03133778899",
      email: "jafari@honar-tile.ir",
      city: "اصفهان",
      stage: "INVOICE_SENT",
      value: 450_000_000,
      ownerId: agent2.id,
      source: "EXHIBITION",
      created: 11,
      note: "فاکتور با تخفیف ۵٪ ارسال شد.",
    },
    {
      name: "نازنین رحیمی",
      company: "تجهیزات اداری دفترکار",
      phone: "02144335566",
      email: "rahimi@daftarkar.ir",
      city: "تهران",
      stage: "INITIAL_NEGOTIATION",
      value: 60_000_000,
      ownerId: agent3.id,
      source: "TELEGRAM",
      created: 1,
      note: "تماس اولیه انجام شد.",
    },
    {
      name: "علیرضا بهرامی",
      company: "صنایع فلزی سپاهان",
      phone: "03133112233",
      email: "bahrami@sepahan-metal.ir",
      city: "اصفهان",
      stage: "WON",
      value: 950_000_000,
      ownerId: agent2.id,
      source: "REFERRAL",
      created: 90,
      wonAt: 62,
      note: "بزرگ‌ترین قرارداد فصل.",
    },
    {
      name: "غزل کریمی",
      company: "نوشیدنی بهار",
      phone: "02166778899",
      email: "karimi@bahar-drink.ir",
      city: "تهران",
      stage: "WON",
      value: 210_000_000,
      ownerId: agent1.id,
      source: "WEBSITE",
      created: 100,
      wonAt: 95,
      note: "قرارداد نگهداری سالانه.",
    },
    {
      name: "یاسر احمدی",
      company: "فناوری سبز",
      phone: "02188009900",
      email: "ahmadi@green-tech.ir",
      city: "تهران",
      stage: "LOST",
      value: 80_000_000,
      ownerId: agent3.id,
      source: "INSTAGRAM",
      created: 45,
      note: "بودجه پروژه لغو شد.",
    },
    {
      name: "شیما قربانی",
      company: "مسکن آباد",
      phone: "02177001122",
      email: "ghorbani@abad-home.ir",
      city: "تهران",
      stage: "FOLLOW_UP",
      value: 340_000_000,
      ownerId: agent2.id,
      source: "COLD_CALL",
      created: 4,
      note: "درخواست قرارداد نمونه و شرایط پرداخت.",
    },
  ];

  const customers: Record<string, { id: string }> = {};
  for (const c of customerSeed) {
    const created = daysAgo(c.created, 9, 30);
    const customer = await prisma.customer.create({
      data: {
        name: c.name,
        company: c.company,
        phone: c.phone,
        email: c.email,
        city: c.city,
        stage: c.stage,
        value: c.value,
        ownerId: c.ownerId,
        source: c.source,
        notes: c.note,
        createdAt: created,
        updatedAt: daysAgo(Math.max(0, c.created - 2), 11, 0),
        lastContactAt: daysAgo(Math.max(0, c.created - 1), 14, 0),
        wonAt: c.wonAt !== undefined ? daysAgo(c.wonAt, 16, 0) : null,
      },
    });
    customers[c.company] = customer;
  }

  const leadSeed = [
    { name: "نیما اسدی", company: "آریوس تجارت", phone: "09121112233", email: "asadi@arius.ir", source: "WEBSITE", status: "NEW", score: 70, ownerId: agent1.id, days: 1, city: "تهران" },
    { name: "مینا کمالی", company: "کمالی استایل", phone: "09122223344", email: "kamali@style.ir", source: "INSTAGRAM", status: "CONTACTED", score: 40, ownerId: agent2.id, days: 2, city: "تهران" },
    { name: "سعید رضایی", company: "رضایی پلاست", phone: "09123334455", email: "rezaei@plastic.ir", source: "REFERRAL", status: "QUALIFIED", score: 85, ownerId: agent1.id, days: 3, city: "کرج" },
    { name: "لیلا شمس", company: "شمس‌کالا", phone: "09124445566", email: "shams@shamskala.ir", source: "EXHIBITION", status: "NEW", score: 60, ownerId: agent3.id, days: 4, city: "تهران" },
    { name: "بهنام کاظمی", company: "کاظمی صنعت", phone: "09125556677", email: "kazemi@sanat.ir", source: "COLD_CALL", status: "CONTACTED", score: 30, ownerId: agent2.id, days: 5, city: "قم" },
    { name: "نرگس عزیزی", company: "عزیزی هوم", phone: "09126667788", email: "azizi@home.ir", source: "GOOGLE_ADS", status: "NEW", score: 55, ownerId: agent1.id, days: 6, city: "تهران" },
    { name: "کیوان مرادی", company: "مرادی دیجیتال", phone: "09127778899", email: "moradi@digital.ir", source: "TELEGRAM", status: "LOST", score: 15, ownerId: agent3.id, days: 8, city: "شیراز" },
    { name: "الهام صفری", company: "صفری فود", phone: "09128889900", email: "safari@food.ir", source: "WEBSITE", status: "QUALIFIED", score: 80, ownerId: agent2.id, days: 9, city: "مشهد" },
    { name: "رامین تقوی", company: "تقوی تک", phone: "09129990011", email: "taghavi@tech.ir", source: "INSTAGRAM", status: "NEW", score: 45, ownerId: agent1.id, days: 10, city: "تبریز" },
    { name: "آرمین زارع", company: "زارع مارکت", phone: "09120001122", email: "zare@market.ir", source: "EXHIBITION", status: "CONTACTED", score: 65, ownerId: agent1.id, days: 13, city: "اصفهان" },
    { name: "سمانه حیدری", company: "حیدری زیبایی", phone: "09120112233", email: "heydari@beauty.ir", source: "WEBSITE", status: "NEW", score: 50, ownerId: agent2.id, days: 14, city: "تهران" },
    { name: "پویا رستگار", company: "رستگار خودرو", phone: "09120223344", email: "rostegar@auto.ir", source: "COLD_CALL", status: "LOST", score: 10, ownerId: agent1.id, days: 16, city: "کرج" },
    { name: "مهسا فراهانی", company: "فراهانی لباس", phone: "09120334455", email: "farahani@wear.ir", source: "GOOGLE_ADS", status: "QUALIFIED", score: 75, ownerId: agent3.id, days: 18, city: "تهران" },
    { name: "عرفان نیک‌نام", company: "نیک‌نام چوب", phone: "09120445566", email: "niknam@wood.ir", source: "OTHER", status: "NEW", score: 35, ownerId: agent2.id, days: 20, city: "رشت" },
    { name: "تینا سلطانی", company: "سلطانی گالری", phone: "09120556677", email: "soltani@gallery.ir", source: "INSTAGRAM", status: "CONTACTED", score: 60, ownerId: agent3.id, days: 22, city: "تهران" },
    { name: "شادی امینی", company: "امینی کافه", phone: "09120667788", email: "amini@cafe.ir", source: "REFERRAL", status: "NEW", score: 65, ownerId: agent2.id, days: 0, city: "تهران" },
  ];

  const leads: { id: string; name: string; company: string | null }[] = [];
  for (const l of leadSeed) {
    const lead = await prisma.lead.create({
      data: {
        name: l.name,
        company: l.company,
        phone: l.phone,
        email: l.email,
        city: l.city,
        source: l.source,
        status: l.status,
        score: l.score,
        ownerId: l.ownerId,
        notes: "از طریق کمپین جذب شد؛ نیاز به تماس اولیه.",
        createdAt: daysAgo(l.days, 11, 15),
        updatedAt: daysAgo(Math.max(0, l.days - 1), 12, 0),
      },
    });
    leads.push({ id: lead.id, name: lead.name, company: lead.company });
  }

  // convert one lead into a real customer for the pipeline
  const convertedLead = leads[9];
  const convertedCustomer = await prisma.customer.create({
    data: {
      name: leadSeed[9].name,
      company: "زارع مارکت",
      phone: "09120001122",
      email: "zare@market.ir",
      city: "اصفهان",
      stage: "INITIAL_NEGOTIATION",
      value: 130_000_000,
      ownerId: agent1.id,
      source: "EXHIBITION",
      notes: "از لید نمایشگاه تبدیل شد.",
      lastContactAt: daysAgo(1, 13, 0),
      createdAt: daysAgo(2, 13, 0),
    },
  });
  await prisma.lead.update({
    where: { id: convertedLead.id },
    data: { status: "CONVERTED", convertedCustomerId: convertedCustomer.id },
  });

  const taskSeed = [
    { title: "تماس پیگیری فاکتور پتروشیمی آریا", type: "CALL", priority: "HIGH", status: "TODO", assigneeId: agent2.id, customer: "پتروشیمی آریا", due: daysAhead(0, 9, 30) },
    { title: "جلسه حضوری با پارس‌بنا", type: "MEETING", priority: "HIGH", status: "TODO", assigneeId: agent3.id, customer: "ساختمانی پارس‌بنا", due: daysAhead(0, 11, 0) },
    { title: "ارسال نمونه محصول برای افق", type: "FOLLOW_UP", priority: "MEDIUM", status: "TODO", assigneeId: agent1.id, customer: "فروشگاه زنجیره‌ای افق", due: daysAhead(0, 14, 0) },
    { title: "بررسی قرارداد تولید گلستان", type: "OTHER", priority: "MEDIUM", status: "IN_PROGRESS", assigneeId: agent1.id, customer: "صنایع غذایی گلستان", due: daysAhead(0, 16, 0) },
    { title: "تماس با لید آریوس تجارت", type: "CALL", priority: "MEDIUM", status: "TODO", assigneeId: agent1.id, lead: "آریوس تجارت", due: daysAhead(1, 10, 0) },
    { title: "پیگیری تایید فاکتور داده‌پرداز", type: "FOLLOW_UP", priority: "HIGH", status: "TODO", assigneeId: agent3.id, customer: "هلدینگ داده‌پرداز", due: daysAhead(1, 12, 0) },
    { title: "بازدید انبار مشتری نوین", type: "VISIT", priority: "LOW", status: "TODO", assigneeId: agent1.id, customer: "لوازم خانگی نوین", due: daysAhead(2, 10, 0) },
    { title: "ارسال پیشنهاد قیمت به نیلوفر", type: "FOLLOW_UP", priority: "MEDIUM", status: "TODO", assigneeId: agent1.id, customer: "آرایشی بهداشتی نیلوفر", due: daysAhead(2, 15, 0) },
    { title: "جلسه دمو با مسکن آباد", type: "MEETING", priority: "HIGH", status: "TODO", assigneeId: agent2.id, customer: "مسکن آباد", due: daysAhead(3, 11, 30) },
    { title: "تماس با لید مهسا فراهانی", type: "CALL", priority: "MEDIUM", status: "TODO", assigneeId: agent3.id, lead: "فراهانی لباس", due: daysAhead(3, 16, 0) },
    { title: "پیگیری نمونه اولیه تجهیزات پزشکی", type: "FOLLOW_UP", priority: "MEDIUM", status: "TODO", assigneeId: agent1.id, customer: "تجهیزات پزشکی امید", due: daysAhead(4, 10, 0) },
    { title: "بررسی فاکتور کاشی هنر", type: "OTHER", priority: "LOW", status: "TODO", assigneeId: agent2.id, customer: "کاشی و سرامیک هنر", due: daysAhead(5, 9, 0) },
    { title: "تماس با لید سعید رضایی", type: "CALL", priority: "HIGH", status: "DONE", assigneeId: agent1.id, lead: "رضایی پلاست", due: daysAgo(1, 10, 0) },
    { title: "ارسال فاکتور به البرز", type: "OTHER", priority: "HIGH", status: "DONE", assigneeId: agent2.id, customer: "قطعات خودرو البرز", due: daysAgo(2, 11, 0) },
    { title: "پیگیری لید از دست رفته مرادی", type: "CALL", priority: "LOW", status: "CANCELED", assigneeId: agent3.id, lead: "مرادی دیجیتال", due: daysAgo(3, 12, 0) },
    { title: "جلسه بررسی عملکرد هفتگی", type: "MEETING", priority: "MEDIUM", status: "TODO", assigneeId: manager.id, due: daysAhead(2, 9, 0) },
    { title: "تماس با مشتری قدیمی بهار", type: "CALL", priority: "LOW", status: "TODO", assigneeId: agent1.id, customer: "نوشیدنی بهار", due: daysAhead(6, 10, 0) },
    { title: "ارسال کاتالوگ برای پوشاک آرتین", type: "FOLLOW_UP", priority: "MEDIUM", status: "DONE", assigneeId: agent3.id, customer: "پوشاک آرتین", due: daysAgo(1, 15, 0) },
    { title: "پیگیری تسویه سپاهان", type: "OTHER", priority: "HIGH", status: "TODO", assigneeId: agent2.id, customer: "صنایع فلزی سپاهان", due: daysAhead(0, 17, 0) },
    { title: "تماس با لید تینا سلطانی", type: "CALL", priority: "MEDIUM", status: "TODO", assigneeId: agent3.id, lead: "سلطانی گالری", due: daysAhead(7, 11, 0) },
    { title: "بررسی شکایت مشتری جنگل", type: "OTHER", priority: "HIGH", status: "DONE", assigneeId: agent1.id, customer: "چوب و مبلمان جنگل", due: daysAgo(5, 10, 0) },
    { title: "آماده‌سازی گزارش فروش ماهانه", type: "OTHER", priority: "HIGH", status: "IN_PROGRESS", assigneeId: manager.id, due: daysAhead(4, 13, 0) },
  ];

  for (const t of taskSeed) {
    const customerId = t.customer ? customers[t.customer]?.id : undefined;
    const lead = t.lead ? leads.find((l) => l.company === t.lead || l.name === t.lead) : undefined;
    await prisma.task.create({
      data: {
        title: t.title,
        type: t.type,
        priority: t.priority,
        status: t.status,
        dueAt: t.due,
        assigneeId: t.assigneeId,
        creatorId: t.assigneeId === manager.id ? admin.id : manager.id,
        customerId: customerId ?? null,
        leadId: lead?.id ?? null,
        description: "این تسک به‌صورت خودکار در تقویم تیم ثبت شده است.",
        completedAt: t.status === "DONE" ? daysAgo(1, 18, 0) : null,
        createdAt: daysAgo(2, 9, 0),
      },
    });
  }

  const activitySeed = [
    { body: "تماس تلفنی انجام شد؛ مشتری خواستار پیش‌فاکتور اصلاح‌شده است.", type: "CALL", customer: "فروشگاه زنجیره‌ای افق", user: agent1.id, days: 1 },
    { body: "فاکتور برای واحد مالی ارسال شد.", type: "EMAIL", customer: "پتروشیمی آریا", user: agent2.id, days: 1 },
    { body: "جلسه حضوری برگزار شد و نیازها جمع‌بندی شد.", type: "MEETING", customer: "ساختمانی پارس‌بنا", user: agent3.id, days: 2 },
    { body: "قرارداد سالانه امضا و مبلغ اولیه دریافت شد.", type: "STAGE", customer: "داروسازی سلامت", user: agent2.id, days: 6 },
    { body: "کاتالوگ و لیست قیمت ارسال شد.", type: "EMAIL", customer: "پوشاک آرتین", user: agent3.id, days: 1 },
    { body: "پیامک یادآوری جلسه برای مشتری ارسال شد.", type: "SMS", customer: "مسکن آباد", user: agent2.id, days: 1 },
    { body: "مشتری اعلام کرد بودجه این فصل محدود است.", type: "NOTE", customer: "چاپ و بسته‌بندی رنگین", user: agent2.id, days: 3 },
    { body: "نمونه محصول تحویل داده شد و بازخورد مثبت بود.", type: "NOTE", customer: "تجهیزات پزشکی امید", user: agent1.id, days: 4 },
    { body: "پیگیری تاییدیه مالی انجام شد.", type: "CALL", customer: "قطعات خودرو البرز", user: agent2.id, days: 2 },
    { body: "جلسه معرفی محصول برگزار شد.", type: "MEETING", customer: "آرایشی بهداشتی نیلوفر", user: agent1.id, days: 5 },
    { body: "لید جدید از وب‌سایت ثبت شد.", type: "SYSTEM", lead: "آریوس تجارت", user: admin.id, days: 1 },
    { body: "لید به کارشناس فروش تخصیص یافت.", type: "SYSTEM", lead: "فراهانی لباس", user: manager.id, days: 2 },
  ];

  for (const a of activitySeed) {
    const customerId = a.customer ? customers[a.customer]?.id : undefined;
    const lead = a.lead ? leads.find((l) => l.company === a.lead) : undefined;
    await prisma.activity.create({
      data: {
        type: a.type,
        body: a.body,
        userId: a.user,
        customerId: customerId ?? null,
        leadId: lead?.id ?? null,
        createdAt: daysAgo(a.days, 13, 30),
      },
    });
  }

  // ---- campaigns ----
  const smsRecipients = customerSeed.slice(0, 8).map((c) => ({ name: c.name, phone: c.phone }));
  const smsCampaign = await prisma.campaign.create({
    data: {
      name: "اطلاع‌رسانی جشنواره پایان سال",
      channel: "SMS",
      body: "مشتری گرامی، جشنواره پایان سال رهبر با تخفیف ویژه آغاز شد. برای اطلاع از شرایط با کارشناس فروش خود تماس بگیرید.",
      audience: "CUSTOMERS",
      status: "DONE",
      totalCount: smsRecipients.length,
      sentCount: smsRecipients.length,
      failedCount: 0,
      createdById: manager.id,
      createdAt: daysAgo(8, 10, 0),
      startedAt: daysAgo(8, 10, 5),
      finishedAt: daysAgo(8, 10, 12),
      messages: {
        create: smsRecipients.map((r, i) => ({
          recipient: r.phone,
          recipientName: r.name,
          status: "SENT",
          sentAt: daysAgo(8, 10, 6 + i),
        })),
      },
    },
  });

  const emailRecipients = customerSeed.slice(8, 14).filter((c) => c.email);
  await prisma.campaign.create({
    data: {
      name: "معرفی سبد محصولات جدید",
      channel: "EMAIL",
      subject: "محصولات جدید رهبر را ببینید",
      body: "سلام،\nسبد محصولات جدید ما آماده ارائه است.\nبرای دریافت کاتالوگ و شرایط همکاری پاسخ این ایمیل را ارسال کنید.\nبا تشکر، تیم فروش رهبر",
      audience: "CUSTOMERS",
      status: "DRAFT",
      totalCount: emailRecipients.length,
      createdById: manager.id,
      createdAt: daysAgo(1, 16, 0),
      messages: {
        create: emailRecipients.map((r) => ({
          recipient: r.email as string,
          recipientName: r.name,
          status: "PENDING",
        })),
      },
    },
  });

  const leadCampaign = await prisma.campaign.create({
    data: {
      name: "پیگیری لیدهای نمایشگاه",
      channel: "SMS",
      body: "سلام، از حضور شما در نمایشگاه سپاسگزاریم. کارشناس ما به‌زودی با شما تماس می‌گیرد.",
      audience: "LEADS",
      status: "DONE",
      totalCount: 5,
      sentCount: 4,
      failedCount: 1,
      createdById: manager.id,
      createdAt: daysAgo(5, 9, 0),
      startedAt: daysAgo(5, 9, 2),
      finishedAt: daysAgo(5, 9, 10),
      messages: {
        create: [
          { recipient: "09124445566", recipientName: "لیلا شمس", status: "SENT", sentAt: daysAgo(5, 9, 3) },
          { recipient: "09120001122", recipientName: "آرمین زارع", status: "SENT", sentAt: daysAgo(5, 9, 4) },
          { recipient: "09129990011", recipientName: "رامین تقوی", status: "SENT", sentAt: daysAgo(5, 9, 5) },
          { recipient: "09120334455", recipientName: "مهسا فراهانی", status: "SENT", sentAt: daysAgo(5, 9, 6) },
          { recipient: "09120556677", recipientName: "تینا سلطانی", status: "FAILED", error: "شماره نامعتبر است", sentAt: null },
        ],
      },
    },
  });

  console.log("✅ seed complete");
  console.log(`   users: 5 | customers: ${Object.keys(customers).length + 1} | leads: ${leads.length} | tasks: ${taskSeed.length}`);
  console.log(`   campaigns: 3 (${smsCampaign.name} / ${leadCampaign.name})`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
