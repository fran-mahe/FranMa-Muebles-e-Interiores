type EmailMessage = { to: string | string[]; subject: string; html: string; replyTo?: string };

export async function sendEmail(message: EmailMessage) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM ?? "Tienda <onboarding@resend.dev>";

  if (!apiKey) {
    console.info("email_skipped_no_api_key", { to: message.to, subject: message.subject });
    return { sent: false as const };
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: Array.isArray(message.to) ? message.to : [message.to],
      subject: message.subject,
      html: message.html,
      reply_to: message.replyTo
    })
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`resend_error ${res.status} ${detail.slice(0, 200)}`);
  }
  return { sent: true as const };
}
