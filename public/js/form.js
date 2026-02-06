/**
 * Lead capture form handler
 */
document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('leadForm');
  const formBody = document.getElementById('formBody');
  const formSuccess = document.getElementById('formSuccess');
  const submitBtn = document.getElementById('submitBtn');
  let submitted = false;

  // ===== Conditional field toggling =====
  setupConditionalFields();

  // ===== Real-time validation on blur =====
  form.querySelectorAll('input, select, textarea').forEach((el) => {
    el.addEventListener('blur', () => {
      if (el.name) {
        const error = Validation.validateField(el.name, el.value);
        Validation.markField(el, error);
      }
    });
    // Clear error on input
    el.addEventListener('input', () => {
      if (el.classList.contains('is-invalid')) {
        const error = Validation.validateField(el.name, el.value);
        Validation.markField(el, error);
      }
    });
  });

  // Radio buttons need special handling
  form.querySelectorAll('input[type="radio"]').forEach((el) => {
    el.addEventListener('change', () => {
      // Clear errors for the radio group
      const groupName = el.name;
      const field = el.closest('.form-field');
      if (field) {
        const errorEl = field.querySelector('.field-error');
        if (errorEl) {
          errorEl.textContent = '';
          errorEl.classList.remove('visible');
        }
      }
    });
  });

  // ===== Form submission =====
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (submitted) return;

    const formData = collectFormData();
    const errors = Validation.validateAll(formData);

    // Show errors
    clearAllErrors();
    if (Object.keys(errors).length > 0) {
      showValidationErrors(errors);
      // Scroll to first error
      const firstErrorField = document.querySelector('.is-invalid');
      if (firstErrorField) {
        firstErrorField.scrollIntoView({ behavior: 'smooth', block: 'center' });
        firstErrorField.focus();
      }
      return;
    }

    // Submit
    setLoading(true);

    try {
      const response = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const result = await response.json();

      if (response.ok && result.success) {
        submitted = true;
        showSuccess(formData.fullName, formData.email);
      } else {
        showNotification(result.message || 'Something went wrong. Please try again.', 'error');
        setLoading(false);
      }
    } catch (err) {
      showNotification('Network error. Please check your connection and try again.', 'error');
      setLoading(false);
    }
  });

  // ===== Helper functions =====

  function collectFormData() {
    const fd = {};

    // Text inputs
    fd.fullName = val('fullName');
    fd.phoneNumber = val('phoneNumber');
    fd.email = val('email');
    fd.streetAddress = val('streetAddress');
    fd.city = val('city');
    fd.state = val('state');
    fd.zipCode = val('zipCode');
    fd.parcelId = val('parcelId') || null;
    fd.propertySizeValue = val('propertySizeValue');
    fd.propertySizeUnit = val('propertySizeUnit');

    // Radios
    fd.hasStructures = radioVal('hasStructures') === 'true';
    fd.structureDescription = val('structureDescription') || null;
    fd.roadAccess = radioVal('roadAccess');
    fd.reasonForSelling = val('reasonForSelling');
    fd.reasonOtherDescription = val('reasonOtherDescription') || null;
    fd.timeline = radioVal('timeline');
    fd.hasOtherOffers = radioVal('hasOtherOffers') === 'true';
    fd.highestOfferAmount = val('highestOfferAmount') || null;
    fd.amountOwed = radioVal('amountOwed') === 'true';
    fd.amountOwedDescription = val('amountOwedDescription') || null;

    // Checkboxes
    fd.utilities = checkboxVals('utilities');
    fd.propertyIssues = checkboxVals('propertyIssues');
    fd.zoning = val('zoning') || null;

    return fd;
  }

  function val(name) {
    const el = form.querySelector(`[name="${name}"]`);
    return el ? el.value.trim() : '';
  }

  function radioVal(name) {
    const checked = form.querySelector(`input[name="${name}"]:checked`);
    return checked ? checked.value : '';
  }

  function checkboxVals(name) {
    return Array.from(form.querySelectorAll(`input[name="${name}"]:checked`)).map((el) => el.value);
  }

  function showValidationErrors(errors) {
    for (const [name, msg] of Object.entries(errors)) {
      const el = form.querySelector(`[name="${name}"]`);
      if (el) {
        Validation.markField(el, msg);
      } else {
        // For radio groups, find the field container
        const container = form.querySelector(`[data-field="${name}"]`);
        if (container) {
          const errorEl = container.querySelector('.field-error');
          if (errorEl) {
            errorEl.textContent = msg;
            errorEl.classList.add('visible');
          }
        }
      }
    }
  }

  function clearAllErrors() {
    form.querySelectorAll('.is-invalid').forEach((el) => el.classList.remove('is-invalid'));
    form.querySelectorAll('.field-error.visible').forEach((el) => {
      el.textContent = '';
      el.classList.remove('visible');
    });
  }

  function setLoading(loading) {
    if (loading) {
      submitBtn.classList.add('loading');
      submitBtn.disabled = true;
    } else {
      submitBtn.classList.remove('loading');
      submitBtn.disabled = false;
    }
  }

  function showSuccess(name, email) {
    formBody.style.display = 'none';
    formSuccess.classList.add('visible');
    const nameEl = formSuccess.querySelector('.user-name');
    const emailEl = formSuccess.querySelector('.user-email');
    if (nameEl) nameEl.textContent = name.split(' ')[0];
    if (emailEl) emailEl.textContent = email;

    // Scroll to success message
    formSuccess.scrollIntoView({ behavior: 'smooth', block: 'center' });

    // Track conversion
    if (typeof gtag === 'function') {
      gtag('event', 'lead_form_submit', { event_category: 'lead', event_label: 'form_submission' });
    }
  }

  function showNotification(message, type) {
    const notif = document.getElementById('notification');
    notif.textContent = message;
    notif.className = 'notification ' + type;
    // Force reflow
    notif.offsetHeight;
    notif.classList.add('visible');
    setTimeout(() => notif.classList.remove('visible'), 5000);
  }

  function setupConditionalFields() {
    // Structures conditional
    form.querySelectorAll('input[name="hasStructures"]').forEach((radio) => {
      radio.addEventListener('change', () => {
        toggle('structureField', radio.value === 'true');
      });
    });

    // Other reason conditional
    const reasonSelect = form.querySelector('[name="reasonForSelling"]');
    if (reasonSelect) {
      reasonSelect.addEventListener('change', () => {
        toggle('reasonOtherField', reasonSelect.value === 'other');
      });
    }

    // Other offers conditional
    form.querySelectorAll('input[name="hasOtherOffers"]').forEach((radio) => {
      radio.addEventListener('change', () => {
        toggle('offerAmountField', radio.value === 'true');
      });
    });

    // Amount owed conditional
    form.querySelectorAll('input[name="amountOwed"]').forEach((radio) => {
      radio.addEventListener('change', () => {
        toggle('amountOwedField', radio.value === 'true');
      });
    });
  }

  function toggle(id, show) {
    const el = document.getElementById(id);
    if (el) {
      el.classList.toggle('visible', show);
    }
  }
});
