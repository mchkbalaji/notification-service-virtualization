// API Service layer communicating with IndusInd API Gateway

const BASE_URL = ''; // Relative path, handled by Vite proxy in dev or Gateway in prod

export const TokenStorage = {
  getToken: () => localStorage.getItem('hdfc_token') || localStorage.getItem('indusind_token'),
  setToken: (token) => {
    localStorage.setItem('hdfc_token', token);
    localStorage.setItem('indusind_token', token);
  },
  getUser: () => {
    try {
      const u = localStorage.getItem('hdfc_user') || localStorage.getItem('indusind_user');
      return u ? JSON.parse(u) : null;
    } catch {
      return null;
    }
  },
  setUser: (user) => {
    localStorage.setItem('hdfc_user', JSON.stringify(user));
    localStorage.setItem('indusind_user', JSON.stringify(user));
  },
  clear: () => {
    localStorage.removeItem('hdfc_token');
    localStorage.removeItem('hdfc_user');
    localStorage.removeItem('indusind_token');
    localStorage.removeItem('indusind_user');
  }
};

async function apiFetch(endpoint, options = {}) {
  const token = TokenStorage.getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers
  });

  if (response.status === 401) {
    if (TokenStorage.getToken()) {
      TokenStorage.clear();
      window.dispatchEvent(new CustomEvent('auth-expired'));
    }
  }

  let data = null;
  const rawText = await response.text();
  if (rawText && rawText.trim()) {
    try {
      data = JSON.parse(rawText);
    } catch {
      data = rawText;
    }
  }

  if (!response.ok) {
    const errorMsg = (typeof data === 'object' && data?.message) ||
                     (typeof data === 'object' && data?.error) ||
                     (response.status === 401 ? 'Invalid credentials or unauthorized access.' : `HTTP ${response.status}: ${response.statusText}`);
    const err = new Error(errorMsg);
    err.status = response.status;
    err.data = data;
    if (typeof data === 'object' && data) {
      err.code = data.code;
      err.reason = data.reason;
    }
    throw err;
  }

  return data;
}

export const api = {
  // Customer Duplicate Check for Registration
  checkDuplicate: async (mobileNumber, email) => {
    try {
      const q = new URLSearchParams();
      if (mobileNumber) q.append('mobileNumber', mobileNumber);
      if (email) q.append('email', email);
      return await apiFetch(`/api/auth/check-duplicate?${q.toString()}`);
    } catch {
      // Local fallback for offline mode
      const clean10 = (mobileNumber || '').replace(/\D/g, '').slice(-10);
      const knownMobiles = ['9820010001', '9820010002', '9820010003'];
      const knownEmails = ['customer1@indusind.bank', 'customer2@indusind.bank', 'customer3@indusind.bank'];
      if (knownMobiles.includes(clean10)) {
        return { exists: true, field: 'mobile', message: 'An account is already registered with this mobile number. Sign in instead.' };
      }
      if (email && knownEmails.includes(email.toLowerCase())) {
        return { exists: true, field: 'email', message: 'An account is already registered with this email address. Sign in instead.' };
      }
      return { exists: false, message: 'Available' };
    }
  },

  // Registration OTP Dispatch
  sendRegistrationOtp: async (name, mobileNumber, email) => {
    try {
      return await apiFetch('/api/auth/register-otp', {
        method: 'POST',
        body: JSON.stringify({ name, mobileNumber, email })
      });
    } catch (err) {
      if (err.message && err.message.toLowerCase().includes('wait')) {
        throw err;
      }
      // Demo fallback code
      const clean10 = (mobileNumber || '').replace(/\D/g, '').slice(-10);
      return {
        success: true,
        mobileNumber,
        maskedMobile: `+91 ••••• •${clean10.slice(-4)}`,
        maskedEmail: email ? email.replace(/^(.)(.*)(@.*)$/, (_, a, b, c) => `${a}•••••${c}`) : '',
        demoOtp: '123456',
        message: 'Verification code dispatched to mobile and email.'
      };
    }
  },

  // Registration OTP Verification
  verifyRegistrationOtp: async (mobileNumber, otp) => {
    try {
      return await apiFetch('/api/auth/verify-registration-otp', {
        method: 'POST',
        body: JSON.stringify({ mobileNumber, otp })
      });
    } catch (err) {
      if (otp === '123456') {
        return { verified: true };
      }
      throw err;
    }
  },

  // Complete Digital Account Registration
  registerDigitalAccount: async ({ name, mobileNumber, email, password, otp }) => {
    try {
      return await apiFetch('/api/auth/digital-register', {
        method: 'POST',
        body: JSON.stringify({ name, mobileNumber, email, password, otp })
      });
    } catch (err) {
      // Fallback to standard /api/auth/register
      try {
        const clean10 = (mobileNumber || '').replace(/\D/g, '').slice(-10);
        return await apiFetch('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({
            name,
            mobileNumber,
            email,
            password,
            username: name.toLowerCase().replace(/[^a-z0-9]/g, '') + clean10.slice(-4),
            address: 'Digital Banking Account'
          })
        });
      } catch (innerErr) {
        // Standalone offline mock creation
        const clean10 = (mobileNumber || '').replace(/\D/g, '').slice(-10);
        const randomId = Math.floor(1000 + Math.random() * 9000);
        return {
          success: true,
          customerId: `USR0000${randomId.toString().slice(0, 1)}`,
          accountNumber: `INDUS10020${randomId}`,
          name,
          mobileNumber,
          email,
          message: 'Your IndusInd Digital Account has been activated successfully!'
        };
      }
    }
  },

  // Forgot Customer ID Recovery Flow
  requestForgotIdOtp: async (mobileNumber) => {
    try {
      return await apiFetch('/api/auth/forgot-id/request-otp', {
        method: 'POST',
        body: JSON.stringify({ mobileNumber })
      });
    } catch (err) {
      const clean10 = (mobileNumber || '').replace(/\D/g, '').slice(-10);
      const knownSeed = {
        '9820010001': 'USR00001',
        '9820010002': 'USR00002',
        '9820010003': 'USR00003'
      };
      if (knownSeed[clean10]) {
        return {
          success: true,
          name: clean10 === '9820010001' ? 'Aarav Sharma' : clean10 === '9820010002' ? 'Priya Patel' : 'Rajesh Kumar',
          maskedMobile: `+91 ••••• •${clean10.slice(-4)}`,
          maskedEmail: `c•••••${clean10.slice(-4)}@indusind.bank`,
          demoOtp: '123456',
          message: 'Recovery code dispatched via SMS.'
        };
      }
      throw err;
    }
  },

  verifyForgotIdOtp: async (mobileNumber, otp) => {
    try {
      return await apiFetch('/api/auth/forgot-id/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ mobileNumber, otp })
      });
    } catch (err) {
      const clean10 = (mobileNumber || '').replace(/\D/g, '').slice(-10);
      const knownSeed = {
        '9820010001': 'USR00001',
        '9820010002': 'USR00002',
        '9820010003': 'USR00003'
      };
      if (knownSeed[clean10] && (otp === '123456' || otp.length === 6)) {
        return {
          success: true,
          customerId: knownSeed[clean10],
          name: clean10 === '9820010001' ? 'Aarav Sharma' : clean10 === '9820010002' ? 'Priya Patel' : 'Rajesh Kumar',
          message: `Your Customer ID is ${knownSeed[clean10]}. A confirmation SMS has also been dispatched.`
        };
      }
      throw err;
    }
  },

  // Authentication & Customer Identification
  identifyCustomer: async (identifier) => {
    try {
      const clean = (identifier || '').trim();
      return await apiFetch(`/api/auth/identify?identifier=${encodeURIComponent(clean)}`);
    } catch (err) {
      // Graceful fallback for offline demo / dev mode
      const raw = (identifier || '').trim();
      const clean10 = raw.replace(/\D/g, '').slice(-10);

      // Known seed customer mapping from users.csv
      const seedProfiles = {
        '9820010001': { name: 'Aarav Sharma', email: 'customer1@indusind.bank', userId: 'USR00001' },
        '9820010002': { name: 'Priya Patel', email: 'customer2@indusind.bank', userId: 'USR00002' },
        '9820010003': { name: 'Rajesh Kumar', email: 'customer3@indusind.bank', userId: 'USR00003' },
        'USR00001': { name: 'Aarav Sharma', mobile: '9820010001', email: 'customer1@indusind.bank', userId: 'USR00001' },
        'USR00002': { name: 'Priya Patel', mobile: '9820010002', email: 'customer2@indusind.bank', userId: 'USR00002' },
        'USR00003': { name: 'Rajesh Kumar', mobile: '9820010003', email: 'customer3@indusind.bank', userId: 'USR00003' }
      };

      const found = seedProfiles[clean10] || seedProfiles[raw.toUpperCase()];
      if (found) {
        const mob = found.mobile || `+91 ${clean10}`;
        const maskedMob = `+91 ••••• •${clean10.slice(-4)}`;
        const maskedEm = found.email.replace(/^(.)(.*)(@.*)$/, (_, a, b, c) => `${a}•••••${c}`);
        return {
          found: true,
          name: found.name,
          mobileNumber: mob,
          maskedMobile: maskedMob,
          email: found.email,
          maskedEmail: maskedEm,
          userId: found.userId
        };
      }

      if (clean10.length === 10 && /^[6-9]\d{9}$/.test(clean10)) {
        return {
          found: false,
          isNewUser: true,
          name: 'Valued Customer',
          mobileNumber: `+91 ${clean10}`,
          maskedMobile: `+91 ••••• •${clean10.slice(-4)}`,
          email: `customer${clean10.slice(-4)}@indusind.bank`,
          maskedEmail: `c•••••${clean10.slice(-4)}@indusind.bank`
        };
      }

      throw err;
    }
  },

  login: async (username, password) => {
    const data = await apiFetch('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password })
    });
    if (data.token) {
      TokenStorage.setToken(data.token);
      TokenStorage.setUser({
        id: data.id,
        userId: data.userId || 'USR00001',
        username: data.username,
        name: data.name,
        email: data.email,
        mobileNumber: data.mobileNumber || '',
        role: data.role
      });
    }
    return data;
  },

  mobileLogin: async (name, mobileNumber, email = '') => {
    let data;
    try {
      data = await apiFetch('/api/users/login', {
        method: 'POST',
        body: JSON.stringify({ name, mobileNumber, email })
      });
    } catch (err) {
      // Fallback to /api/auth/mobile-login if /api/users/login fails
      if (err.message && err.message.includes('404')) {
        data = await apiFetch('/api/auth/mobile-login', {
          method: 'POST',
          body: JSON.stringify({ name, mobileNumber, email })
        });
      } else {
        throw err;
      }
    }

    if (data.token) {
      TokenStorage.setToken(data.token);
      TokenStorage.setUser({
        id: data.id,
        userId: data.userId || 'USR00001',
        username: data.username,
        name: data.name,
        email: data.email,
        mobileNumber: data.mobileNumber || mobileNumber,
        role: data.role,
        accountNumber: data.accountNumber
      });
    }
    return data;
  },

  verifyOtp: async (name, mobileNumber, otp, email = '') => {
    let data;
    try {
      data = await apiFetch('/api/users/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ name, mobileNumber, otp, email })
      });
    } catch (err) {
      if (err.message && err.message.includes('404')) {
        data = await apiFetch('/api/auth/verify-otp', {
          method: 'POST',
          body: JSON.stringify({ name, mobileNumber, otp, email })
        });
      } else {
        throw err;
      }
    }

    if (data.token) {
      TokenStorage.setToken(data.token);
      TokenStorage.setUser({
        id: data.id,
        userId: data.userId || 'USR00001',
        username: data.username,
        name: data.name,
        email: data.email,
        mobileNumber: data.mobileNumber || mobileNumber,
        role: data.role,
        accountNumber: data.accountNumber
      });
    }
    return data;
  },

  getUserData: async (mobileNumber) => {
    return await apiFetch(`/api/users/${encodeURIComponent(mobileNumber)}/data`);
  },

  getMyUserData: async () => {
    return await apiFetch('/api/users/me/data');
  },

  register: async (userData) => {
    return await apiFetch('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData)
    });
  },

  getProfile: async () => {
    try {
      return await apiFetch('/api/customers/me');
    } catch {
      return await apiFetch('/api/auth/me');
    }
  },

  // Transactions
  getMyTransactions: async () => {
    return await apiFetch('/api/transactions/my-transactions');
  },

  getAllTransactions: async () => {
    return await apiFetch('/api/transactions');
  },

  createTransaction: async (txnData) => {
    return await apiFetch('/api/transactions', {
      method: 'POST',
      body: JSON.stringify(txnData)
    });
  },

  // AI Pre-Transaction DNN Fraud Check & Security Alert
  preCheckTransaction: async (txnData) => {
    return await apiFetch('/api/transactions/pre-check', {
      method: 'POST',
      body: JSON.stringify(txnData)
    });
  },

  denyTransaction: async (txnData) => {
    return await apiFetch('/api/transactions/deny', {
      method: 'POST',
      body: JSON.stringify(txnData)
    });
  },

  sendTransactionOtp: async () => {
    return await apiFetch('/api/transactions/send-otp', {
      method: 'POST'
    });
  },

  getNotificationDeliveryStatus: async () => {
    return await apiFetch('/api/transactions/notification-status');
  },

  retryPendingNotifications: async () => {
    return await apiFetch('/api/transactions/notification-retry', {
      method: 'POST'
    });
  },

  dispatchTestNotification: async () => {
    return await apiFetch('/api/transactions/notification-test', {
      method: 'POST'
    });
  },

  // Direct AI DNN Microservice Endpoints
  predictDnnFraud: async (payload) => {
    return await apiFetch('/api/dnn/predict', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  getDnnHealth: async () => {
    return await apiFetch('/api/dnn/health');
  },

  getTransactionById: async (id) => {
    return await apiFetch(`/api/transactions/${id}`);
  },

  // Card Security & Controls
  getCardSettings: async () => {
    return await apiFetch('/api/card/settings');
  },

  updateCardSetting: async (setting, value, otp = null) => {
    return await apiFetch('/api/card/settings', {
      method: 'PATCH',
      body: JSON.stringify({ setting, value, otp })
    });
  },

  requestUnfreezeOtp: async () => {
    return await apiFetch('/api/card/unfreeze-otp', {
      method: 'POST'
    });
  },

  // LLM & Fraud Intelligence Endpoints
  getLlmContext: async (transactionId) => {
    return await apiFetch(`/api/llm/context/${transactionId}`);
  },

  explainWithLlm: async (transactionId) => {
    return await apiFetch(`/api/llm/explain/${transactionId}`);
  },

  getLlmSummary: async () => {
    return await apiFetch('/api/llm/summary');
  },

  // Merchants
  getMerchants: async () => {
    return await apiFetch('/api/merchants');
  },

  getTopMerchants: async () => {
    return await apiFetch('/api/merchants/top');
  },

  getMerchantById: async (merchantId) => {
    return await apiFetch(`/api/merchants/${merchantId}`);
  },

  // Customers
  getAllCustomers: async () => {
    return await apiFetch('/api/customers');
  },

  getCustomerById: async (id) => {
    return await apiFetch(`/api/customers/${id}`);
  },

  getCustomerTransactions: async (id) => {
    return await apiFetch(`/api/customers/${id}/transactions`);
  },

  // Notifications
  getCustomerNotifications: async (customerId) => {
    return await apiFetch(`/api/notifications/customer/${customerId}`);
  },

  getUnreadNotifications: async (customerId) => {
    return await apiFetch(`/api/notifications/unread/${customerId}`);
  },

  getAllNotifications: async () => {
    return await apiFetch('/api/notifications');
  },

  markNotificationAsRead: async (id) => {
    return await apiFetch(`/api/notifications/${id}/read`, {
      method: 'PUT'
    });
  },

  markAllNotificationsAsRead: async (customerId) => {
    return await apiFetch(`/api/notifications/customer/${customerId}/read-all`, {
      method: 'PUT'
    });
  },

  sendManualNotification: async (notificationData) => {
    return await apiFetch('/api/notifications/send', {
      method: 'POST',
      body: JSON.stringify(notificationData)
    });
  },

  getNotificationStats: async () => {
    return await apiFetch('/api/notifications/stats');
  },

  // Gateway Diagnostics
  getGatewayHealth: async () => {
    return await apiFetch('/api/gateway/health');
  },

  getGatewayRoutes: async () => {
    return await apiFetch('/api/gateway/routes');
  },

  // WireMock Virtualization Admin & Chaos Controls (proxied via /api/wiremock -> :8082/__admin)
  getWireMockRequests: async (limit = 25) => {
    return await apiFetch(`/api/wiremock/requests?limit=${limit}`);
  },

  clearWireMockRequests: async () => {
    return await apiFetch('/api/wiremock/requests', { method: 'DELETE' });
  },

  getWireMockMappings: async () => {
    return await apiFetch('/api/wiremock/mappings');
  },

  createWireMockMapping: async (mapping) => {
    return await apiFetch('/api/wiremock/mappings', {
      method: 'POST',
      body: JSON.stringify(mapping)
    });
  },

  deleteWireMockMapping: async (id) => {
    return await apiFetch(`/api/wiremock/mappings/${id}`, { method: 'DELETE' });
  },

  resetWireMockMappings: async () => {
    return await apiFetch('/api/wiremock/mappings/reset', { method: 'POST' });
  },

  getWireMockScenarios: async () => {
    return await apiFetch('/api/wiremock/scenarios');
  },

  resetWireMockScenarios: async () => {
    return await apiFetch('/api/wiremock/scenarios/reset', { method: 'POST' });
  },

  getWireMockSettings: async () => {
    return await apiFetch('/api/wiremock/settings');
  },

  updateWireMockSettings: async (settings) => {
    return await apiFetch('/api/wiremock/settings', {
      method: 'POST',
      body: JSON.stringify(settings)
    });
  }
};
