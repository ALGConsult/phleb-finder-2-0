export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "RESEND_API_KEY is not configured" });
  }

  const toEmail = process.env.SUMMARY_RECIPIENT_EMAIL || "john@algconsult.co.uk";
  const payload = req.body && typeof req.body === "object" ? req.body : {};

  const safe = (value) => String(value || "").trim();
  const bloodTests = Array.isArray(payload.bloodTests) ? payload.bloodTests.filter(Boolean) : [];
  const submittedAt = safe(payload.submittedAt) || new Date().toISOString();
  const subject = `Phleb Finder summary - ${safe(payload.reasonForAppointment) || "New submission"}`;

  const textBody = [
    "New Phleb Finder summary submission",
    "",
    `Submitted at: ${submittedAt}`,
    `Reason: ${safe(payload.reasonForAppointment) || "Not provided"}`,
    `Blood tests: ${bloodTests.length > 0 ? bloodTests.join(", ") : "None selected"}`,
    `Appointment type: ${safe(payload.appointmentType) || "Not selected"}`,
    `Selected clinic: ${safe(payload.selectedClinic) || "N/A"}`,
    "",
    `Intro: ${safe(payload.summaryIntro)}`,
    "",
    "Summary details:",
    safe(payload.summaryTestLines),
    "",
    "Dates and times:",
    safe(payload.summaryDatesLines),
    "",
    "Address:",
    safe(payload.summaryAddressLines),
    "",
    "About you:",
    `First name: ${safe(payload.aboutFirstName) || "Not provided"}`,
    `Last name: ${safe(payload.aboutLastName) || "Not provided"}`,
    `Email: ${safe(payload.aboutEmail) || "Not provided"}`,
    `Phone: ${safe(payload.aboutPhone) || "Not provided"}`,
    `Date of birth: ${safe(payload.aboutDob) || "Not provided"}`,
    `Address (about section): ${safe(payload.aboutAddress) || "Not provided"}`,
    `Additional notes: ${safe(payload.aboutNotes) || "None"}`,
    "",
    "Costs:",
    `${safe(payload.appointmentCostLabel)} ${safe(payload.appointmentCostValue)}`.trim(),
    `Centrifuge cost: ${safe(payload.centrifugeCost) || "N/A"}`,
    `Total: ${safe(payload.totalCost) || "N/A"}`,
  ].join("\n");

  try {
    const resendResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "onboarding@resend.dev",
        to: [toEmail],
        subject,
        text: textBody,
      }),
    });

    const resendResult = await resendResponse.json().catch(() => ({}));
    if (!resendResponse.ok) {
      const resendError = resendResult?.message || "Failed to send email with Resend";
      return res.status(502).json({ error: resendError });
    }

    return res.status(200).json({ ok: true, id: resendResult?.id || null });
  } catch (error) {
    return res.status(500).json({ error: error.message || "Unexpected send error" });
  }
}
