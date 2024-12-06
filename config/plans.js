// What each paid plan allows. The Stripe price ids differ between test and
// live mode, so they come from the environment.
const plans = {
  single: { priceId: process.env.STRIPE_PRICE_SINGLE, propertyLimit: 1 },
  small: { priceId: process.env.STRIPE_PRICE_SMALL, propertyLimit: 3 },
  portfolio: { priceId: process.env.STRIPE_PRICE_PORTFOLIO, propertyLimit: 5 },
};

// Early-access hosts are given a code that unlocks this instead of paying.
const EARLY_ACCESS_PROPERTY_LIMIT = 10;

module.exports = { plans, EARLY_ACCESS_PROPERTY_LIMIT };
