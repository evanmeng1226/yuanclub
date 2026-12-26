import { defineAction, ActionError } from "astro:actions";
import { z } from "astro/zod";
import { createClient } from "@supabase/supabase-js";
import { sendPartnershipEmail, sendRegisterEventEmail, sendRegisterMembershipEmail, } from "../lib/email-sender";

const SUPABASE_URL = "https://lausgumyilmsebgppmjd.supabase.co";
const SUPABASE_KEY = "sb_publishable__al8kaKwtAdofi0cL-IH5Q_ukzMvb1L";

const sbClient = createClient(SUPABASE_URL, SUPABASE_KEY);

export const server = {
  registerEvent: defineAction({
    accept: "form",
    input: z.object({
      event_id: z.string().default(""),
      name: z.string().trim().min(1, "请填写姓名或昵称").max(30, "最多 30 个字"),
      contact: z.string().trim().min(5, "请填写有效联系电话").max(25, "最多 25 个字符"),
      email: z.string().trim().email("请输入有效的电子邮箱").max(60),
      gender: z.preprocess(
        (v) => (v === "" ? undefined : v),
        z.enum(["男", "女"], { message: "请选择性别" })
      ),
      relationship_status: z.enum(["单身", "非单身"]).default("单身"),
      age: z.preprocess(
        (v) => (v === "" || v === null || v === undefined ? undefined : v),
        z.coerce
          .number("请填写有效年龄")
          .int("年龄必须为整数")
          .gt(18, "年龄必须大于 18 岁")
          .max(120, "请填写有效年龄")
      ),
      ticket_price: z.coerce.number().min(0, "票种金额无效"),
      notes: z.string().trim().max(300, "备注最多 300 个字").optional().default(""),
    }),
    handler: async (input) => {
      try {
        await sbClient.from("event_registrations").insert([input]);
        await sendRegisterEventEmail(input);
        void input;
        return { ok: true };
      } catch {
        throw new ActionError({ code: "INTERNAL_SERVER_ERROR", message: "报名提交失败，请稍后重试。" });
      }
    },
  }),

  partnership: defineAction({
    accept: "form",
    input: z.object({
      company_name: z.string().trim().min(1, "请填写品牌 / 公司名称").max(50, "最多 50 个字"),
      contact_email: z.string().trim().email("请输入有效的联系人邮箱").max(50),
      contact_phone: z.string().trim().min(5, "请填写有效联系电话").max(20, "最多 20 个字符"),
      partnership_type: z
        .enum(["场地共建", "伴手礼 / 奖品赞助", "联合策划主题局", "其他商务合作"])
        .default("场地共建"),
      partnership_summary: z.string().trim().max(300, "合作简述最多 300 个字").optional().default(""),
    }),
    handler: async (input) => {
      try {
        // await sbClient.from("partnerships").insert([input]);
        await sendPartnershipEmail(input);
        void input;
        return { ok: true };
      } catch {
        throw new ActionError({ code: "INTERNAL_SERVER_ERROR", message: "合作提交失败，请稍后重试。" });
      }
    },
  }),

  registerMembership: defineAction({
    accept: "form",
    input: z.object({
      name: z.string().trim().min(1, "请填写昵称").max(30, "最多 30 个字"),
      mobile: z.string().trim().min(5, "请填写有效手机号").max(15, "最多 15 个字符"),
      gender: z.enum(["男", "女"]).default("男"),
      age: z.preprocess(
        (val) => {
          if (val === "" || val === null || val === undefined) return undefined;
          if (typeof val === "boolean") return NaN;
          const n = Number(val);
          return Number.isNaN(n) ? NaN : n;
        },
        z
          .number({ error: "请填写年龄" })
          .int("年龄必须为整数")
          .gt(18, "年龄必须大于 18 岁")
          .max(120, "请输入合理的年龄")
      ),
      relationship_status: z.enum(["单身", "非单身"]).default("单身"),
      address: z.string().trim().min(3, "请填写地址").max(50, "最多 50 个字"),
      social_handle: z.string().trim().min(1, "请填写微信号 / WhatsApp / Facebook").max(30, "最多 30 个字"),
      email: z.string().trim().email("请输入有效的电子邮箱").max(50),
      self_intro: z
        .string()
        .trim()
        .max(200, "最多 200 个字")
        .refine((v) => v.length === 0 || v.length >= 6, "至少输入 6 个字")
        .optional()
        .default(""),
    }),

    handler: async (input) => {
      try {
        await sbClient.from("members").insert([input]);
        await sendRegisterMembershipEmail({
          name: input.name,
          email: input.email,
          cardNumber: 'YC' + input.mobile,
          regDate: new Intl.DateTimeFormat("en-NZ", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            timeZone: "Pacific/Auckland",
          }).format(new Date()),
        });
        void input;
        const now = new Date();
        const regDate = `${String(now.getMonth() + 1).padStart(2, "0")}/${now.getFullYear()}`;
        const cardNumber = `YC${Date.now()}`;
        return { regDate, cardNumber };
      } catch {
        throw new ActionError({ code: "INTERNAL_SERVER_ERROR", message: "会员注册失败，请稍后重试。" });
      }
    },
  }),
};
