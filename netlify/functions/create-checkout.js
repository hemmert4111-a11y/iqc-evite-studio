import Stripe from 'stripe';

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

  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    return {
      statusCode: 500,
      headers: JSON_HEADERS,
      body: JSON.stringify({ error: 'STRIPE_SECRET_KEY is not configured.' }),
    };
  }

  let payload;
  try {
    payload = JSON.parse(event.body || '{}');
  } catch {
    return {
      statusCode: 400,
      headers: JSON_HEADERS,
      body: JSON.stringify({ error: 'Invalid JSON body.' }),
    };
  }

  const eviteId = typeof payload.eviteId === 'string' ? payload.eviteId.trim() : '';
  if (!eviteId) {
    return {
      statusCode: 400,
      headers: JSON_HEADERS,
      body: JSON.stringify({ error: 'Missing required field: eviteId.' }),
    };
  }

  const origin =
    event.headers?.origin ||
    event.headers?.Origin ||
    process.env.URL ||
    'http://localhost:5173';

  const stripe = new Stripe(secretKey);

  try {
    const encodedId = encodeURIComponent(eviteId);
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      client_reference_id: eviteId,
      metadata: {
        evite_id: eviteId,
      },
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: 'usd',
            unit_amount: 199,
            product_data: {
              name: 'Custom Digital E-Vite Unlock',
              description:
                'Removes preview watermark and unlocks 3x high-resolution PNG download.',
            },
          },
        },
      ],
      success_url: `${origin}/?id=${encodedId}&payment=success`,
      cancel_url: `${origin}/?id=${encodedId}`,
    });

    return {
      statusCode: 200,
      headers: JSON_HEADERS,
      body: JSON.stringify({ url: session.url }),
    };
  } catch (err) {
    console.error('Stripe create-checkout error:', err);
    return {
      statusCode: 500,
      headers: JSON_HEADERS,
      body: JSON.stringify({
        error: err instanceof Error ? err.message : 'Unable to create Stripe Checkout session.',
      }),
    };
  }
};
