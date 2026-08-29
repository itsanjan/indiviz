import { create } from "zustand";
import { persist } from "zustand/middleware";

interface AdminState {
  adminMode: boolean;
  toggleAdminMode: () => void;
}

/**
 * Client-side-only visibility toggle for the admin monitoring pages.
 * Indiviz has no auth in v1 (single-user, local-dev tool) — this is not
 * access control, just a way to keep the ops/debug pages out of the way
 * during normal use.
 */
export const useAdminStore = create<AdminState>()(
  persist(
    (set) => ({
      adminMode: false,
      toggleAdminMode: () => set((s) => ({ adminMode: !s.adminMode })),
    }),
    { name: "indiviz-admin-mode" }
  )
);
