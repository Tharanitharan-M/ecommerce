import { describe, it, expect, beforeEach } from "vitest";
import { createCartStore } from "./cart-store";

describe("createCartStore", () => {
  beforeEach(() => {
    // Clear localStorage to avoid cross-test pollution from persist middleware
    if (typeof localStorage !== "undefined") {
      localStorage.clear();
    }
  });

  describe("addItem", () => {
    it("adds new item to empty cart", () => {
      const store = createCartStore();
      const item = { productId: "p1", name: "Chair", price: 99 };

      store.getState().addItem(item);

      expect(store.getState().items).toHaveLength(1);
      expect(store.getState().items[0]).toMatchObject({
        productId: "p1",
        name: "Chair",
        price: 99,
        quantity: 1,
      });
    });

    it("adds item with custom quantity", () => {
      const store = createCartStore();
      const item = { productId: "p1", name: "Chair", price: 99 };

      store.getState().addItem(item, 3);

      expect(store.getState().items[0].quantity).toBe(3);
    });

    it("increments quantity when item already exists", () => {
      const store = createCartStore();
      const item = { productId: "p1", name: "Chair", price: 99 };

      store.getState().addItem(item, 2);
      store.getState().addItem(item, 3);

      expect(store.getState().items).toHaveLength(1);
      expect(store.getState().items[0].quantity).toBe(5);
    });

    it("adds item with image", () => {
      const store = createCartStore();
      const item = {
        productId: "p1",
        name: "Chair",
        price: 99,
        image: "https://example.com/chair.jpg",
      };

      store.getState().addItem(item);

      expect(store.getState().items[0].image).toBe(
        "https://example.com/chair.jpg"
      );
    });

    it("keeps other items when adding new one", () => {
      const store = createCartStore();
      store.getState().addItem({ productId: "p1", name: "Chair", price: 99 });
      store.getState().addItem({ productId: "p2", name: "Table", price: 199 });

      expect(store.getState().items).toHaveLength(2);
    });
  });

  describe("removeItem", () => {
    it("removes item by productId", () => {
      const store = createCartStore();
      store.getState().addItem({ productId: "p1", name: "Chair", price: 99 });
      store.getState().addItem({ productId: "p2", name: "Table", price: 199 });

      store.getState().removeItem("p1");

      expect(store.getState().items).toHaveLength(1);
      expect(store.getState().items[0].productId).toBe("p2");
    });

    it("does nothing when removing non-existent item", () => {
      const store = createCartStore();
      store.getState().addItem({ productId: "p1", name: "Chair", price: 99 });

      store.getState().removeItem("p99");

      expect(store.getState().items).toHaveLength(1);
    });

    it("empties cart when removing last item", () => {
      const store = createCartStore();
      store.getState().addItem({ productId: "p1", name: "Chair", price: 99 });

      store.getState().removeItem("p1");

      expect(store.getState().items).toHaveLength(0);
    });
  });

  describe("updateQuantity", () => {
    it("updates quantity for existing item", () => {
      const store = createCartStore();
      store.getState().addItem({ productId: "p1", name: "Chair", price: 99 });

      store.getState().updateQuantity("p1", 5);

      expect(store.getState().items[0].quantity).toBe(5);
    });

    it("removes item when quantity is zero", () => {
      const store = createCartStore();
      store.getState().addItem({ productId: "p1", name: "Chair", price: 99 });

      store.getState().updateQuantity("p1", 0);

      expect(store.getState().items).toHaveLength(0);
    });

    it("removes item when quantity is negative", () => {
      const store = createCartStore();
      store.getState().addItem({ productId: "p1", name: "Chair", price: 99 });

      store.getState().updateQuantity("p1", -1);

      expect(store.getState().items).toHaveLength(0);
    });

    it("does nothing when updating non-existent item", () => {
      const store = createCartStore();
      store.getState().addItem({ productId: "p1", name: "Chair", price: 99 });

      store.getState().updateQuantity("p99", 10);

      expect(store.getState().items).toHaveLength(1);
      expect(store.getState().items[0].quantity).toBe(1);
    });
  });

  describe("clearCart", () => {
    it("removes all items", () => {
      const store = createCartStore();
      store.getState().addItem({ productId: "p1", name: "Chair", price: 99 });
      store.getState().addItem({ productId: "p2", name: "Table", price: 199 });

      store.getState().clearCart();

      expect(store.getState().items).toHaveLength(0);
    });

    it("does nothing when cart is already empty", () => {
      const store = createCartStore();
      store.getState().clearCart();
      expect(store.getState().items).toHaveLength(0);
    });
  });

  describe("toggleCart", () => {
    it("opens cart when closed", () => {
      const store = createCartStore();
      expect(store.getState().isOpen).toBe(false);

      store.getState().toggleCart();
      expect(store.getState().isOpen).toBe(true);
    });

    it("closes cart when open", () => {
      const store = createCartStore();
      store.getState().openCart();
      expect(store.getState().isOpen).toBe(true);

      store.getState().toggleCart();
      expect(store.getState().isOpen).toBe(false);
    });
  });

  describe("openCart and closeCart", () => {
    it("openCart sets isOpen to true", () => {
      const store = createCartStore();
      store.getState().openCart();
      expect(store.getState().isOpen).toBe(true);
    });

    it("closeCart sets isOpen to false", () => {
      const store = createCartStore();
      store.getState().openCart();
      store.getState().closeCart();
      expect(store.getState().isOpen).toBe(false);
    });
  });

  describe("initial state", () => {
    it("starts with empty items and closed cart", () => {
      const store = createCartStore();
      expect(store.getState().items).toEqual([]);
      expect(store.getState().isOpen).toBe(false);
    });

    it("accepts custom initial state", () => {
      const store = createCartStore({
        items: [
          { productId: "p1", name: "Chair", price: 99, quantity: 1 },
        ],
        isOpen: true,
      });
      expect(store.getState().items).toHaveLength(1);
      expect(store.getState().isOpen).toBe(true);
    });
  });
});
