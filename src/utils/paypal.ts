declare global {
  interface Window {
    paypal?: {
      HostedButtons?: (opts: { hostedButtonId: string }) => {
        render: (selector: string) => Promise<void> | void;
      };
    };
  }
}

export const DEFAULT_PAYPAL_BUTTON_ID =
  (import.meta.env.VITE_PAYPAL_HOSTED_BUTTON_ID || '').trim();
export const DEFAULT_PAYPAL_CLIENT_ID =
  (import.meta.env.VITE_PAYPAL_CLIENT_ID || '').trim();

export interface PayPalReturnInfo {
  isPaidReturn: boolean;
  transactionRef: string;
}

export interface ParsedPayPalEmbed {
  sdkClientId?: string;
  currency?: string;
  hostedButtonId?: string;
  fallbackCheckoutUrl?: string;
}

export function parsePayPalEmbedCode(part1Code: string, part2Code: string): ParsedPayPalEmbed {
  const out: ParsedPayPalEmbed = {};

  if (part1Code && part1Code.trim()) {
    const clientMatch = part1Code.match(/[?&]client-id=([^&"'\s>]+)/i);
    if (clientMatch?.[1]) {
      out.sdkClientId = decodeURIComponent(clientMatch[1]).trim();
    }
    const currencyMatch = part1Code.match(/[?&]currency=([^&"'\s>]+)/i);
    if (currencyMatch?.[1]) {
      out.currency = decodeURIComponent(currencyMatch[1]).trim().toUpperCase();
    }
  }

  if (part2Code && part2Code.trim()) {
    const buttonIdMatch =
      part2Code.match(/hostedButtonId\s*:\s*["']([A-Za-z0-9_-]+)["']/i) ||
      part2Code.match(/paypal-container-([A-Za-z0-9_-]+)/i);
    if (buttonIdMatch?.[1]) {
      out.hostedButtonId = buttonIdMatch[1].trim();
      out.fallbackCheckoutUrl = `https://www.paypal.com/ncp/payment/${encodeURIComponent(
        out.hostedButtonId
      )}`;
    }
  }

  return out;
}

export function formatPayPalPart1Snippet(sdkClientId: string, currency = 'USD'): string {
  return `<script \n  src="https://www.paypal.com/sdk/js?client-id=${sdkClientId}&components=hosted-buttons&disable-funding=venmo&currency=${currency}">\n</script>`;
}

export function formatPayPalPart2Snippet(hostedButtonId: string): string {
  return `<div id="paypal-container-${hostedButtonId}"></div>\n<script>\n  paypal.HostedButtons({\n    hostedButtonId: "${hostedButtonId}",\n  }).render("#paypal-container-${hostedButtonId}")\n</script>`;
}

export function detectPayPalReturnParams(): PayPalReturnInfo {
  if (typeof window === 'undefined') {
    return { isPaidReturn: false, transactionRef: '' };
  }
  try {
    const params = new URLSearchParams(window.location.search);
    const tx =
      params.get('tx') ||
      params.get('paymentId') ||
      params.get('orderID') ||
      params.get('token') ||
      '';
    const payerId = params.get('PayerID') || '';
    const st = (params.get('st') || '').toLowerCase();
    const paidFlag = params.get('paypal_paid') === '1' || params.get('paypal_paid') === 'true';

    if (tx || payerId || st === 'completed' || paidFlag) {
      const ref = tx || payerId || `PP-RETURN-${Date.now().toString(36).toUpperCase()}`;
      return { isPaidReturn: true, transactionRef: ref };
    }
  } catch {
    // ignore URL parsing errors
  }
  return { isPaidReturn: false, transactionRef: '' };
}

export function clearPayPalReturnParams(): void {
  if (typeof window === 'undefined' || !window.history?.replaceState) return;
  try {
    const url = new URL(window.location.href);
    [
      'tx',
      'st',
      'amt',
      'cc',
      'cm',
      'item_number',
      'token',
      'PayerID',
      'paymentId',
      'orderID',
      'paypal_paid',
    ].forEach((k) => url.searchParams.delete(k));
    window.history.replaceState({}, document.title, url.toString());
  } catch {
    // ignore
  }
}

function ensurePayPalSdkScript(sdkClientId: string, currency = 'USD'): Promise<boolean> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(false);
  }

  const expectedSrc = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(
    sdkClientId
  )}&components=hosted-buttons&disable-funding=venmo&currency=${encodeURIComponent(currency)}`;

  const existingScript = document.querySelector<HTMLScriptElement>(
    'script[src*="paypal.com/sdk/js"]'
  );

  if (existingScript && existingScript.src.includes(sdkClientId) && window.paypal?.HostedButtons) {
    return Promise.resolve(true);
  }

  return new Promise((resolve) => {
    try {
      if (existingScript && !existingScript.src.includes(sdkClientId)) {
        existingScript.remove();
        delete window.paypal;
      }

      if (!existingScript || !existingScript.src.includes(sdkClientId)) {
        const script = document.createElement('script');
        script.src = expectedSrc;
        script.async = true;
        script.onload = () => resolve(Boolean(window.paypal?.HostedButtons));
        script.onerror = () => resolve(false);
        document.head.appendChild(script);
      } else {
        const timeout = setTimeout(() => resolve(Boolean(window.paypal?.HostedButtons)), 2500);
        existingScript.addEventListener('load', () => {
          clearTimeout(timeout);
          resolve(Boolean(window.paypal?.HostedButtons));
        });
        existingScript.addEventListener('error', () => {
          clearTimeout(timeout);
          resolve(false);
        });
      }
    } catch {
      resolve(false);
    }
  });
}

export async function initPayPalHostedButton(
  containerId = `paypal-container-${DEFAULT_PAYPAL_BUTTON_ID}`,
  hostedButtonId = DEFAULT_PAYPAL_BUTTON_ID,
  sdkClientId = DEFAULT_PAYPAL_CLIENT_ID,
  currency = 'USD',
  onPaymentApproved?: (transactionRef: string) => void
): Promise<{ rendered: boolean; reason?: string; cleanup?: () => void }> {
  const container = document.getElementById(containerId);
  if (!container) {
    return { rendered: false, reason: 'Container element not found.' };
  }
  if (!hostedButtonId || !sdkClientId) {
    return {
      rendered: false,
      reason: 'PayPal button credentials are not configured yet. Configure VITE_PAYPAL_* secrets or set them in Admin Panel.',
    };
  }

  const sdkReady = await ensurePayPalSdkScript(sdkClientId, currency);
  if (!sdkReady || !window.paypal || !window.paypal.HostedButtons) {
    return {
      rendered: false,
      reason: 'PayPal Hosted Buttons SDK did not load in this frame.',
    };
  }

  let messageListener: ((event: MessageEvent) => void) | undefined;

  try {
    container.innerHTML = '';

    if (onPaymentApproved) {
      messageListener = (event: MessageEvent) => {
        try {
          if (
            typeof event.origin === 'string' &&
            (event.origin.includes('paypal.com') || event.origin.includes('paypalobjects.com'))
          ) {
            const payload =
              typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
            const serialized = JSON.stringify(payload || {}).toLowerCase();
            const isSuccessSignal =
              serialized.includes('onapprove') ||
              serialized.includes('payment_complete') ||
              serialized.includes('order_complete') ||
              serialized.includes('checkout_complete') ||
              serialized.includes('"status":"completed"');
            if (isSuccessSignal) {
              const ref =
                payload?.orderID ||
                payload?.paymentID ||
                payload?.transactionId ||
                payload?.data?.orderID ||
                `PP-AUTO-${Date.now().toString(36).toUpperCase()}`;
              onPaymentApproved(String(ref));
            }
          }
        } catch {
          // ignore non-JSON PayPal internal messages
        }
      };
      window.addEventListener('message', messageListener);
    }

    const instance = window.paypal.HostedButtons({
      hostedButtonId,
    });
    await Promise.resolve(instance.render(`#${containerId}`));
    return {
      rendered: true,
      cleanup: () => {
        if (messageListener) {
          window.removeEventListener('message', messageListener);
        }
      },
    };
  } catch (error) {
    if (messageListener) {
      window.removeEventListener('message', messageListener);
    }
    return {
      rendered: false,
      reason: error instanceof Error ? error.message : 'PayPal checkout blocked in embedded preview.',
    };
  }
}
