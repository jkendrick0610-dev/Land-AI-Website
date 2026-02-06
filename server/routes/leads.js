const express = require('express');
const { getDb } = require('../config/database');
const { validateLeadData } = require('../middleware/validator');
const { leadSubmissionLimiter } = require('../middleware/rateLimiter');
const { sendToMake, buildWebhookPayload } = require('../services/webhook');
const { sendConfirmationEmail, notifyAdmin } = require('../services/email');

const router = express.Router();

// POST /api/leads - Create a new lead
router.post('/', leadSubmissionLimiter, validateLeadData, async (req, res) => {
  try {
    const body = req.body;
    const db = getDb();

    const stmt = db.prepare(`
      INSERT INTO leads (
        full_name, phone_number, email,
        street_address, city, state, zip_code, parcel_id,
        property_size_value, property_size_unit,
        has_structures, structure_description,
        road_access, utilities, zoning,
        reason_for_selling, reason_other_description,
        timeline, has_other_offers, highest_offer_amount,
        amount_owed, amount_owed_description, property_issues,
        lead_source, user_agent, ip_address
      ) VALUES (
        ?, ?, ?,
        ?, ?, ?, ?, ?,
        ?, ?,
        ?, ?,
        ?, ?, ?,
        ?, ?,
        ?, ?, ?,
        ?, ?, ?,
        ?, ?, ?
      )
    `);

    const result = stmt.run(
      body.fullName,
      body.phoneNumber,
      body.email,
      body.streetAddress,
      body.city,
      body.state,
      body.zipCode,
      body.parcelId || null,
      Number(body.propertySizeValue),
      body.propertySizeUnit,
      body.hasStructures ? 1 : 0,
      body.structureDescription || null,
      body.roadAccess,
      JSON.stringify(body.utilities || []),
      body.zoning || null,
      body.reasonForSelling,
      body.reasonOtherDescription || null,
      body.timeline,
      body.hasOtherOffers ? 1 : 0,
      body.highestOfferAmount || null,
      body.amountOwed ? 1 : 0,
      body.amountOwedDescription || null,
      JSON.stringify(body.propertyIssues || []),
      'website_form',
      req.headers['user-agent'] || '',
      req.ip || req.headers['x-forwarded-for'] || ''
    );

    const leadId = result.lastInsertRowid;

    // Fetch the inserted lead for webhook payload
    const lead = db.prepare('SELECT * FROM leads WHERE id = ?').get(leadId);
    const webhookPayload = buildWebhookPayload(lead);

    // Send to Make.com (non-blocking, but we wait for the result)
    const webhookResult = await sendToMake(webhookPayload);

    // Send confirmation email (non-blocking)
    sendConfirmationEmail(lead).catch((err) =>
      console.error('Confirmation email error:', err)
    );

    // Notify admin (non-blocking)
    notifyAdmin(lead).catch((err) =>
      console.error('Admin notification error:', err)
    );

    if (webhookResult.success) {
      return res.json({
        success: true,
        message: "Your information has been received. You'll get a call within 5 minutes.",
        leadId: Number(leadId),
      });
    } else {
      // Webhook failed, but lead is saved - still show success to user
      return res.json({
        success: true,
        message: "We received your information and will call you soon.",
        leadId: Number(leadId),
      });
    }
  } catch (error) {
    console.error('Lead submission error:', error);
    return res.status(500).json({
      success: false,
      message: 'There was a problem submitting your information. Please try again.',
    });
  }
});

// GET /api/leads/:id - Get lead details (admin)
router.get('/:id', (req, res) => {
  try {
    const db = getDb();
    const lead = db.prepare('SELECT * FROM leads WHERE id = ?').get(req.params.id);
    if (!lead) {
      return res.status(404).json({ success: false, message: 'Lead not found' });
    }
    res.json({ success: true, data: lead });
  } catch (error) {
    console.error('Get lead error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// PATCH /api/leads/:id - Update lead (admin)
router.patch('/:id', (req, res) => {
  try {
    const db = getDb();
    const { motivationLevel, webhookStatus, notes } = req.body;
    const updates = [];
    const values = [];

    if (motivationLevel) {
      updates.push('motivation_level = ?');
      values.push(motivationLevel);
    }
    if (webhookStatus) {
      updates.push('webhook_status = ?');
      values.push(webhookStatus);
    }

    if (updates.length === 0) {
      return res.status(400).json({ success: false, message: 'No fields to update' });
    }

    updates.push("updated_at = datetime('now')");
    values.push(req.params.id);

    db.prepare(`UPDATE leads SET ${updates.join(', ')} WHERE id = ?`).run(...values);

    const lead = db.prepare('SELECT * FROM leads WHERE id = ?').get(req.params.id);
    res.json({ success: true, data: lead });
  } catch (error) {
    console.error('Update lead error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
