import { describe, it, expect } from "vitest";
import { createChatStore } from "./chat-store";

describe("createChatStore", () => {
  describe("openChat", () => {
    it("sets isOpen to true", () => {
      const store = createChatStore();
      expect(store.getState().isOpen).toBe(false);

      store.getState().openChat();
      expect(store.getState().isOpen).toBe(true);
    });
  });

  describe("closeChat", () => {
    it("sets isOpen to false", () => {
      const store = createChatStore();
      store.getState().openChat();
      expect(store.getState().isOpen).toBe(true);

      store.getState().closeChat();
      expect(store.getState().isOpen).toBe(false);
    });
  });

  describe("openChatWithMessage", () => {
    it("opens chat and sets pending message", () => {
      const store = createChatStore();
      const message = "Show me oak furniture";

      store.getState().openChatWithMessage(message);

      expect(store.getState().isOpen).toBe(true);
      expect(store.getState().pendingMessage).toBe(message);
    });

    it("overwrites previous pending message", () => {
      const store = createChatStore();
      store.getState().openChatWithMessage("First message");
      store.getState().openChatWithMessage("Second message");

      expect(store.getState().pendingMessage).toBe("Second message");
    });
  });

  describe("toggleChat", () => {
    it("opens chat when closed", () => {
      const store = createChatStore();
      expect(store.getState().isOpen).toBe(false);

      store.getState().toggleChat();
      expect(store.getState().isOpen).toBe(true);
    });

    it("closes chat when open", () => {
      const store = createChatStore();
      store.getState().openChat();
      expect(store.getState().isOpen).toBe(true);

      store.getState().toggleChat();
      expect(store.getState().isOpen).toBe(false);
    });
  });

  describe("clearPendingMessage", () => {
    it("clears pending message", () => {
      const store = createChatStore();
      store.getState().openChatWithMessage("Some message");
      expect(store.getState().pendingMessage).toBe("Some message");

      store.getState().clearPendingMessage();
      expect(store.getState().pendingMessage).toBeNull();
    });

    it("does not affect isOpen state", () => {
      const store = createChatStore();
      store.getState().openChatWithMessage("Message");
      expect(store.getState().isOpen).toBe(true);

      store.getState().clearPendingMessage();
      expect(store.getState().isOpen).toBe(true);
    });
  });

  describe("initial state", () => {
    it("starts with closed chat and no pending message", () => {
      const store = createChatStore();
      expect(store.getState().isOpen).toBe(false);
      expect(store.getState().pendingMessage).toBeNull();
    });

    it("accepts custom initial state", () => {
      const store = createChatStore({
        isOpen: true,
        pendingMessage: "Initial message",
      });
      expect(store.getState().isOpen).toBe(true);
      expect(store.getState().pendingMessage).toBe("Initial message");
    });
  });
});
