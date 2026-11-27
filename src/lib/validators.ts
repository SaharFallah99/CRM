import { z } from "zod";
import { isValidPhone, normalizePhone } from "./otp";
import { LEAD_SOURCES, LEAD_STATUSES, PIPELINE_STAGES, TASK_TYPES } from "./constants";

const stageKeys = PIPELINE_STAGES.map((s) => s.key) as [string, ...string[]];
const leadStatusKeys = LEAD_STATUSES.map((s) => s.key) as [string, ...string[]];
const sourceKeys = LEAD_SOURCES.map((s) => s.key) as [string, ...string[]];
const taskTypeKeys = TASK_TYPES.map((s) => s.key) as [string, ...string[]];

const emptyToNull = (v: unknown) => (v === "" || v === undefined || v === null ? null : v);

const optionalText = (max: number) =>
  z.preprocess(emptyToNull, z.string().trim().max(max, `حداکثر ${max} کاراکتر مجاز است`).nullable().optional());

const optionalId = z.preprocess(emptyToNull, z.string().trim().nullable().optional());

const optionalEmail = z.preprocess(
  emptyToNull,
  z.string().trim().email("ایمیل معتبر نیست").nullable().optional(),
);

const mobile = z
  .string({ required_error: "شماره موبایل الزامی است" })
  .min(1, "شماره موبایل الزامی است")
  .transform(normalizePhone)
  .refine(isValidPhone, "شماره موبایل معتبر نیست (مثال: ۰۹۱۲۱۲۳۴۵۶۷)");

const phone = z
  .string({ required_error: "شماره تماس الزامی است" })
  .min(3, "شماره تماس الزامی است")
  .transform((s) => normalizePhone(s))
  .refine((s) => /^[0-9+\-() ]{7,16}$/.test(s), "شماره تماس معتبر نیست");

export const otpRequestSchema = z.object({ phone: mobile });

export const otpVerifySchema = z.object({
  phone: mobile,
  code: z
    .string()
    .min(1, "کد تایید را وارد کنید")
    .transform((s) =>
      s
        .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
        .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
        .trim(),
    )
    .refine((s) => /^\d{6}$/.test(s), "کد تایید باید ۶ رقم باشد"),
});

export const passwordLoginSchema = z.object({
  phone: mobile,
  password: z.string().min(1, "رمز عبور را وارد کنید"),
});

export const customerCreateSchema = z.object({
  name: z.string().trim().min(2, "نام مشتری حداقل ۲ حرف باشد").max(80, "نام بیش از حد طولانی است"),
  company: optionalText(120),
  phone,
  email: optionalEmail,
  city: optionalText(60),
  source: z.enum(sourceKeys).optional().default("WEBSITE"),
  stage: z.enum(stageKeys).optional().default("INITIAL_NEGOTIATION"),
  value: z.coerce.number().int("مبلغ باید عدد باشد").min(0, "مبلغ منفی مجاز نیست").optional().default(0),
  notes: optionalText(3000),
  ownerId: optionalId,
});

export const customerUpdateSchema = customerCreateSchema.partial();

export const leadCreateSchema = z.object({
  name: z.string().trim().min(2, "نام لید حداقل ۲ حرف باشد").max(80),
  company: optionalText(120),
  phone,
  email: optionalEmail,
  city: optionalText(60),
  source: z.enum(sourceKeys, { errorMap: () => ({ message: "منبع لید را انتخاب کنید" }) }),
  status: z.enum(leadStatusKeys).optional().default("NEW"),
  score: z.coerce.number().int().min(0).max(100).optional().default(0),
  notes: optionalText(3000),
  ownerId: optionalId,
});

export const leadUpdateSchema = leadCreateSchema.partial();

export const leadConvertSchema = z.object({
  stage: z.enum(stageKeys).optional().default("INITIAL_NEGOTIATION"),
  value: z.coerce.number().int().min(0).optional().default(0),
  ownerId: optionalId,
});

export const taskCreateSchema = z.object({
  title: z.string().trim().min(2, "عنوان تسک را وارد کنید").max(160),
  description: optionalText(2000),
  type: z.enum(taskTypeKeys).optional().default("CALL"),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]).optional().default("MEDIUM"),
  status: z.enum(["TODO", "IN_PROGRESS", "DONE", "CANCELED"]).optional().default("TODO"),
  dueAt: z.coerce.date({ errorMap: () => ({ message: "تاریخ و ساعت تسک معتبر نیست" }) }),
  assigneeId: optionalId,
  customerId: optionalId,
  leadId: optionalId,
});

export const taskUpdateSchema = taskCreateSchema.partial();

export const activityCreateSchema = z.object({
  type: z.enum(["NOTE", "CALL", "EMAIL", "SMS", "MEETING", "STAGE"]).optional().default("NOTE"),
  body: z.string().trim().min(1, "متن یادداشت را وارد کنید").max(3000),
});

export const campaignCreateSchema = z
  .object({
    name: z.string().trim().min(2, "نام کمپین را وارد کنید").max(120),
    channel: z.enum(["SMS", "EMAIL"]),
    subject: optionalText(160),
    body: z.string().trim().min(1, "متن پیام را وارد کنید").max(3000, "متن پیام بیش از حد طولانی است"),
    audience: z.enum(["CUSTOMERS", "LEADS", "SELECTED"]).default("CUSTOMERS"),
    recipientIds: z.array(z.string()).optional(),
  })
  .superRefine((val, ctx) => {
    if (val.channel === "EMAIL" && !val.subject) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["subject"], message: "برای ایمیل، موضوع را وارد کنید" });
    }
    if (val.channel === "SMS" && val.body.length > 500) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["body"], message: "متن پیامک حداکثر ۵۰۰ کاراکتر باشد" });
    }
    if (val.audience === "SELECTED" && (!val.recipientIds || val.recipientIds.length === 0)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["recipientIds"], message: "حداقل یک گیرنده انتخاب کنید" });
    }
  });

export const userCreateSchema = z.object({
  name: z.string().trim().min(2, "نام را وارد کنید").max(80),
  phone: mobile,
  email: optionalEmail,
  role: z.enum(["ADMIN", "SALES_MANAGER", "SALES_AGENT"]),
  password: z.string().min(6, "رمز عبور حداقل ۶ کاراکتر باشد").optional(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "رنگ نامعتبر است").optional(),
});

export const userUpdateSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  email: optionalEmail,
  role: z.enum(["ADMIN", "SALES_MANAGER", "SALES_AGENT"]).optional(),
  password: z.string().min(6, "رمز عبور حداقل ۶ کاراکتر باشد").optional(),
  active: z.boolean().optional(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
});

export const stageUpdateSchema = z.object({
  stage: z.enum(stageKeys, { errorMap: () => ({ message: "مرحله پایپ‌لاین نامعتبر است" }) }),
});
