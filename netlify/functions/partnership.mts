import { Context } from '@netlify/functions'

const fs = require("node:fs/promises");
const path = require("node:path");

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

    const auth = Buffer.from(`${MAILJET_API_KEY}:${MAILJET_SECRET_KEY}`).toString("base64");
    const templatePath = path.join(__dirname, "partnership-template.html");
    const rawHtml = await fs.readFile(templatePath, "utf8");
    const company_name = req.company_name;
    const contact_email = req.contact_email;
    const contact_phone = req.contact_phone;
    const partnership_type = req.partnership_type;
    const partnership_summary = req.partnership_summary;

    const finalHtml = renderTemplate(rawHtml, {
      company_name,
      contact_email,
      contact_phone,
      partnership_type,
      partnership_summary
    });

    const payload = {
      SandboxMode: false,
      Messages: [
        {
          From: {
            Email: 'info@yuanclub.co.nz',
            Name: 'YuanClub'
          },
          HTMLPart: finalHtml,
          Subject: "商务合作",
          To: [
            {
              Email: contact_email,
              Name: company_name
            },
            {
              Email: 'info@yuanclub.co.nz',
              Name: 'YuanClub'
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
      return Response.json('Send Email Success', {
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
