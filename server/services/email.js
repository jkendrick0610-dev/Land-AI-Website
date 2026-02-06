const nodemailer = require('nodemailer');

let transporter;

function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.sendgrid.net',
      port: parseInt(process.env.SMTP_PORT || '587', 10),
      secure: false,
      auth: {
        user: process.env.SMTP_USER || 'apikey',
        pass: process.env.SMTP_PASS || '',
      },
    });
  }
  return transporter;
}

async function sendConfirmationEmail(lead) {
  if (!process.env.SMTP_PASS) {
    console.log('Email service not configured - skipping confirmation email');
    return { success: false, error: 'Email not configured' };
  }

  const fromEmail = process.env.FROM_EMAIL || 'noreply@landsellersai.com';

  try {
    await getTransporter().sendMail({
      from: `"Land Sellers AI" <${fromEmail}>`,
      to: lead.email,
      subject: `We received your property details, ${lead.full_name.split(' ')[0]}!`,
      html: buildConfirmationHtml(lead),
      text: buildConfirmationText(lead),
    });
    return { success: true };
  } catch (error) {
    console.error('Failed to send confirmation email:', error.message);
    return { success: false, error: error.message };
  }
}

async function notifyAdmin(lead) {
  if (!process.env.SMTP_PASS || !process.env.ADMIN_EMAIL) {
    console.log('Admin notification skipped - email not configured');
    return;
  }

  const fromEmail = process.env.FROM_EMAIL || 'noreply@landsellersai.com';

  try {
    await getTransporter().sendMail({
      from: `"Land Sellers AI" <${fromEmail}>`,
      to: process.env.ADMIN_EMAIL,
      subject: `New Lead: ${lead.full_name} - ${lead.city}, ${lead.state}`,
      html: `
        <h2>New Lead Submitted</h2>
        <p><strong>Name:</strong> ${lead.full_name}</p>
        <p><strong>Phone:</strong> ${lead.phone_number}</p>
        <p><strong>Email:</strong> ${lead.email}</p>
        <p><strong>Property:</strong> ${lead.street_address}, ${lead.city}, ${lead.state} ${lead.zip_code}</p>
        <p><strong>Size:</strong> ${lead.property_size_value} ${lead.property_size_unit}</p>
        <p><strong>Reason:</strong> ${lead.reason_for_selling}</p>
        <p><strong>Timeline:</strong> ${lead.timeline}</p>
        <p><strong>Webhook Status:</strong> ${lead.webhook_status || 'pending'}</p>
      `,
    });
  } catch (error) {
    console.error('Failed to send admin notification:', error.message);
  }
}

function buildConfirmationHtml(lead) {
  const firstName = lead.full_name.split(' ')[0];
  return `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; color: #1F2937;">
  <div style="text-align: center; padding: 20px 0; border-bottom: 2px solid #10B981;">
    <h1 style="color: #10B981; margin: 0;">Land Sellers AI</h1>
  </div>
  <div style="padding: 30px 0;">
    <h2>Thanks, ${firstName}! We received your property details.</h2>
    <p>You'll receive a call from our specialist, <strong>Alexis</strong>, within the next <strong>5 minutes</strong>.</p>
    <p>Keep your phone nearby!</p>
    <h3>What we received:</h3>
    <table style="width: 100%; border-collapse: collapse;">
      <tr><td style="padding: 8px; border-bottom: 1px solid #E5E7EB; color: #6B7280;">Property</td>
          <td style="padding: 8px; border-bottom: 1px solid #E5E7EB;">${lead.street_address}, ${lead.city}, ${lead.state} ${lead.zip_code}</td></tr>
      <tr><td style="padding: 8px; border-bottom: 1px solid #E5E7EB; color: #6B7280;">Size</td>
          <td style="padding: 8px; border-bottom: 1px solid #E5E7EB;">${lead.property_size_value} ${lead.property_size_unit}</td></tr>
      <tr><td style="padding: 8px; border-bottom: 1px solid #E5E7EB; color: #6B7280;">Timeline</td>
          <td style="padding: 8px; border-bottom: 1px solid #E5E7EB;">${lead.timeline}</td></tr>
    </table>
    <h3>What happens next?</h3>
    <ol>
      <li>Our AI specialist calls you to discuss your property</li>
      <li>We evaluate your land and prepare a cash offer</li>
      <li>You choose your closing date and get paid</li>
    </ol>
    <p>Questions? Reply to this email or call us anytime.</p>
  </div>
  <div style="text-align: center; padding: 20px 0; border-top: 1px solid #E5E7EB; color: #9CA3AF; font-size: 12px;">
    <p>Land Sellers AI &bull; We Buy Land for Cash</p>
  </div>
</body>
</html>`;
}

function buildConfirmationText(lead) {
  const firstName = lead.full_name.split(' ')[0];
  return `Thanks, ${firstName}! We received your property details.

You'll receive a call from our specialist, Alexis, within the next 5 minutes.

Property: ${lead.street_address}, ${lead.city}, ${lead.state} ${lead.zip_code}
Size: ${lead.property_size_value} ${lead.property_size_unit}
Timeline: ${lead.timeline}

What happens next:
1. Our AI specialist calls you to discuss your property
2. We evaluate your land and prepare a cash offer
3. You choose your closing date and get paid

Questions? Reply to this email.

- Land Sellers AI`;
}

module.exports = { sendConfirmationEmail, notifyAdmin };
