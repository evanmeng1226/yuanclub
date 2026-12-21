import { Context } from '@netlify/functions'
import { createClient } from "@supabase/supabase-js";
import { join } from 'path';

const fs = require("node:fs/promises");
const path = require("node:path");

const SUPABASE_URL = "https://lausgumyilmsebgppmjd.supabase.co";
const SUPABASE_KEY = "sb_publishable__al8kaKwtAdofi0cL-IH5Q_ukzMvb1L";
const MAILJET_API_KEY = '26660cdeb5ed78a0b196f80ccce25f70';
const MAILJET_SECRET_KEY = '14ed818ffacbb6205cc2331929db242e';

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderTemplate(templateStr, vars) {
  return templateStr.replace(/\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g, (match, key) => {
    if (Object.prototype.hasOwnProperty.call(vars, key) && vars[key] !== undefined && vars[key] !== null) {
      return escapeHtml(vars[key]);
    }
    return match;
  });
}

export default async (request: Request, context: Context) => {
  try {
    const req = await request.json();
    const sbClient = createClient(SUPABASE_URL, SUPABASE_KEY,);

    await sbClient.from("users").insert([req]);

    const auth = Buffer.from(`${MAILJET_API_KEY}:${MAILJET_SECRET_KEY}`).toString("base64");
    const templatePath = path.join(__dirname, "register-membership-template.html");
    const rawHtml = await fs.readFile(templatePath, "utf8");
    const regDate = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Pacific/Auckland",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());

    const member_name = req.name;
    const member_number = 'YC' + req.mobile;
    const member_register_date = regDate;
    const membership_fee = '$279 / $369 / $799';

    const finalHtml = renderTemplate(rawHtml, {
      member_name,
      member_number,
      member_register_date,
      membership_fee
    });

    const payload = {
      SandboxMode: false,
      Messages: [
        {
          From: {
            Email: 'info@yuanclub.co.nz',
            Name: 'YuanClub'
          },
          HTMLPart:
            finalHtml,
          Subject: "注册成功",
          To: [
            {
              Email: req.email,
              Name: req.name
            }
          ]
        }
      ]
    };

    const send_email_req = await fetch("https://api.mailjet.com/v3.1/send", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Basic ${auth}`
      },
      body: JSON.stringify(payload)
    });

    const data = await send_email_req.json();
    if (send_email_req.ok && Array.isArray(data?.Messages) && data.Messages.length > 0 && data.Messages.every((m) => m.Status === "success")) {
      return Response.json({ cardNumber: 'YC' + req.mobile,regDate:regDate }, {
        status: 200
      });
    }
    return Response.json("Send Email Error", {
      status: 400
    });
  } catch (error) {
    return new Response(error.toString(), {
      status: 500
    })
  }
}
