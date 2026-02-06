const { getDb } = require('../config/database');

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function sendToMake(leadData, retries = 3) {
  const webhookUrl = process.env.MAKE_WEBHOOK_URL;

  if (!webhookUrl) {
    console.error('MAKE_WEBHOOK_URL is not configured');
    return { success: false, error: 'Webhook URL not configured' };
  }

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);

      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(leadData),
        signal: controller.signal,
      });

      clearTimeout(timeout);

      if (response.ok) {
        const responseText = await response.text();
        updateLeadWebhookStatus(leadData.leadId, 'sent', responseText);
        return { success: true };
      }

      console.error(`Webhook attempt ${attempt} failed: HTTP ${response.status}`);

      if (attempt < retries) {
        await sleep(1000 * attempt);
      }
    } catch (error) {
      console.error(`Webhook attempt ${attempt} error:`, error.message);
      if (attempt < retries) {
        await sleep(1000 * attempt);
      }
    }
  }

  updateLeadWebhookStatus(leadData.leadId, 'failed', 'All retries exhausted');
  return { success: false, error: 'Webhook failed after retries' };
}

function updateLeadWebhookStatus(leadId, status, response) {
  try {
    const db = getDb();
    db.prepare(`
      UPDATE leads
      SET webhook_status = ?, webhook_sent_at = datetime('now'), webhook_response = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(status, response || null, leadId);
  } catch (err) {
    console.error('Failed to update lead webhook status:', err.message);
  }
}

function buildWebhookPayload(lead) {
  const utilities = safeJsonParse(lead.utilities, []);
  const propertyIssues = safeJsonParse(lead.property_issues, []);

  return {
    fullName: lead.full_name,
    phoneNumber: lead.phone_number,
    email: lead.email,
    streetAddress: lead.street_address,
    city: lead.city,
    state: lead.state,
    zipCode: lead.zip_code,
    fullAddress: `${lead.street_address}, ${lead.city}, ${lead.state} ${lead.zip_code}`,
    parcelId: lead.parcel_id || null,
    propertySizeValue: lead.property_size_value,
    propertySizeUnit: lead.property_size_unit,
    propertySizeFormatted: `${lead.property_size_value} ${lead.property_size_unit}`,
    hasStructures: Boolean(lead.has_structures),
    structureDescription: lead.structure_description || null,
    roadAccess: lead.road_access,
    utilities,
    utilitiesFormatted: utilities.length > 0 ? utilities.join(', ') : 'None',
    zoning: lead.zoning || null,
    reasonForSelling: lead.reason_for_selling,
    reasonOtherDescription: lead.reason_other_description || null,
    timeline: lead.timeline,
    hasOtherOffers: Boolean(lead.has_other_offers),
    highestOfferAmount: lead.highest_offer_amount || null,
    amountOwed: Boolean(lead.amount_owed),
    amountOwedDescription: lead.amount_owed_description || null,
    propertyIssues,
    propertyIssuesFormatted: propertyIssues.length > 0 ? propertyIssues.join(', ') : 'None',
    leadId: lead.id,
    submittedAt: lead.created_at,
    leadSource: lead.lead_source || 'website_form',
    userAgent: lead.user_agent || '',
    ipAddress: lead.ip_address || '',
  };
}

function safeJsonParse(val, fallback) {
  if (Array.isArray(val)) return val;
  if (!val) return fallback;
  try {
    return JSON.parse(val);
  } catch {
    return fallback;
  }
}

module.exports = { sendToMake, buildWebhookPayload };
