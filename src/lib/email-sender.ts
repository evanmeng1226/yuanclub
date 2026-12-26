import partnershipTpl from "./templates/partnership-template.html?raw";
import registerEventTpl from "./templates/register-event-template.html?raw";
import registerMembershipTpl from "./templates/register-membership-template.html?raw";

const MAILJET_API_URL = "https://api.mailjet.com/v3.1/send";
const FROM_EMAIL = "info@yuanclub.co.nz";
const FROM_NAME = "YuanClub";
const MAILJET_API_KEY = '26660cdeb5ed78a0b196f80ccce25f70';
const MAILJET_SECRET_KEY = '14ed818ffacbb6205cc2331929db242e';

interface MailjetMessageResult {
  Status?: string;
}

interface MailjetResponse {
  Messages?: MailjetMessageResult[];
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderTemplate(tpl: string, vars: Record<string, string>): string {
  return Object.entries(vars).reduce(
    (html, [key, val]) => html.replaceAll(`{{${key}}}`, escapeHtml(val)),
    tpl
  );
}

export function buildPartnershipEmail(data: {
  company_name: string;
  contact_email: string;
  contact_phone: string;
  partnership_type: string;
  partnership_summary: string;
}): string {
  return renderTemplate(partnershipTpl, data);
}

export function buildRegisterEventEmail(data: {
  member_name: string;
  membership_fee: string;
  member_number: string;
}): string {
  return renderTemplate(registerEventTpl, data);
}

export function buildRegisterMembershipEmail(data: {
  member_name: string;
  member_number: string;
  member_register_date: string;
  membership_fee: string;
}): string {
  return renderTemplate(registerMembershipTpl, data);
}

export async function sendMailjetEmail(params: {
  toEmail: string;
  toName: string;
  subject: string;
  html: string;
}): Promise<void> {
  const auth = Buffer.from(`${MAILJET_API_KEY}:${MAILJET_SECRET_KEY}`).toString("base64");

  const res = await fetch(MAILJET_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Basic ${auth}`,
    },
    body: JSON.stringify({
      SandboxMode: false,
      Messages: [
        {
          From: { Email: FROM_EMAIL, Name: FROM_NAME },
          To: [{ Email: params.toEmail, Name: params.toName }],
          Subject: params.subject,
          HTMLPart: params.html,
        },
      ],
    }),
  });

  if (!res.ok) {
    throw new Error(`Mailjet HTTP ${res.status}`);
  }

  const data = (await res.json()) as MailjetResponse;
  const messages = data.Messages ?? [];
  const ok = messages.length > 0 && messages.every((m) => m.Status === "success");
  if (!ok) {
    throw new Error("Mailjet message status is not success");
  }
}

export async function sendRegisterEventEmail(input: {
  name: string;
  contact: string;
  email: string;
  ticket_price: number;
}): Promise<void> {
  const html = buildRegisterEventEmail({
    member_name: input.name,
    member_number: input.contact,
    membership_fee: `$${input.ticket_price}`,
  });

  await sendMailjetEmail({
    toEmail: input.email,
    toName: input.name,
    subject: "活动报名成功 · YuanClub",
    html,
  });
}

export async function sendPartnershipEmail(input: {
  company_name: string;
  contact_email: string;
  contact_phone: string;
  partnership_type: string;
  partnership_summary: string;
}): Promise<void> {
  const html = buildPartnershipEmail(input);

  await sendMailjetEmail({
    toEmail: FROM_EMAIL,
    toName: FROM_NAME,
    subject: `品牌合作意向：${input.company_name}`,
    html,
  });
}

export async function sendRegisterMembershipEmail(input: {
  name: string;
  email: string;
  cardNumber: string;
  regDate: string;
  membership_fee?: string;
}): Promise<void> {
  const html = buildRegisterMembershipEmail({
    member_name: input.name,
    member_number: input.cardNumber,
    member_register_date: input.regDate,
    membership_fee: input.membership_fee ?? "$0",
  });

  await sendMailjetEmail({
    toEmail: input.email,
    toName: input.name,
    subject: "欢迎加入 YuanClub · 电子会员卡",
    html,
  });
}
