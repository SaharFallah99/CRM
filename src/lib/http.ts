import { NextResponse } from "next/server";
import { ZodError } from "zod";

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ ok: true, data }, { status });
}

export function fail(message: string, status = 400, extra?: Record<string, unknown>) {
  return NextResponse.json({ ok: false, error: message, ...extra }, { status });
}

/** Wraps a route handler and converts thrown errors into JSON responses. */
export async function guard(fn: () => Promise<Response>): Promise<Response> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof ApiError) return fail(err.message, err.status);
    if (err instanceof ZodError) {
      const first = err.issues[0];
      return fail(first?.message ?? "داده‌های ورودی نامعتبر است", 422, {
        issues: err.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
      });
    }
    console.error("[api]", err);
    const message = err instanceof Error ? err.message : "خطای ناشناخته";
    return fail("خطای داخلی سرور: " + message, 500);
  }
}

export function parseJson<T>(body: unknown): T {
  return body as T;
}
