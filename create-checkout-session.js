// api/create-checkout-session.js
// This runs on Vercel's servers, NOT in the browser.
// It uses the Stripe SECRET key (set as an environment variable in Vercel, never in this file).

const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

module.exports = async (req, res) => {
  // Allow requests from your website (CORS)
  res.setHeader('Access-Control-Allow-Origin', 'https://myinwell.com');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { amount } = req.body;

    // Validate the amount: must be a number, at least $1, no more than $10,000
    // (sanity ceiling to avoid mistyped amounts like $100000)
    const parsedAmount = parseFloat(amount);
    if (!parsedAmount || isNaN(parsedAmount) || parsedAmount < 1 || parsedAmount > 10000) {
      return res.status(400).json({ error: 'Invalid donation amount' });
    }

    // Stripe expects amounts in cents, as an integer
    const amountInCents = Math.round(parsedAmount * 100);

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'payment',
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: 'Donation to Inwell',
              description: 'Thank you for supporting Inwell.',
            },
            unit_amount: amountInCents,
          },
          quantity: 1,
        },
      ],
      success_url: 'https://myinwell.com/donate-success.html',
      cancel_url: 'https://myinwell.com/donate.html',
    });

    return res.status(200).json({ url: session.url });
  } catch (err) {
    console.error('Stripe session creation error:', err);
    return res.status(500).json({ error: 'Something went wrong. Please try again.' });
  }
};
