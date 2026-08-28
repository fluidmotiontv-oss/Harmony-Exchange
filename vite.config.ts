import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, Plugin} from 'vite';

function paypalOrdersApiPlugin(): Plugin {
  return {
    name: 'paypal-orders-api',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url || '';

        // POST /api/orders (PayPal Orders V2 API)
        if (req.method === 'POST' && url === '/api/orders') {
          let body = '';
          req.on('data', (chunk) => { body += chunk; });
          req.on('end', () => {
            let parsed: any = {};
            try { parsed = JSON.parse(body); } catch (_) {}

            const orderId = `PAYID-GPAY-${Math.random().toString(36).substring(2, 9).toUpperCase()}-${Date.now().toString().slice(-4)}`;
            const purchaseUnit = parsed.purchase_units?.[0] || {};
            const amount = purchaseUnit.amount?.value || '10.00';
            const currency = purchaseUnit.amount?.currency_code || 'USD';

            const order = {
              id: orderId,
              status: 'CREATED',
              intent: 'CAPTURE',
              purchase_units: [
                {
                  reference_id: 'default',
                  amount: {
                    currency_code: currency,
                    value: amount
                  },
                  payee: {
                    email_address: process.env.VITE_PAYPAL_MERCHANT_EMAIL || 'fluidmotiontv@gmail.com'
                  }
                }
              ],
              create_time: new Date().toISOString(),
              links: [
                {
                  href: `https://api.sandbox.paypal.com/v2/checkout/orders/${orderId}`,
                  rel: 'self',
                  method: 'GET'
                }
              ]
            };

            res.setHeader('Content-Type', 'application/json');
            res.statusCode = 200;
            res.end(JSON.stringify(order));
          });
          return;
        }

        // POST /api/orders/:orderID/capture
        if (req.method === 'POST' && url.startsWith('/api/orders/') && url.endsWith('/capture')) {
          const match = url.match(/\/api\/orders\/([^\/]+)\/capture/);
          const orderId = match ? match[1] : 'PAYID-CAPTURED';

          const captureResponse = {
            id: orderId,
            status: 'COMPLETED',
            payment_source: {
              google_pay: {
                card: {
                  last_digits: '4242',
                  type: 'VISA',
                  authentication_result: {
                    liability_shift: 'POSSIBLE',
                    three_d_secure: {
                      authentication_status: 'YES'
                    }
                  }
                }
              }
            },
            purchase_units: [
              {
                payments: {
                  captures: [
                    {
                      id: `CAPTURE-${Math.random().toString(36).substring(2, 9).toUpperCase()}`,
                      status: 'COMPLETED'
                    }
                  ]
                }
              }
            ],
            capture: {
              id: `CAPTURE-${Math.random().toString(36).substring(2, 9).toUpperCase()}`,
              status: 'COMPLETED'
            }
          };

          res.setHeader('Content-Type', 'application/json');
          res.statusCode = 200;
          res.end(JSON.stringify(captureResponse));
          return;
        }

        // GET /api/paypal/config
        if (req.method === 'GET' && url === '/api/paypal/config') {
          res.setHeader('Content-Type', 'application/json');
          res.statusCode = 200;
          res.end(JSON.stringify({
            clientId: process.env.VITE_PAYPAL_CLIENT_ID || 'test',
            merchantEmail: process.env.VITE_PAYPAL_MERCHANT_EMAIL || 'fluidmotiontv@gmail.com',
            environment: 'sandbox',
            googlePaySupported: true
          }));
          return;
        }

        next();
      });
    }
  };
}

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss(), paypalOrdersApiPlugin()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
