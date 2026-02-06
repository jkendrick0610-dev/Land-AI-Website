const validatorLib = require('validator');

const US_STATES = [
  'AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA',
  'HI','ID','IL','IN','IA','KS','KY','LA','ME','MD',
  'MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ',
  'NM','NY','NC','ND','OH','OK','OR','PA','RI','SC',
  'SD','TN','TX','UT','VT','VA','WA','WV','WI','WY','DC'
];

function sanitize(str) {
  if (typeof str !== 'string') return str;
  return validatorLib.escape(validatorLib.trim(str));
}

function validateLeadData(req, res, next) {
  const body = req.body;
  const errors = [];

  // fullName
  if (!body.fullName || typeof body.fullName !== 'string' || body.fullName.trim().length < 2) {
    errors.push('Please enter your full name.');
  } else if (!/\s/.test(body.fullName.trim())) {
    errors.push('Please enter your first and last name.');
  }

  // phoneNumber - strip non-digits, check length
  if (!body.phoneNumber || typeof body.phoneNumber !== 'string') {
    errors.push('Please enter a valid phone number.');
  } else {
    const digits = body.phoneNumber.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 11) {
      errors.push('Please enter a valid US phone number.');
    }
  }

  // email
  if (!body.email || !validatorLib.isEmail(String(body.email))) {
    errors.push('Please enter a valid email address.');
  }

  // streetAddress
  if (!body.streetAddress || String(body.streetAddress).trim().length < 3) {
    errors.push('Please enter your property address.');
  }

  // city
  if (!body.city || String(body.city).trim().length < 2) {
    errors.push('Please enter the city.');
  }

  // state
  if (!body.state || !US_STATES.includes(String(body.state).toUpperCase())) {
    errors.push('Please select a valid US state.');
  }

  // zipCode
  if (!body.zipCode || !/^\d{5}(-\d{4})?$/.test(String(body.zipCode).trim())) {
    errors.push('Please enter a valid ZIP code.');
  }

  // propertySizeValue
  const sizeVal = Number(body.propertySizeValue);
  if (!body.propertySizeValue || isNaN(sizeVal) || sizeVal <= 0) {
    errors.push('Please enter a valid property size.');
  }

  // propertySizeUnit
  if (!body.propertySizeUnit || !['acres', 'sqft'].includes(body.propertySizeUnit)) {
    errors.push('Please select acres or square feet.');
  }

  // hasStructures
  if (body.hasStructures === undefined || body.hasStructures === null) {
    errors.push('Please indicate if the property has structures.');
  }

  // roadAccess
  if (!body.roadAccess || !['direct', 'easement', 'none'].includes(body.roadAccess)) {
    errors.push('Please select road access type.');
  }

  // reasonForSelling
  if (!body.reasonForSelling || String(body.reasonForSelling).trim().length < 2) {
    errors.push('Please tell us why you are selling.');
  }

  // timeline
  if (!body.timeline || !['asap', '1-3months', '3-6months', 'no-rush'].includes(body.timeline)) {
    errors.push('Please select your selling timeline.');
  }

  // amountOwed
  if (body.amountOwed === undefined || body.amountOwed === null) {
    errors.push('Please indicate if anything is owed on the property.');
  }

  if (errors.length > 0) {
    return res.status(400).json({ success: false, message: errors[0], errors });
  }

  // Sanitize string fields
  req.body.fullName = sanitize(body.fullName);
  req.body.email = validatorLib.normalizeEmail(body.email);
  req.body.phoneNumber = body.phoneNumber.replace(/\D/g, '');
  req.body.streetAddress = sanitize(body.streetAddress);
  req.body.city = sanitize(body.city);
  req.body.state = String(body.state).toUpperCase().substring(0, 2);
  req.body.zipCode = sanitize(body.zipCode);
  if (body.parcelId) req.body.parcelId = sanitize(body.parcelId);
  if (body.structureDescription) req.body.structureDescription = sanitize(body.structureDescription);
  if (body.reasonOtherDescription) req.body.reasonOtherDescription = sanitize(body.reasonOtherDescription);
  if (body.highestOfferAmount) req.body.highestOfferAmount = sanitize(body.highestOfferAmount);
  if (body.amountOwedDescription) req.body.amountOwedDescription = sanitize(body.amountOwedDescription);

  next();
}

module.exports = { validateLeadData };
