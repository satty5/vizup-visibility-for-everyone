const { put } = require('@vercel/blob');
const { Resend } = require('resend');
const { randomUUID } = require('crypto');

const RECIPIENTS = ['aimformedia@gmail.com'];

const FIELD_LABELS = {
  full_name: 'Full name',
  preferred_name: 'Preferred name',
  email: 'Email',
  phone: 'Phone',
  support_needed: 'Support needed',
  whatsapp_join: 'WhatsApp group',
  whatsapp_number: 'Phone on WhatsApp',
  biggest_challenge: 'Biggest challenge',
  contact_preference: 'Preferred contact method',
  contact_time: 'Best time to reach',
  language_preference: 'Language preference',
  urgency: 'Urgency',
  journey_stage: 'Journey stage',
  cancer_type: 'Cancer type',
  treatment_history: 'Treatment history',
  mentor_interest: 'Mentor interest',
  location: 'Location',
  age_range: 'Age range',
  story: 'Their story',
  referral_source: 'How they found us',
  consent: 'Consent',
};

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function pickSubmission(body) {
  return {
    full_name: String(body.full_name || '').trim(),
    preferred_name: String(body.preferred_name || '').trim(),
    email: String(body.email || '').trim(),
    phone: String(body.phone || '').trim(),
    support_needed: String(body.support_needed || '').trim(),
    whatsapp_join: String(body.whatsapp_join || '').trim(),
    whatsapp_number: String(body.whatsapp_number || '').trim(),
    biggest_challenge: String(body.biggest_challenge || '').trim(),
    contact_preference: String(body.contact_preference || '').trim(),
    contact_time: String(body.contact_time || '').trim(),
    language_preference: String(body.language_preference || '').trim(),
    urgency: String(body.urgency || '').trim(),
    journey_stage: String(body.journey_stage || 'Not specified').trim(),
    cancer_type: String(body.cancer_type || '').trim(),
    treatment_history: String(body.treatment_history || '').trim(),
    mentor_interest: String(body.mentor_interest || '').trim(),
    location: String(body.location || '').trim(),
    age_range: String(body.age_range || '').trim(),
    story: String(body.story || '').trim(),
    referral_source: String(body.referral_source || '').trim(),
    consent: String(body.consent || '').trim(),
  };
}

function validateSubmission(data) {
  if (!data.full_name) return 'Please enter your name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) return 'Please enter a valid email address.';
  if (!data.phone) return 'Please enter your phone number.';
  if (!data.support_needed) return 'Please choose at least one support option.';
  if (!data.contact_preference) return 'Please choose a preferred contact method.';
  if (!data.consent) return 'Consent is required.';
  return null;
}

function formatEmailHtml(record) {
  const rows = Object.entries(FIELD_LABELS)
    .map(([key, label]) => {
      const value = record[key];
      if (!value) return '';
      const display = key === 'story' || key === 'biggest_challenge'
        ? `<div style="white-space:pre-wrap;margin-top:4px;">${escapeHtml(value)}</div>`
        : escapeHtml(value);
      return `<tr><td style="padding:8px 12px 8px 0;vertical-align:top;font-weight:600;color:#5A3B7A;width:180px;">${label}</td><td style="padding:8px 0;color:#2A1D3A;">${display}</td></tr>`;
    })
    .filter(Boolean)
    .join('');

  return `
    <div style="font-family:Inter,Arial,sans-serif;max-width:640px;color:#2A1D3A;">
      <h2 style="color:#5A3B7A;margin:0 0 8px;">New support request</h2>
      <p style="color:#6B5880;margin:0 0 20px;">Submitted ${escapeHtml(record.submitted_at)} · ID ${escapeHtml(record.id)}</p>
      <table style="border-collapse:collapse;width:100%;">${rows}</table>
    </div>
  `.trim();
}

function formatEmailText(record) {
  return Object.entries(FIELD_LABELS)
    .map(([key, label]) => {
      const value = record[key];
      return value ? `${label}: ${value}` : null;
    })
    .filter(Boolean)
    .join('\n\n');
}

async function saveSubmission(record) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    console.warn('BLOB_READ_WRITE_TOKEN is not set; submission will not be persisted.');
    return false;
  }

  const path = `submissions/${record.submitted_at.slice(0, 10)}/${record.id}.json`;
  await put(path, JSON.stringify(record, null, 2), {
    access: 'private',
    contentType: 'application/json',
    addRandomSuffix: false,
  });
  return true;
}

async function sendNotification(record) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error('RESEND_API_KEY is not configured');
  }

  const resend = new Resend(apiKey);
  const from = process.env.FROM_EMAIL || 'Blossoming Beyond <onboarding@resend.dev>';

  const { data, error } = await resend.emails.send({
    from,
    to: RECIPIENTS,
    replyTo: record.email,
    subject: `New Support Request — ${record.full_name}`,
    html: formatEmailHtml(record),
    text: formatEmailText(record),
  });

  if (error) {
    throw new Error(`Resend error: ${JSON.stringify(error)}`);
  }

  return data;
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ error: 'Invalid request body.' });
    }
  }

  if (body?.website) {
    return res.status(200).json({ ok: true });
  }

  const data = pickSubmission(body);
  const validationError = validateSubmission(data);
  if (validationError) {
    return res.status(400).json({ error: validationError });
  }

  const record = {
    id: randomUUID(),
    submitted_at: new Date().toISOString(),
    ...data,
  };

  let saved = false;
  try {
    saved = await saveSubmission(record);
  } catch (error) {
    console.error('Failed to save submission:', error);
  }

  try {
    await sendNotification(record);
  } catch (error) {
    console.error('Failed to send notification email:', error);
    if (!saved) {
      return res.status(503).json({
        error: 'We could not deliver your request right now. Please call 888-726-6563 or email info@blossomingbeyond.org.',
      });
    }
  }

  return res.status(200).json({ ok: true, id: record.id, saved });
};
