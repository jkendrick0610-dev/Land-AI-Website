/**
 * Client-side form validation for Lead Capture Form
 */

const Validation = {
  patterns: {
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    phone: /^[\d\s()+-]{10,}$/,
    zip: /^\d{5}(-\d{4})?$/,
    fullName: /^.+\s+.+$/,
  },

  US_STATES: [
    'AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA',
    'HI','ID','IL','IN','IA','KS','KY','LA','ME','MD',
    'MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ',
    'NM','NY','NC','ND','OH','OK','OR','PA','RI','SC',
    'SD','TN','TX','UT','VT','VA','WA','WV','WI','WY','DC',
  ],

  validateField(name, value, formData) {
    switch (name) {
      case 'fullName':
        if (!value || !value.trim()) return 'Please enter your full name.';
        if (!this.patterns.fullName.test(value.trim())) return 'Please enter your first and last name.';
        return null;

      case 'phoneNumber':
        if (!value || !value.trim()) return 'Please enter a valid phone number.';
        const digits = value.replace(/\D/g, '');
        if (digits.length < 10 || digits.length > 11) return 'Please enter a valid US phone number.';
        return null;

      case 'email':
        if (!value || !this.patterns.email.test(value.trim())) return 'Please enter a valid email address.';
        return null;

      case 'streetAddress':
        if (!value || value.trim().length < 3) return 'Please enter your property address.';
        return null;

      case 'city':
        if (!value || value.trim().length < 2) return 'Please enter the city.';
        return null;

      case 'state':
        if (!value || !this.US_STATES.includes(value)) return 'Please select your state.';
        return null;

      case 'zipCode':
        if (!value || !this.patterns.zip.test(value.trim())) return 'Please enter a valid ZIP code.';
        return null;

      case 'propertySizeValue':
        if (!value || isNaN(Number(value)) || Number(value) <= 0) return 'Please enter a valid property size.';
        return null;

      case 'propertySizeUnit':
        if (!value || !['acres', 'sqft'].includes(value)) return 'Please select acres or square feet.';
        return null;

      case 'hasStructures':
        if (value === undefined || value === null || value === '') return 'Please indicate if the property has structures.';
        return null;

      case 'roadAccess':
        if (!value) return 'Please select road access type.';
        return null;

      case 'reasonForSelling':
        if (!value || value === '') return 'Please tell us why you are selling.';
        return null;

      case 'timeline':
        if (!value) return 'Please select your selling timeline.';
        return null;

      case 'amountOwed':
        if (value === undefined || value === null || value === '') return 'Please indicate if anything is owed on the property.';
        return null;

      default:
        return null;
    }
  },

  markField(el, error) {
    const field = el.closest('.form-field');
    if (!field) return;
    const errorEl = field.querySelector('.field-error');

    if (error) {
      el.classList.add('is-invalid');
      el.classList.remove('is-valid');
      if (errorEl) {
        errorEl.textContent = error;
        errorEl.classList.add('visible');
      }
    } else if (el.value && el.value.trim()) {
      el.classList.remove('is-invalid');
      el.classList.add('is-valid');
      if (errorEl) {
        errorEl.textContent = '';
        errorEl.classList.remove('visible');
      }
    } else {
      el.classList.remove('is-invalid', 'is-valid');
      if (errorEl) {
        errorEl.textContent = '';
        errorEl.classList.remove('visible');
      }
    }
  },

  validateAll(formData) {
    const required = [
      'fullName', 'phoneNumber', 'email',
      'streetAddress', 'city', 'state', 'zipCode',
      'propertySizeValue', 'propertySizeUnit',
      'hasStructures', 'roadAccess',
      'reasonForSelling', 'timeline', 'amountOwed',
    ];
    const errors = {};
    for (const name of required) {
      const error = this.validateField(name, formData[name], formData);
      if (error) errors[name] = error;
    }
    return errors;
  },
};
