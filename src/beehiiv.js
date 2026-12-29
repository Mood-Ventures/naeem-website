// Beehiiv is the intended list for /gift, blog Daily Protocol signups, and /start.
// D1 stays the backup. This module never logs emails or API keys.

const DEFAULT_PUBLICATION_ID = 'pub_b9acb5d5-cfa2-4e4b-9406-817393940850';
const API_BASE = 'https://api.beehiiv.com/v2';

export function beehiivConfigured(env) {
  return Boolean(apiKey(env) && publicationId(env));
}

export async function subscribeToBeehiiv(env, person) {
  if (!beehiivConfigured(env)) {
    throw new Error('Beehiiv is not configured');
  }

  const publication = publicationId(env);
  const customFields = [];
  if (person.firstName) customFields.push({ name: 'First Name', value: person.firstName });
  if (person.customFields) {
    for (const field of person.customFields) {
      if (field && field.name && field.value != null && String(field.value) !== '') {
        customFields.push({ name: field.name, value: String(field.value) });
      }
    }
  }

  const created = await beehiiv(env, 'POST', `/publications/${publication}/subscriptions`, {
    email: person.email,
    reactivate_existing: true,
    // Kit previously sent the Daily Protocol welcome sequence on signup.
    send_welcome_email: true,
    utm_source: 'website',
    utm_medium: 'website',
    utm_campaign: person.campaign || 'site-signup',
    referring_site: person.source ? `https://naeemmood.com${person.source}` : 'https://naeemmood.com/',
    custom_fields: customFields,
  });

  const subscriptionId = created && created.data && created.data.id;
  const tags = Array.isArray(person.tags) ? person.tags.filter(Boolean) : [];
  if (subscriptionId && tags.length) {
    await beehiiv(
      env,
      'POST',
      `/publications/${publication}/subscriptions/${subscriptionId}/tags`,
      { tags }
    );
  }

  return subscriptionId || true;
}

function apiKey(env) {
  return typeof env.BEEHIIV_API_KEY === 'string' ? env.BEEHIIV_API_KEY.trim() : '';
}

function publicationId(env) {
  const value = typeof env.BEEHIIV_PUBLICATION_ID === 'string' ? env.BEEHIIV_PUBLICATION_ID.trim() : '';
  return value || DEFAULT_PUBLICATION_ID;
}

async function beehiiv(env, method, path, body) {
  const res = await fetch(API_BASE + path, {
    method,
    headers: {
      Authorization: `Bearer ${apiKey(env)}`,
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { error: 'Beehiiv returned a non-JSON response' };
    }
  }
  if (!res.ok) {
    const message = (data && (data.message || data.error)) || `Beehiiv HTTP ${res.status}`;
    throw new Error(String(message).slice(0, 300));
  }
  return data || {};
}
