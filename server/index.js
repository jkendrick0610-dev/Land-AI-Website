require('dotenv').config();

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const path = require('path');
const { getDb, closeDb } = require('./config/database');

const app = express();
const PORT = parseInt(process.env.PORT || '3000', 10);

// Security headers
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'", 'https://www.googletagmanager.com', 'https://www.google-analytics.com'],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        imgSrc: ["'self'", 'data:', 'https://www.google-analytics.com'],
        connectSrc: ["'self'", 'https://www.google-analytics.com'],
      },
    },
  })
);

// CORS - restrict to own domain in production
app.use(
  cors({
    origin: process.env.NODE_ENV === 'production' ? process.env.APP_URL : '*',
    methods: ['GET', 'POST', 'PATCH'],
  })
);

// Body parsing
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false }));

// Trust proxy for rate limiting behind reverse proxy
app.set('trust proxy', 1);

// Static files
app.use(express.static(path.join(__dirname, '../public')));

// Initialize database
try {
  const db = getDb();
  // Run migration inline on startup
  db.exec(`
    CREATE TABLE IF NOT EXISTS leads (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      created_at TEXT DEFAULT (datetime('now')),
      full_name TEXT NOT NULL,
      phone_number TEXT NOT NULL,
      email TEXT NOT NULL,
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
      utilities TEXT,
      zoning TEXT,
      reason_for_selling TEXT NOT NULL,
      reason_other_description TEXT,
      timeline TEXT NOT NULL,
      has_other_offers INTEGER DEFAULT 0,
      highest_offer_amount TEXT,
      amount_owed INTEGER NOT NULL DEFAULT 0,
      amount_owed_description TEXT,
      property_issues TEXT,
      lead_source TEXT DEFAULT 'website_form',
      webhook_status TEXT DEFAULT 'pending',
      webhook_sent_at TEXT,
      webhook_response TEXT,
      motivation_level TEXT,
      user_agent TEXT,
      ip_address TEXT,
      updated_at TEXT DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_leads_email ON leads(email);
    CREATE INDEX IF NOT EXISTS idx_leads_phone ON leads(phone_number);
    CREATE INDEX IF NOT EXISTS idx_leads_created ON leads(created_at);
  `);
  console.log('Database initialized.');
} catch (err) {
  console.error('Database initialization error:', err.message);
  process.exit(1);
}

// API routes
const leadsRouter = require('./routes/leads');
app.use('/api/leads', leadsRouter);

// SPA fallback - serve index.html for frontend routes
const frontendRoutes = ['/thank-you', '/privacy', '/terms'];
frontendRoutes.forEach((route) => {
  app.get(route, (req, res) => {
    const filename = route.substring(1) + '.html';
    res.sendFile(path.join(__dirname, '../public', filename));
  });
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Start server
const server = app.listen(PORT, () => {
  console.log(`Land Sellers AI server running on port ${PORT}`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received. Shutting down gracefully.');
  server.close(() => {
    closeDb();
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT received. Shutting down.');
  server.close(() => {
    closeDb();
    process.exit(0);
  });
});

module.exports = app;
