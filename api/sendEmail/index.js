const { EmailClient } = require("@azure/communication-email");

module.exports = async function (context, req) {
  const connectionString = process.env.ACS_CONNECTION_STRING;
  const senderAddress = process.env.ACS_SENDER_ADDRESS;
  const recipient = "info@boxxycorporation.com";

  if (!connectionString || !senderAddress) {
    context.res = {
      status: 500,
      headers: { "Content-Type": "application/json" },
      body: { error: "Email service is not configured yet." }
    };
    return;
  }

  const { name, email, company, message } = req.body || {};

  if (!name || !email || !message) {
    context.res = {
      status: 400,
      headers: { "Content-Type": "application/json" },
      body: { error: "Name, email, and message are required." }
    };
    return;
  }

  try {
    const client = new EmailClient(connectionString);

    const emailMessage = {
      senderAddress: senderAddress,
      content: {
        subject: `New contact form submission from ${name}`,
        plainText:
          `Name: ${name}\n` +
          `Email: ${email}\n` +
          `Company: ${company || "(not provided)"}\n\n` +
          `Message:\n${message}`,
        html:
          `<p><strong>Name:</strong> ${escapeHtml(name)}</p>` +
          `<p><strong>Email:</strong> ${escapeHtml(email)}</p>` +
          `<p><strong>Company:</strong> ${escapeHtml(company || "(not provided)")}</p>` +
          `<p><strong>Message:</strong><br>${escapeHtml(message).replace(/\n/g, "<br>")}</p>`
      },
      recipients: {
        to: [{ address: recipient }]
      },
      replyTo: [{ address: email, displayName: name }]
    };

    const poller = await client.beginSend(emailMessage);
    await poller.pollUntilDone();

    context.res = {
      status: 200,
      headers: { "Content-Type": "application/json" },
      body: { success: true }
    };
  } catch (err) {
    context.log.error("Email send failed:", err);
    context.res = {
      status: 500,
      headers: { "Content-Type": "application/json" },
      body: { error: "Failed to send email." }
    };
  }
};

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
