const { PAYMENT_METHODS, PAYMENT_STATUS } = require('../domain/constants');
const { AppError } = require('../domain/validators');

const paymentService = {
  getAvailableOptions() {
    return {
      current: [
        { code: PAYMENT_METHODS.CASH, label: 'Cash Payment', enabled: true, description: 'Pay by cash on pickup or delivery' },
        { code: PAYMENT_METHODS.UPI, label: 'UPI Payment', enabled: true, description: 'Pay via GPay / PhonePe / Paytm / BHIM UPI' },
        { code: PAYMENT_METHODS.MARK_AS_PAID, label: 'Mark As Paid', enabled: true, description: 'Record direct instant settlement' },
      ],
      future: [
        {
          code: PAYMENT_METHODS.RAZORPAY,
          label: 'Razorpay',
          enabled: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
          cloudReady: true,
        },
        {
          code: PAYMENT_METHODS.STRIPE,
          label: 'Stripe',
          enabled: Boolean(process.env.STRIPE_SECRET_KEY),
          cloudReady: true,
        },
        {
          code: PAYMENT_METHODS.CASHFREE,
          label: 'Cashfree',
          enabled: Boolean(process.env.CASHFREE_APP_ID && process.env.CASHFREE_SECRET_KEY),
          cloudReady: true,
        },
      ],
    };
  },

  resolvePaymentState(paymentMethod, paymentReference = null) {
    const method = String(paymentMethod || PAYMENT_METHODS.CASH).toUpperCase();
    const now = new Date().toISOString();

    if (method === PAYMENT_METHODS.CASH) {
      return {
        paymentMethod: PAYMENT_METHODS.CASH,
        paymentStatus: PAYMENT_STATUS.PENDING,
        paymentReference: paymentReference || null,
        paidAt: null,
      };
    }

    if (method === PAYMENT_METHODS.UPI) {
      const hasRef = Boolean(paymentReference && String(paymentReference).trim());
      return {
        paymentMethod: PAYMENT_METHODS.UPI,
        paymentStatus: hasRef ? PAYMENT_STATUS.PAID : PAYMENT_STATUS.PENDING,
        paymentReference: hasRef ? String(paymentReference).trim() : null,
        paidAt: hasRef ? now : null,
      };
    }

    if (method === PAYMENT_METHODS.MARK_AS_PAID) {
      return {
        paymentMethod: PAYMENT_METHODS.MARK_AS_PAID,
        paymentStatus: PAYMENT_STATUS.PAID,
        paymentReference: paymentReference || `PAID-${Date.now()}`,
        paidAt: now,
      };
    }

    if ([PAYMENT_METHODS.RAZORPAY, PAYMENT_METHODS.STRIPE, PAYMENT_METHODS.CASHFREE].includes(method)) {
      throw new AppError(
        `${method} online gateway is pre-wired for Cloud Mode. Configure ${method} keys in .env or choose Cash / UPI / Mark As Paid.`,
        400
      );
    }

    throw new AppError(`Unsupported payment method: ${method}`, 400);
  },
};

module.exports = paymentService;
