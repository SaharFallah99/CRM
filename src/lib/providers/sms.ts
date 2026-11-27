import crypto from "node:crypto";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export type SendResult = { providerId: string; simulated: boolean };

/**
 * Sends an SMS. With KAVENEGAR_API_KEY configured it uses the real Kavenegar
 * gateway; otherwise it simulates delivery (and logs it) so the CRM can be
 * demoed without a paid account.
 */
export async function sendSms(to: string, message: string): Promise<SendResult> {
  const apiKey = process.env.KAVENEGAR_API_KEY;

  if (apiKey) {
    const res = await fetch(`https://api.kavenegar.com/v1/${apiKey}/sms/send.json`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        receptor: to,
        message,
        sender: process.env.KAVENEGAR_SENDER || "",
      }),
    });
    const data = (await res.json().catch(() => null)) as
      | { return?: { status?: number; message?: string }; entries?: { messageid?: number }[] }
      | null;

    if (!res.ok || data?.return?.status !== 200) {
      throw new Error(data?.return?.message || `ارسال پیامک ناموفق بود (${res.status})`);
    }
    return { providerId: String(data?.entries?.[0]?.messageid ?? ""), simulated: false };
  }

  await sleep(40 + Math.random() * 90);
  console.log(`[SMS:simulated] to=${to} :: ${message.slice(0, 80)}`);
  return { providerId: "sim-" + crypto.randomUUID().slice(0, 8), simulated: true };
}
