import { describe, it, expect, vi, beforeEach } from "vitest";

// Mutable state for headers mock - allows per-test control
let mockSignature: string | null = null;

vi.mock("next/headers", () => ({
  headers: vi.fn().mockImplementation(() =>
    Promise.resolve({
      get: (name: string) =>
        name === "stripe-signature" ? mockSignature : null,
    })
  ),
}));

const mockConstructEvent = vi.fn();
const mockListLineItems = vi.fn();

vi.mock("stripe", () => ({
  default: class MockStripe {
    webhooks = { constructEvent: mockConstructEvent };
    checkout = { sessions: { listLineItems: mockListLineItems } };
  },
}));

const mockClientFetch = vi.fn();
const mockWriteClientCreate = vi.fn();
const mockTransactionCommit = vi.fn();

vi.mock("@/sanity/lib/client", () => ({
  client: {
    fetch: (...args: unknown[]) => mockClientFetch(...args),
  },
  writeClient: {
    create: (params: unknown) => mockWriteClientCreate(params),
    transaction: () => ({
      patch: function () {
        return this;
      },
      commit: () => mockTransactionCommit(),
    }),
  },
}));

describe("Stripe webhook POST /api/webhooks/stripe", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSignature = null;
  });

  describe("signature validation", () => {
    it("returns 400 when stripe-signature header is missing", async () => {
      mockSignature = null;

      const { POST } = await import("./route");
      const req = new Request("http://localhost/api/webhooks/stripe", {
        method: "POST",
        body: JSON.stringify({ type: "checkout.session.completed" }),
      });

      const res = await POST(req);
      const data = await res.json();

      expect(res.status).toBe(400);
      expect(data).toEqual({ error: "Missing stripe-signature header" });
      expect(mockConstructEvent).not.toHaveBeenCalled();
    });

    it("returns 400 when signature verification fails", async () => {
      mockSignature = "invalid_signature";
      mockConstructEvent.mockImplementation(() => {
        throw new Error("No signatures found matching the payload");
      });

      const { POST } = await import("./route");
      const req = new Request("http://localhost/api/webhooks/stripe", {
        method: "POST",
        body: JSON.stringify({ type: "checkout.session.completed" }),
      });

      const res = await POST(req);
      const data = await res.json();

      expect(res.status).toBe(400);
      expect(data.error).toContain("Webhook Error");
      expect(data.error).toContain("No signatures found");
    });
  });

  describe("checkout.session.completed", () => {
    const validSession = {
      id: "cs_test_123",
      payment_intent: "pi_test_123",
      amount_total: 19900,
      metadata: {
        clerkUserId: "user_123",
        userEmail: "test@example.com",
        sanityCustomerId: "customer_123",
        productIds: "prod_1,prod_2",
        quantities: "2,1",
      },
      customer_details: {
        email: "test@example.com",
        name: "Test User",
        address: {
          line1: "123 Main St",
          line2: "Apt 4",
          city: "New York",
          state: "NY",
          postal_code: "10001",
          country: "US",
        },
      },
    };

    it("returns 200 and creates order for valid event", async () => {
      mockSignature = "valid_signature";
      mockConstructEvent.mockReturnValue({
        type: "checkout.session.completed",
        data: { object: validSession },
      });
      mockClientFetch.mockResolvedValue(null);
      mockListLineItems.mockResolvedValue({
        data: [
          { amount_total: 15000 },
          { amount_total: 4900 },
        ],
      });
      mockWriteClientCreate.mockResolvedValue({
        _id: "order_123",
        orderNumber: "ORD-ABC123",
      });
      mockTransactionCommit.mockResolvedValue(undefined);

      const { POST } = await import("./route");
      const req = new Request("http://localhost/api/webhooks/stripe", {
        method: "POST",
        body: JSON.stringify({
          type: "checkout.session.completed",
          data: { object: validSession },
        }),
      });

      const res = await POST(req);
      const data = await res.json();

      expect(res.status).toBe(200);
      expect(data).toEqual({ received: true });
      expect(mockClientFetch).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ stripePaymentId: "pi_test_123" })
      );
      expect(mockWriteClientCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          _type: "order",
          clerkUserId: "user_123",
          email: "test@example.com",
          stripePaymentId: "pi_test_123",
          total: 199,
          status: "paid",
        })
      );
      expect(mockTransactionCommit).toHaveBeenCalled();
    });

    it("skips order creation when order already exists (idempotency)", async () => {
      mockSignature = "valid_signature";
      mockConstructEvent.mockReturnValue({
        type: "checkout.session.completed",
        data: { object: validSession },
      });
      mockClientFetch.mockResolvedValue({ _id: "existing_order_123" });

      const { POST } = await import("./route");
      const req = new Request("http://localhost/api/webhooks/stripe", {
        method: "POST",
        body: JSON.stringify({
          type: "checkout.session.completed",
          data: { object: validSession },
        }),
      });

      const res = await POST(req);
      const data = await res.json();

      expect(res.status).toBe(200);
      expect(data).toEqual({ received: true });
      expect(mockWriteClientCreate).not.toHaveBeenCalled();
      expect(mockTransactionCommit).not.toHaveBeenCalled();
    });

    it("returns 200 but does not create order when metadata is missing", async () => {
      mockSignature = "valid_signature";
      const sessionWithoutMetadata = {
        ...validSession,
        metadata: {},
      };
      mockConstructEvent.mockReturnValue({
        type: "checkout.session.completed",
        data: { object: sessionWithoutMetadata },
      });
      mockClientFetch.mockResolvedValue(null);

      const { POST } = await import("./route");
      const req = new Request("http://localhost/api/webhooks/stripe", {
        method: "POST",
        body: JSON.stringify({
          type: "checkout.session.completed",
          data: { object: sessionWithoutMetadata },
        }),
      });

      const res = await POST(req);
      const data = await res.json();

      expect(res.status).toBe(200);
      expect(data).toEqual({ received: true });
      expect(mockWriteClientCreate).not.toHaveBeenCalled();
    });
  });

  describe("unhandled event types", () => {
    it("returns 200 for unhandled event type", async () => {
      mockSignature = "valid_signature";
      mockConstructEvent.mockReturnValue({
        type: "customer.subscription.deleted",
        data: { object: {} },
      });

      const { POST } = await import("./route");
      const req = new Request("http://localhost/api/webhooks/stripe", {
        method: "POST",
        body: JSON.stringify({ type: "customer.subscription.deleted" }),
      });

      const res = await POST(req);
      const data = await res.json();

      expect(res.status).toBe(200);
      expect(data).toEqual({ received: true });
      expect(mockClientFetch).not.toHaveBeenCalled();
      expect(mockWriteClientCreate).not.toHaveBeenCalled();
    });
  });
});
