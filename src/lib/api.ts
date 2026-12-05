// MochaHost backend API client. All calls go to the Express server in server.cjs.
// In dev/preview, /api/* will fail (no Express running) — this is expected.
import { coordinateRefundAttempt } from "./refund-attempt";

export type CartItemPayload = {
  itemId: string;
  name: string;
  unitPrice: number;
  quantity: number;
  options?: { groupLabel: string; values: string[] }[];
  combo?: boolean;
  notes?: string;
};

export type CreateOrderPayload = {
  customer: { name: string; phone: string; email?: string };
  orderType: "pickup" | "delivery";
  deliveryAddress?: string;
  deliveryUnit?: string;
  deliveryDoorCode?: string;
  deliveryInstructions?: string;
  preferredTime: string;
  paymentMethod: "pay_at_restaurant" | "cash" | "card_on_arrival" | "online";
  couponCode?: string;
  specialNotes?: string;
  smsOptIn?: boolean;
  items: CartItemPayload[];
  subtotal: number;
  gst: number;
  qst: number;
  total: number;
};

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  const text = await res.text();
  let body: unknown = null;
  try { body = text ? JSON.parse(text) : null; } catch { body = text; }
  if (!res.ok) {
    const msg =
      (body && typeof body === "object" && "error" in body && (body as { error: string }).error) ||
      (typeof body === "string" ? body : `HTTP ${res.status}`);
    const code = body && typeof body === "object" && "code" in body ? String(body.code) : undefined;
    throw Object.assign(new Error(String(msg)), { status: res.status, code });
  }
  return body as T;
}

const adminHeaders = (password: string) => ({ "X-Admin-Password": password });

const privateOrderTokenKey = (orderNumber: string) => `deli-aden-order-access:${orderNumber}`;
function rememberOrderToken(orderNumber: string, token?: string) {
  if (!token || typeof window === "undefined") return;
  try { window.localStorage.setItem(privateOrderTokenKey(orderNumber), token); }
  catch { /* Private browsing may block storage; public status remains available. */ }
}
function privateOrderHeaders(orderNumber: string): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const token = window.localStorage.getItem(privateOrderTokenKey(orderNumber));
    return token ? { "X-Order-Token": token } : {};
  } catch { return {}; }
}

export const api = {
  health: () => request<{ ok: boolean; message: string }>("/api/health"),

  getSettings: () => request<{ settings: PublicSettings }>("/api/settings"),
  getMenuOverrides: () => request<{ overrides: MenuOverride[] }>("/api/menu/overrides"),

  adminGetSettings: (password: string) =>
    request<{ settings: PublicSettings }>("/api/admin/settings", { headers: adminHeaders(password) }),
  adminUpdateSettings: (password: string, patch: Partial<PublicSettings>) =>
    request<{ ok: true; settings: PublicSettings }>("/api/admin/settings", {
      method: "PATCH", headers: adminHeaders(password), body: JSON.stringify(patch),
    }),

  // Registered customers (admin directory + history)
  adminCustomers: (password: string, search?: string) =>
    request<{ customers: AdminCustomer[] }>(
      `/api/admin/customers${search ? `?search=${encodeURIComponent(search)}` : ""}`,
      { headers: adminHeaders(password) }
    ),
  adminCustomerDetail: (password: string, id: number) =>
    request<{
      customer: AdminCustomer;
      addresses: { id: number; label: string; address: string; unit: string | null; is_default: boolean }[];
      orders: { id: number; order_number: string; status: string; order_type: string; total: number; created_at: string }[];
    }>(`/api/admin/customers/${id}`, { headers: adminHeaders(password) }),


  adminGetMenu: (password: string) =>
    request<{ overrides: MenuOverride[] }>("/api/admin/menu", { headers: adminHeaders(password) }),
  adminUpsertMenuOverride: (password: string, itemId: string, o: Partial<MenuOverride>) =>
    request<{ ok: true }>(`/api/admin/menu/${encodeURIComponent(itemId)}`, {
      method: "PUT", headers: adminHeaders(password), body: JSON.stringify(o),
    }),
  adminBulkMenu: (password: string, items: string[], available: boolean) =>
    request<{ ok: true }>("/api/admin/menu/bulk", {
      method: "POST", headers: adminHeaders(password), body: JSON.stringify({ items, available }),
    }),

  createOrder: async (payload: CreateOrderPayload) => {
    const { getAuthHeader } = await import("@/lib/customer-auth");
    const result = await request<{ orderNumber: string; id: number; orderToken?: string }>("/api/orders", {
      method: "POST", body: JSON.stringify(payload), headers: getAuthHeader(),
    });
    rememberOrderToken(result.orderNumber, result.orderToken);
    return result;
  },

  getOrder: (orderNumber: string) =>
    request<{ order: AdminOrder | null }>(`/api/orders/${encodeURIComponent(orderNumber)}`, {
      headers: privateOrderHeaders(orderNumber),
    }),

  adminVerify: (password: string) =>
    request<{ ok: boolean }>("/api/admin/verify", {
      method: "POST", body: JSON.stringify({ password }),
    }),

  adminListOrders: (
    password: string,
    opts: { status?: string; search?: string; from?: string; to?: string } = {}
  ) => {
    const qs = new URLSearchParams();
    if (opts.status) qs.set("status", opts.status);
    if (opts.search) qs.set("search", opts.search);
    if (opts.from) qs.set("from", opts.from);
    if (opts.to) qs.set("to", opts.to);
    return request<{ orders: AdminOrder[] }>(`/api/orders?${qs.toString()}`, { headers: adminHeaders(password) });
  },

  adminExportCsvUrl: (opts: { status?: string; search?: string; from?: string; to?: string } = {}) => {
    const qs = new URLSearchParams();
    if (opts.status) qs.set("status", opts.status);
    if (opts.search) qs.set("search", opts.search);
    if (opts.from) qs.set("from", opts.from);
    if (opts.to) qs.set("to", opts.to);
    return `/api/orders.csv?${qs.toString()}`;
  },

  adminUpdateStatus: (
    password: string, id: string | number, status: string,
    extras: { note?: string; reason?: string } = {}
  ) =>
    request<{ ok: true }>(`/api/orders/${id}/status`, {
      method: "PATCH", headers: adminHeaders(password),
      body: JSON.stringify({ status, ...extras }),
    }),

  adminListEvents: (password: string, id: number) =>
    request<{ events: OrderEvent[] }>(`/api/orders/${id}/events`, { headers: adminHeaders(password) }),

  submitContact: (data: { name: string; phone?: string; email: string; message: string }) =>
    request<{ ok: true }>("/api/contact", { method: "POST", body: JSON.stringify(data) }),

  // Drivers
  adminListDrivers: (password: string, activeOnly = false) =>
    request<{ drivers: Driver[] }>(`/api/admin/drivers${activeOnly ? "?active=1" : ""}`, { headers: adminHeaders(password) }),
  adminCreateDriver: (password: string, d: { name: string; phone?: string; active?: boolean }) =>
    request<{ ok: true; id: number }>("/api/admin/drivers", {
      method: "POST", headers: adminHeaders(password), body: JSON.stringify(d),
    }),
  adminUpdateDriver: (password: string, id: number, d: Partial<Driver>) =>
    request<{ ok: true }>(`/api/admin/drivers/${id}`, {
      method: "PATCH", headers: adminHeaders(password), body: JSON.stringify(d),
    }),
  adminDeleteDriver: (password: string, id: number) =>
    request<{ ok: true }>(`/api/admin/drivers/${id}`, { method: "DELETE", headers: adminHeaders(password) }),

  // Assignments
  adminListAssignments: (password: string, activeOnly = false) =>
    request<{ assignments: Assignment[] }>(`/api/admin/assignments${activeOnly ? "?active=1" : ""}`, { headers: adminHeaders(password) }),
  adminAssignDriver: (password: string, orderId: number, driverId: number, notes?: string) =>
    request<{ ok: true }>(`/api/admin/orders/${orderId}/assign`, {
      method: "POST", headers: adminHeaders(password), body: JSON.stringify({ driver_id: driverId, notes }),
    }),
  adminMarkDelivered: (password: string, orderId: number) =>
    request<{ ok: true }>(`/api/admin/orders/${orderId}/delivered`, {
      method: "POST", headers: adminHeaders(password),
    }),

  // Metrics
  adminMetrics: (password: string) =>
    request<Metrics>("/api/admin/metrics", { headers: adminHeaders(password) }),

  // ===== Payments (Phase 3) =====
  paymentsConfig: () =>
    request<{ publishableKey: string | null; enabled: boolean }>("/api/payments/config"),

  paymentsQuote: async (payload: CreateOrderPayload & { couponCode?: string }) => {
    const { getAuthHeader } = await import("@/lib/customer-auth");
    return request<PaymentQuote>("/api/payments/quote", {
      method: "POST", body: JSON.stringify(payload), headers: getAuthHeader(),
    });
  },

  createPaymentIntent: async (payload: CreateOrderPayload & { couponCode?: string }) => {
    const { getAuthHeader } = await import("@/lib/customer-auth");
    const result = await request<{ clientSecret: string; orderNumber: string; orderId: number; total: number; orderToken?: string }>(
      "/api/payments/create-intent",
      { method: "POST", body: JSON.stringify(payload), headers: getAuthHeader() }
    );
    rememberOrderToken(result.orderNumber, result.orderToken);
    return result;
  },

  adminRefundOrder: async (password: string, orderId: number, opts: { amount?: number; reason?: string } = {}) => {
    return coordinateRefundAttempt(window.localStorage, navigator.locks, orderId, opts.amount, opts.reason, async attempt => {
      const result = await request<{
        ok: true; request_id: string; refund_id: string | null; amount_cents: number;
        status: string; refund_status: string;
      }>(
        `/api/admin/orders/${orderId}/refund`,
        { method: "POST", headers: { ...adminHeaders(password), "Idempotency-Key": attempt.id },
          body: JSON.stringify({ amount: opts.amount, reason: attempt.reason }) },
      );
      return result;
    });
  },

  adminOrderPayments: (password: string, orderId: number) =>
    request<{ payments: PaymentRow[]; refunds: RefundRow[] }>(`/api/admin/orders/${orderId}/payments`, { headers: adminHeaders(password) }),

  adminListCoupons: (password: string) =>
    request<{ coupons: Coupon[] }>("/api/admin/coupons", { headers: adminHeaders(password) }),
  adminCreateCoupon: (password: string, c: Partial<Coupon>) =>
    request<{ ok: true; id: number }>("/api/admin/coupons", {
      method: "POST", headers: adminHeaders(password), body: JSON.stringify(c),
    }),
  adminUpdateCoupon: (password: string, id: number, c: Partial<Coupon>) =>
    request<{ ok: true }>(`/api/admin/coupons/${id}`, {
      method: "PATCH", headers: adminHeaders(password), body: JSON.stringify(c),
    }),
  adminDeleteCoupon: (password: string, id: number) =>
    request<{ ok: true }>(`/api/admin/coupons/${id}`, { method: "DELETE", headers: adminHeaders(password) }),

  // ===== Phase 5 — SMS =====
  adminSmsLogs: (password: string, opts: { status?: string; search?: string } = {}) => {
    const qs = new URLSearchParams();
    if (opts.status) qs.set("status", opts.status);
    if (opts.search) qs.set("search", opts.search);
    return request<{ logs: SmsLog[]; config: { enabled: boolean; configured: boolean; from: string | null; admin_phone: string | null } }>(
      `/api/admin/sms/logs?${qs.toString()}`, { headers: adminHeaders(password) }
    );
  },
  adminSmsRetry: (password: string, id: number) =>
    request<{ ok: boolean }>(`/api/admin/sms/${id}/retry`, { method: "POST", headers: adminHeaders(password) }),
  adminSmsSend: (password: string, orderId: number, body: string) =>
    request<{ ok: boolean }>(`/api/admin/orders/${orderId}/sms`, {
      method: "POST", headers: adminHeaders(password), body: JSON.stringify({ body, type: "manual" }),
    }),
  adminSetDriverPin: (password: string, driverId: number, pin: string) =>
    request<{ ok: true }>(`/api/admin/drivers/${driverId}/pin`, {
      method: "POST", headers: adminHeaders(password), body: JSON.stringify({ pin }),
    }),
  adminUnassignOrder: (password: string, orderId: number) =>
    request<{ ok: true }>(`/api/admin/orders/${orderId}/unassign`, { method: "POST", headers: adminHeaders(password) }),
  adminReassignOrder: (password: string, orderId: number, driverId: number) =>
    request<{ ok: true }>(`/api/admin/orders/${orderId}/reassign`, {
      method: "POST", headers: adminHeaders(password), body: JSON.stringify({ driver_id: driverId }),
    }),

  // ===== Phase 6 — Driver Portal =====
  driverRequestOtp: (phone: string) =>
    request<{ ok: true; method: string }>("/api/driver/request-otp", { method: "POST", body: JSON.stringify({ phone }) }),
  driverLogin: (phone: string, code: string) =>
    request<{ ok: true; token: string; expires_at: string; driver: { id: number; name: string; phone: string } }>(
      "/api/driver/login", { method: "POST", body: JSON.stringify({ phone, code }) }
    ),
  driverMe: (token: string) =>
    request<{ driver: { id: number; name: string; phone: string; shift_online: boolean } }>(
      "/api/driver/me", { headers: { Authorization: `Bearer ${token}` } }
    ),
  driverOrders: (token: string) =>
    request<{ orders: DriverOrder[] }>("/api/driver/orders", { headers: { Authorization: `Bearer ${token}` } }),
  driverAccept: (token: string, id: number) =>
    request<{ ok: true }>(`/api/driver/orders/${id}/accept`, { method: "POST", headers: { Authorization: `Bearer ${token}` } }),
  driverPickedUp: (token: string, id: number) =>
    request<{ ok: true }>(`/api/driver/orders/${id}/picked-up`, { method: "POST", headers: { Authorization: `Bearer ${token}` } }),
  driverDelivered: (token: string, id: number) =>
    request<{ ok: true }>(`/api/driver/orders/${id}/delivered`, { method: "POST", headers: { Authorization: `Bearer ${token}` } }),
  driverShift: (token: string, online: boolean) =>
    request<{ ok: true; online: boolean }>("/api/driver/shift", {
      method: "POST", headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify({ online }),
    }),

  // ---------------- Turn 6 — Inventory ----------------
  invIngredients: (password: string, params: { search?: string; low?: boolean; active?: boolean } = {}) => {
    const qs = new URLSearchParams();
    if (params.search) qs.set("search", params.search);
    if (params.low) qs.set("low", "1");
    if (params.active) qs.set("active", "1");
    return request<{ ingredients: Ingredient[]; units: string[] }>(
      `/api/admin/inventory/ingredients${qs.toString() ? `?${qs}` : ""}`,
      { headers: adminHeaders(password) }
    );
  },
  invCreateIngredient: (password: string, body: Partial<Ingredient>) =>
    request<{ ok: true; id: number }>("/api/admin/inventory/ingredients", {
      method: "POST", headers: adminHeaders(password), body: JSON.stringify(body),
    }),
  invUpdateIngredient: (password: string, id: number, body: Partial<Ingredient>) =>
    request<{ ok: true }>(`/api/admin/inventory/ingredients/${id}`, {
      method: "PATCH", headers: adminHeaders(password), body: JSON.stringify(body),
    }),
  invDeleteIngredient: (password: string, id: number) =>
    request<{ ok: true }>(`/api/admin/inventory/ingredients/${id}`, {
      method: "DELETE", headers: adminHeaders(password),
    }),
  invTransactions: (password: string, id: number) =>
    request<{ transactions: InventoryTransaction[] }>(`/api/admin/inventory/ingredients/${id}/transactions`, {
      headers: adminHeaders(password),
    }),
  invAdjust: (password: string, id: number, body: { quantity: number; transaction_type?: string; note?: string }) =>
    request<{ ok: true; current_stock: number }>(`/api/admin/inventory/ingredients/${id}/adjust`, {
      method: "POST", headers: adminHeaders(password), body: JSON.stringify(body),
    }),

  invSuppliers: (password: string) =>
    request<{ suppliers: Supplier[] }>("/api/admin/inventory/suppliers", { headers: adminHeaders(password) }),
  invCreateSupplier: (password: string, body: Partial<Supplier>) =>
    request<{ ok: true; id: number }>("/api/admin/inventory/suppliers", {
      method: "POST", headers: adminHeaders(password), body: JSON.stringify(body),
    }),
  invUpdateSupplier: (password: string, id: number, body: Partial<Supplier>) =>
    request<{ ok: true }>(`/api/admin/inventory/suppliers/${id}`, {
      method: "PATCH", headers: adminHeaders(password), body: JSON.stringify(body),
    }),
  invDeleteSupplier: (password: string, id: number) =>
    request<{ ok: true }>(`/api/admin/inventory/suppliers/${id}`, {
      method: "DELETE", headers: adminHeaders(password),
    }),

  invRecipes: (password: string, menuItemId?: string) =>
    request<{ recipes: RecipeLine[] }>(
      `/api/admin/inventory/recipes${menuItemId ? `?menu_item_id=${encodeURIComponent(menuItemId)}` : ""}`,
      { headers: adminHeaders(password) }
    ),
  invSaveRecipe: (password: string, body: { menu_item_id: string; ingredient_id: number; quantity_required: number; unit: string }) =>
    request<{ ok: true }>("/api/admin/inventory/recipes", {
      method: "POST", headers: adminHeaders(password), body: JSON.stringify(body),
    }),
  invUpdateRecipe: (password: string, id: number, body: { quantity_required: number; unit?: string }) =>
    request<{ ok: true }>(`/api/admin/inventory/recipes/${id}`, {
      method: "PATCH", headers: adminHeaders(password), body: JSON.stringify(body),
    }),
  invDeleteRecipe: (password: string, id: number) =>
    request<{ ok: true }>(`/api/admin/inventory/recipes/${id}`, { method: "DELETE", headers: adminHeaders(password) }),

  invPurchases: (password: string) =>
    request<{ purchases: PurchaseOrder[] }>("/api/admin/inventory/purchases", { headers: adminHeaders(password) }),
  invPurchase: (password: string, id: number) =>
    request<{ purchase: PurchaseOrder; items: PurchaseOrderItem[] }>(`/api/admin/inventory/purchases/${id}`, {
      headers: adminHeaders(password),
    }),
  invCreatePurchase: (password: string, body: {
    supplier_id?: number | null; tax?: number; expected_at?: string | null; notes?: string | null;
    items: Array<{ ingredient_id: number; quantity: number; unit_cost: number }>;
  }) =>
    request<{ ok: true; id: number }>("/api/admin/inventory/purchases", {
      method: "POST", headers: adminHeaders(password), body: JSON.stringify(body),
    }),
  invUpdatePurchase: (password: string, id: number, body: { status?: string; notes?: string; expected_at?: string }) =>
    request<{ ok: true }>(`/api/admin/inventory/purchases/${id}`, {
      method: "PATCH", headers: adminHeaders(password), body: JSON.stringify(body),
    }),
  invReceivePurchase: (password: string, id: number, lines?: Array<{ item_id: number; received_quantity: number }>) =>
    request<{ ok: true; status: string }>(`/api/admin/inventory/purchases/${id}/receive`, {
      method: "POST", headers: adminHeaders(password), body: JSON.stringify({ lines: lines || [] }),
    }),

  invWaste: (password: string) =>
    request<{ waste: WasteLog[] }>("/api/admin/inventory/waste", { headers: adminHeaders(password) }),
  invRecordWaste: (password: string, body: { ingredient_id: number; quantity: number; reason: string; note?: string }) =>
    request<{ ok: true; estimated_cost: number }>("/api/admin/inventory/waste", {
      method: "POST", headers: adminHeaders(password), body: JSON.stringify(body),
    }),

  invMetrics: (password: string) =>
    request<InventoryMetrics>("/api/admin/inventory/metrics", { headers: adminHeaders(password) }),
  invLowStock: (password: string) =>
    request<{ ingredients: Ingredient[] }>("/api/admin/inventory/low-stock", { headers: adminHeaders(password) }),

  // ---------------- Turn 7 — AI concierge ----------------
  aiStatus: () => request<AiStatus>("/api/ai/status"),
  aiMenuSearch: (body: { query: string; language: string; sessionContext?: { orderType?: "pickup" | "delivery" | null; cartItemIds?: string[] } }) =>
    request<AiMenuSearchResponse>("/api/ai/menu-search", { method: "POST", body: JSON.stringify(body) }),
  aiTranslate: (body: { texts: string[]; language: string }) =>
    request<{ translations: string[]; translated: boolean; language: string }>("/api/ai/translate", {
      method: "POST", body: JSON.stringify(body),
    }),

  // ---------------- Turn 7 — TAKATAK merchant integration ----------------
  adminTakatak: (password: string) =>
    request<TakatakDiagnostics>("/api/admin/integrations/takatak", { headers: adminHeaders(password) }),
  adminTakatakRetry: (password: string) =>
    request<{ ok: true }>("/api/admin/integrations/takatak/retry", { method: "POST", headers: adminHeaders(password) }),
};

export type AiStatus = { enabled: boolean; configured: boolean; model: string | null; catalogItems: number };

export type AiProduct = {
  id: string;
  name: string;
  price: number;
  image: string;
  reason?: string;
  available: boolean;
  hasOptions?: boolean;
  categoryName?: string;
};

export type AiMenuSearchResponse = {
  answer: string;
  detectedIntent: string;
  products: AiProduct[];
  suggestedQueries: string[];
  meta?: { source: "local" | "ai"; aiEnabled: boolean; language: string };
};

export type TakatakDiagnostics = {
  provider: string;
  enabled: boolean;
  configured: boolean;
  base_url_set: boolean;
  merchant_id_set: boolean;
  api_key_set: boolean;
  max_attempts: number;
  supported_events: string[];
  pending_events: number;
  failed_events: number;
  sent_events: number;
  skipped_events: number;
  last_success_at: string | null;
  recent?: Array<{
    id: number;
    event_type: string;
    external_id: string | null;
    status: string;
    attempts: number;
    last_error: string | null;
    created_at: string;
    sent_at: string | null;
  }>;
};

// ---------------- Turn 6 — Inventory types ----------------
export const INVENTORY_UNITS = ["g", "kg", "ml", "l", "unit", "portion"] as const;
export type InventoryUnit = (typeof INVENTORY_UNITS)[number];

export type Supplier = {
  id: number;
  name: string;
  contact_name: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  active: number | boolean;
  ingredient_count?: number;
  created_at: string;
};

export type Ingredient = {
  id: number;
  name: string;
  sku: string | null;
  unit: string;
  current_stock: number;
  minimum_stock: number;
  reorder_quantity: number;
  average_unit_cost: number;
  supplier_id: number | null;
  supplier_name?: string | null;
  active: number | boolean;
  created_at: string;
};

export type InventoryTransaction = {
  id: number;
  ingredient_id: number;
  transaction_type: string;
  quantity: number;
  unit_cost: number | null;
  reference_type: string | null;
  reference_id: string | null;
  note: string | null;
  created_by: string | null;
  created_at: string;
};

export type RecipeLine = {
  id: number;
  menu_item_id: string;
  ingredient_id: number;
  ingredient_name: string;
  quantity_required: number;
  unit: string;
  stock_unit: string;
  average_unit_cost: number;
  line_cost: number;
};

export type PurchaseOrder = {
  id: number;
  supplier_id: number | null;
  supplier_name?: string | null;
  status: string;
  subtotal: number;
  tax: number;
  total: number;
  expected_at: string | null;
  received_at: string | null;
  notes: string | null;
  created_at: string;
};

export type PurchaseOrderItem = {
  id: number;
  purchase_order_id: number;
  ingredient_id: number;
  ingredient_name?: string | null;
  unit?: string | null;
  quantity: number;
  unit_cost: number;
  received_quantity: number;
};

export type WasteLog = {
  id: number;
  ingredient_id: number;
  ingredient_name?: string | null;
  unit?: string | null;
  quantity: number;
  reason: string;
  estimated_cost: number;
  note: string | null;
  created_at: string;
};

export type InventoryMetrics = {
  inventory_value: number;
  ingredient_count: number;
  low_stock_count: number;
  waste_today: number;
  waste_week: number;
  waste_month: number;
  item_costs: Record<string, number>;
};


export type SmsLog = {
  id: number;
  order_id: number | null;
  phone: string;
  message_type: string;
  body: string;
  status: "sent" | "failed" | "skipped";
  provider_message_id: string | null;
  error: string | null;
  created_at: string;
};

export type DriverOrder = {
  assignment_id: number;
  order_id: number;
  order_number: string;
  driver_status: "assigned" | "accepted" | "picked_up" | "delivered";
  assigned_at: string;
  driver_accepted_at: string | null;
  picked_up_at: string | null;
  delivered_at: string | null;
  customer_name: string;
  customer_phone: string;
  delivery_address: string | null;
  delivery_unit: string | null;
  delivery_door_code: string | null;
  delivery_instructions: string | null;
  total: number;
  status: string;
  preferred_time: string;
  special_notes: string | null;
  notes: string | null;
};


export type PaymentQuote = {
  items: CartItemPayload[];
  subtotal: number;
  discount: number;
  delivery_fee: number;
  gst: number;
  qst: number;
  total: number;
  coupon: { code: string; kind: "percent" | "amount" | "free_delivery"; value: number; free_delivery: boolean } | null;
};

export type Coupon = {
  id: number;
  code: string;
  kind: "percent" | "amount" | "free_delivery";
  value: number;
  min_subtotal: number;
  expires_at: string | null;
  max_uses: number | null;
  used_count: number;
  active: number | boolean;
  created_at: string;
};

export type PaymentRow = {
  id: number;
  order_id: number;
  stripe_payment_intent_id: string;
  stripe_charge_id: string | null;
  amount_cents: number;
  currency: string;
  status: string;
  created_at: string;
};

export type RefundRow = {
  id: number;
  payment_id: number | null;
  order_id: number;
  stripe_refund_id: string;
  amount_cents: number;
  reason: string | null;
  created_at: string;
};

export type AdminCustomer = {
  id: number;
  email: string;
  name: string;
  phone: string;
  created_at: string;
  orders_count?: number;
  lifetime_total?: number;
};

export type AdminOrder = {

  id: number;
  order_number: string;
  status: string;
  /** False for anonymous status-only tracking. */
  details_available?: boolean;
  customer_id?: number | null;
  customer_name: string;

  customer_phone: string;
  customer_email: string | null;
  order_type: string;
  delivery_address: string | null;
  delivery_unit?: string | null;
  delivery_door_code?: string | null;
  delivery_instructions?: string | null;
  preferred_time: string;
  payment_method: string;
  items: Array<{
    name: string;
    quantity: number;
    unitPrice: number;
    options?: { groupLabel: string; values: string[] }[];
    notes?: string;
  }>;
  subtotal: number;
  gst: number;
  qst: number;
  total: number;
  delivery_fee?: number;
  special_notes: string | null;
  admin_notes: string | null;
  cancel_reason: string | null;
  dispatched_at: string | null;
  completed_at: string | null;
  estimated_ready_time?: string | null;
  estimated_delivery_time?: string | null;
  created_at: string;
  // Public delivery tracking enrichments (returned by GET /api/orders/:orderNumber for delivery orders)
  driver_name?: string | null;
  driver_phone?: string | null;
  driver_status?: "assigned" | "accepted" | "picked_up" | "delivered" | null;
  assigned_at?: string | null;
  driver_accepted_at?: string | null;
  picked_up_at?: string | null;
  delivered_at?: string | null;
  // Phase 3 payments
  payment_status?: "unpaid" | "pending" | "paid" | "failed" | "refunded" | "partially_refunded" | "refund_review";
  stripe_payment_intent_id?: string | null;
  coupon_code?: string | null;
  discount?: number;
};

export type OrderEvent = {
  id: number;
  event: string;
  meta: string | null;
  created_at: string;
};

export type PublicSettings = {
  preview_mode?: boolean;
  is_open: boolean;
  orders_paused: boolean;
  pickup_enabled: boolean;
  delivery_enabled: boolean;
  est_pickup_min: number;
  est_delivery_min: number;
  min_order: number;
  delivery_fee: number;
  free_delivery_threshold: number;
  gst_rate: number;
  qst_rate: number;
  restaurant_name: string;
  restaurant_phone: string;
  restaurant_address: string;
  restaurant_email: string;
  google_maps_url: string;
  opening_hours: string;
  order_pause_message: string;
  closed_message: string;
  hidden_categories: string;
  delivery_zone_text: string;
};

export type MenuOverride = {
  item_id: string;
  available: boolean;
  price_override: number | null;
  description_override: string | null;
  image_override: string | null;
};

export type Driver = {
  id: number;
  name: string;
  phone: string | null;
  active: number | boolean;
  shift_online?: number | boolean;
  created_at: string;
};

export type Assignment = {
  id: number;
  order_id: number;
  driver_id: number;
  notes: string | null;
  assigned_at: string;
  delivered_at: string | null;
  driver_status?: "assigned" | "accepted" | "picked_up" | "delivered" | null;
  driver_accepted_at?: string | null;
  picked_up_at?: string | null;
  driver_name: string;
  driver_phone: string | null;
  driver_shift_online?: number | boolean | null;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  delivery_address: string | null;
  total: number;
};

export type Metrics = {
  by_status: Record<string, number>;
  today: { orders: number; revenue: number };
  week_revenue: number;
  month_revenue: number;
  series: Array<{ date: string; orders: number; revenue: number }>;
};
