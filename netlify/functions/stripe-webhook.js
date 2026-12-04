import Stripe from 'stripe';
import { createClient } from '@supabase/supabase-js';

const JSON_HEADERS = {
  'Content-Type': 'application/json',
};

export const handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers: JSON_HEADERS,
      body: JSON.stringify({ error: 'Method not allowed' }),
    };
  }

  const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  const missingVars = [];
  if (!stripeSecretKey) missingVars.push('STRIPE_SECRET_KEY');
  if (!webhookSecret) missingVars.push('STRIPE_WEBHOOK_SECRET');
  if (!supabaseUrl) missingVars.push('VITE_SUPABASE_URL / SUPABASE_URL');
  if (!supabaseServiceKey) missingVars.push('SUPABASE_SERVICE_ROLE_KEY');

  if (missingVars.length > 0) {
    console.error(
      `[stripe-webhook] Missing required environment variables: ${missingVars.join(', ')}`
    );
    return {
      statusCode: 500,
      headers: JSON_HEADERS,
      body: JSON.stringify({
        error: `Missing server environment variables: ${missingVars.join(', ')}`,
      }),
    };
  }

  const sig =
    event.headers?.['stripe-signature'] || event.headers?.['Stripe-Signature'];
  if (!sig) {
    console.error('[stripe-webhook] Missing stripe-signature header on incoming request.');
    return {
      statusCode: 400,
      headers: JSON_HEADERS,
      body: JSON.stringify({ error: 'Missing stripe-signature header.' }),
    };
  }

  const rawBody = event.isBase64Encoded
    ? Buffer.from(event.body || '', 'base64').toString('utf8')
    : event.body || '';

  const stripe = new Stripe(stripeSecretKey);

  let stripeEvent;
  try {
    stripeEvent = stripe.webhooks.constructEvent(rawBody, sig, webhookSecret);
  } catch (err) {
    console.error(
      '[stripe-webhook] Stripe signature verification failed:',
      err instanceof Error ? err.message : err
    );
    return {
      statusCode: 400,
      headers: JSON_HEADERS,
      body: JSON.stringify({ error: 'Webhook signature verification failed.' }),
    };
  }

  if (stripeEvent.type === 'checkout.session.completed') {
    const session = stripeEvent.data.object;
    const eviteId = session.metadata?.evite_id || session.client_reference_id;

    if (!eviteId) {
      console.error(
        `[stripe-webhook] checkout.session.completed (${session.id}) missing metadata.evite_id and client_reference_id.`
      );
      return {
        statusCode: 400,
        headers: JSON_HEADERS,
        body: JSON.stringify({ error: 'Missing evite_id on Checkout Session.' }),
      };
    }

    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const { data, error } = await supabaseAdmin
      .from('evites')
      .update({
        is_paid: true,
        updated_at: new Date().toISOString(),
      })
      .eq('id', eviteId)
      .select('id, is_paid');

    if (error) {
      console.error(
        `[stripe-webhook] Supabase update failed for evite_id=${eviteId}:`,
        error.message,
        error
      );
      return {
        statusCode: 500,
        headers: JSON_HEADERS,
        body: JSON.stringify({ error: 'Database update failed.' }),
      };
    }

    if (!data || data.length === 0) {
      console.error(
        `[stripe-webhook] No evites row matched id=${eviteId} during checkout.session.completed.`
      );
    } else {
      console.log(`[stripe-webhook] Unlocked evite id=${eviteId} (is_paid=true).`);
    }
  }

  return {
    statusCode: 200,
    headers: JSON_HEADERS,
    body: JSON.stringify({ received: true }),
  };
};
