export const EVITE_PRICE_CENTS = 999;
export const EVITE_PRICE_DISPLAY = '$9.99';

export interface CheckoutSessionResult {
  mode: 'stripe' | 'error';
  checkoutUrl?: string;
  message?: string;
}

/**
 * Calls the Netlify Function at /api/create-checkout (routed via netlify.toml
 * to /.netlify/functions/create-checkout) with { eviteId } and returns the
 * Stripe Checkout Session URL.
 */
export async function startStripeCheckout(
  eviteId: string
): Promise<CheckoutSessionResult> {
  const endpoint =
    import.meta.env.VITE_CHECKOUT_ENDPOINT || '/api/create-checkout';

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ eviteId }),
    });

    const contentType = response.headers.get('content-type') ?? '';
    const isJson = contentType.includes('application/json');

    if (response.ok && isJson) {
      const data = (await response.json()) as { url?: string };
      if (data.url) {
        return { mode: 'stripe', checkoutUrl: data.url };
      }
    }

    if (isJson) {
      const errData = (await response.json()) as { error?: string };
      return {
        mode: 'error',
        message:
          errData.error ||
          'Unable to start Stripe Checkout. Please try again in a moment.',
      };
    }
  } catch {
    // Network error or local Vite server without Netlify Functions attached
  }

  return {
    mode: 'error',
    message:
      'Stripe Checkout endpoint (/api/create-checkout) is unavailable in plain Vite dev. Run with `netlify dev` or deploy to Netlify, or use the local Sandbox Test button below.',
  };
}
