"use client";

import { create } from "zustand";

type CartDrawerReason = "add" | "bag";

interface CartDrawerState {
	isOpen: boolean;
	/** Why the drawer opened: a fresh add, or the shopper pressing the bag. */
	reason: CartDrawerReason;
	open: (reason?: CartDrawerReason) => void;
	close: () => void;
}

/**
 * Open/closed state for the mini-cart drawer.
 *
 * It lives outside React on purpose: the drawer is mounted once in the (main)
 * layout, while the triggers (header bag, mobile bottom bar, "add to cart"
 * buttons) are scattered across server layouts and client components. A store
 * lets any of them open it without threading a provider through the layouts.
 */
export const useCartDrawer = create<CartDrawerState>((set) => ({
	isOpen: false,
	reason: "bag",
	open: (reason = "bag") => set({ isOpen: true, reason }),
	close: () => set({ isOpen: false }),
}));

/** Open the drawer from event handlers and server-action callbacks. */
export const openCartDrawer = (reason?: CartDrawerReason) => useCartDrawer.getState().open(reason);
