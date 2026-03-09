import { describe, it, expect, vi, beforeEach } from "vitest";
import { createCheckoutSession, getCheckoutSession } from "./checkout";

const mockAuth = vi.fn();
const mockCurrentUser = vi.fn();
const mockClientFetch = vi.fn();
const mockGetOrCreateStripeCustomer = vi.fn();
const mockCheckoutSessionsCreate = vi.fn();
const mockCheckoutSessionsRetrieve = vi.fn();

vi.mock("@clerk/nextjs/server", () => ({
  auth: () => mockAuth(),
  currentUser: () => mockCurrentUser(),
}));

vi.mock("@/sanity/lib/client", () => ({
  client: {
    fetch: (...args: unknown[]) => mockClientFetch(...args),
  },
}));

vi.mock("./customer", () => ({
  getOrCreateStripeCustomer: (...args: unknown[]) =>
    mockGetOrCreateStripeCustomer(...args),
}));

vi.mock("stripe", () => ({
  default: class MockStripe {
    checkout = {
      sessions: {
        create: (params: unknown) => mockCheckoutSessionsCreate(params),
        retrieve: (id: string, opts?: unknown) =>
          mockCheckoutSessionsRetrieve(id, opts),
      },
    };
  },
}));

describe("createCheckoutSession", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns error when user is not authenticated", async () => {
    mockAuth.mockResolvedValue({ userId: null });
    mockCurrentUser.mockResolvedValue(null);

    const result = await createCheckoutSession([
      { productId: "p1", name: "Chair", price: 99, quantity: 1 },
    ]);

    expect(result).toEqual({
      success: false,
      error: "Please sign in to checkout",
    });
    expect(mockClientFetch).not.toHaveBeenCalled();
  });

  it("returns error when cart is empty", async () => {
    mockAuth.mockResolvedValue({ userId: "user_123" });
    mockCurrentUser.mockResolvedValue({
      emailAddresses: [{ emailAddress: "test@example.com" }],
      firstName: "Test",
      lastName: "User",
    });

    const result = await createCheckoutSession([]);

    expect(result).toEqual({
      success: false,
      error: "Your cart is empty",
    });
    expect(mockClientFetch).not.toHaveBeenCalled();
  });

  it("returns error when cart items is null", async () => {
    mockAuth.mockResolvedValue({ userId: "user_123" });
    mockCurrentUser.mockResolvedValue({
      emailAddresses: [{ emailAddress: "test@example.com" }],
      firstName: "Test",
      lastName: "User",
    });

    // @ts-expect-error - testing runtime null handling
    const result = await createCheckoutSession(null);

    expect(result.success).toBe(false);
    expect(result.error).toContain("cart is empty");
  });

  it("returns validation errors when product is not found", async () => {
    mockAuth.mockResolvedValue({ userId: "user_123" });
    mockCurrentUser.mockResolvedValue({
      emailAddresses: [{ emailAddress: "test@example.com" }],
      firstName: "Test",
      lastName: "User",
    });
    mockClientFetch.mockResolvedValue([]);

    const result = await createCheckoutSession([
      { productId: "nonexistent", name: "Ghost Chair", price: 99, quantity: 1 },
    ]);

    expect(result).toEqual({
      success: false,
      error: 'Product "Ghost Chair" is no longer available',
    });
    expect(mockCheckoutSessionsCreate).not.toHaveBeenCalled();
  });

  it("returns validation error when product is out of stock", async () => {
    mockAuth.mockResolvedValue({ userId: "user_123" });
    mockCurrentUser.mockResolvedValue({
      emailAddresses: [{ emailAddress: "test@example.com" }],
      firstName: "Test",
      lastName: "User",
    });
    mockClientFetch.mockResolvedValue([
      {
        _id: "p1",
        name: "Chair",
        price: 99,
        stock: 0,
        image: null,
      },
    ]);

    const result = await createCheckoutSession([
      { productId: "p1", name: "Chair", price: 99, quantity: 1 },
    ]);

    expect(result).toEqual({
      success: false,
      error: '"Chair" is out of stock',
    });
    expect(mockCheckoutSessionsCreate).not.toHaveBeenCalled();
  });

  it("returns validation error when quantity exceeds stock", async () => {
    mockAuth.mockResolvedValue({ userId: "user_123" });
    mockCurrentUser.mockResolvedValue({
      emailAddresses: [{ emailAddress: "test@example.com" }],
      firstName: "Test",
      lastName: "User",
    });
    mockClientFetch.mockResolvedValue([
      {
        _id: "p1",
        name: "Chair",
        price: 99,
        stock: 2,
        image: null,
      },
    ]);

    const result = await createCheckoutSession([
      { productId: "p1", name: "Chair", price: 99, quantity: 5 },
    ]);

    expect(result).toEqual({
      success: false,
      error: 'Only 2 of "Chair" available',
    });
    expect(mockCheckoutSessionsCreate).not.toHaveBeenCalled();
  });

  it("returns success and checkout URL when validation passes", async () => {
    mockAuth.mockResolvedValue({ userId: "user_123" });
    mockCurrentUser.mockResolvedValue({
      emailAddresses: [{ emailAddress: "test@example.com" }],
      firstName: "Test",
      lastName: "User",
    });
    mockClientFetch.mockResolvedValue([
      {
        _id: "p1",
        name: "Chair",
        price: 99,
        stock: 10,
        image: null,
      },
    ]);
    mockGetOrCreateStripeCustomer.mockResolvedValue({
      stripeCustomerId: "cus_123",
      sanityCustomerId: "customer_123",
    });
    mockCheckoutSessionsCreate.mockResolvedValue({
      url: "https://checkout.stripe.com/session_123",
    });

    const result = await createCheckoutSession([
      { productId: "p1", name: "Chair", price: 99, quantity: 2 },
    ]);

    expect(result).toEqual({
      success: true,
      url: "https://checkout.stripe.com/session_123",
    });
    expect(mockGetOrCreateStripeCustomer).toHaveBeenCalledWith(
      "test@example.com",
      "Test User",
      "user_123"
    );
    expect(mockCheckoutSessionsCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        mode: "payment",
        customer: "cus_123",
        metadata: expect.objectContaining({
          clerkUserId: "user_123",
          userEmail: "test@example.com",
          productIds: "p1",
          quantities: "2",
        }),
      })
    );
  });
});

describe("getCheckoutSession", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns error when user is not authenticated", async () => {
    mockAuth.mockResolvedValue({ userId: null });

    const result = await getCheckoutSession("cs_test_123");

    expect(result).toEqual({
      success: false,
      error: "Not authenticated",
    });
    expect(mockCheckoutSessionsRetrieve).not.toHaveBeenCalled();
  });

  it("returns error when session does not belong to user", async () => {
    mockAuth.mockResolvedValue({ userId: "user_123" });
    mockCheckoutSessionsRetrieve.mockResolvedValue({
      id: "cs_test_123",
      metadata: { clerkUserId: "different_user" },
      customer_details: { email: "other@example.com", name: "Other" },
      amount_total: 9900,
      payment_status: "paid",
      line_items: { data: [] },
    });

    const result = await getCheckoutSession("cs_test_123");

    expect(result).toEqual({
      success: false,
      error: "Session not found",
    });
  });

  it("returns session details when session belongs to user", async () => {
    mockAuth.mockResolvedValue({ userId: "user_123" });
    mockCheckoutSessionsRetrieve.mockResolvedValue({
      id: "cs_test_123",
      metadata: { clerkUserId: "user_123" },
      customer_details: {
        email: "test@example.com",
        name: "Test User",
        address: { line1: "123 Main St", city: "NYC" },
      },
      amount_total: 9900,
      payment_status: "paid",
      line_items: {
        data: [
          { description: "Chair", quantity: 1, amount_total: 9900 },
        ],
      },
    });

    const result = await getCheckoutSession("cs_test_123");

    expect(result.success).toBe(true);
    expect(result.session).toBeDefined();
    expect(result.session?.customerEmail).toBe("test@example.com");
    expect(result.session?.amountTotal).toBe(9900);
    expect(result.session?.paymentStatus).toBe("paid");
    expect(result.session?.lineItems).toHaveLength(1);
  });
});
