require('dotenv').config();
const { getDb, closeDb } = require('../config/database');

function migrate() {
  const db = getDb();

  db.exec(`
    CREATE TABLE IF NOT EXISTS leads (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      created_at TEXT DEFAULT (datetime('now')),

      -- Personal Info
      full_name TEXT NOT NULL,
      phone_number TEXT NOT NULL,
      email TEXT NOT NULL,

      -- Property Info
      street_address TEXT NOT NULL,
      city TEXT NOT NULL,
      state TEXT NOT NULL,
      zip_code TEXT NOT NULL,
      parcel_id TEXT,
      property_size_value REAL NOT NULL,
      property_size_unit TEXT NOT NULL,
      has_structures INTEGER NOT NULL DEFAULT 0,
      structure_description TEXT,
      road_access TEXT NOT NULL,
      utilities TEXT, -- JSON array
      zoning TEXT,

      -- Motivation
      reason_for_selling TEXT NOT NULL,
      reason_other_description TEXT,
      timeline TEXT NOT NULL,
      has_other_offers INTEGER DEFAULT 0,
      highest_offer_amount TEXT,
      amount_owed INTEGER NOT NULL DEFAULT 0,
      amount_owed_description TEXT,
      property_issues TEXT, -- JSON array

      -- Lead tracking
      lead_source TEXT DEFAULT 'website_form',
      webhook_status TEXT DEFAULT 'pending',
      webhook_sent_at TEXT,
      webhook_response TEXT,
      motivation_level TEXT,

      -- User metadata
      user_agent TEXT,
      ip_address TEXT,

      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_leads_email ON leads(email);
    CREATE INDEX IF NOT EXISTS idx_leads_phone ON leads(phone_number);
    CREATE INDEX IF NOT EXISTS idx_leads_created ON leads(created_at);
  `);

  console.log('Migration completed successfully.');
  closeDb();
}

migrate();
