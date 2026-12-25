import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface RecentToolEntry {
  slug: string;
  kind: "tool" | "ai-tool";
  openedAt: number;
}

interface BopStoreState {
  favorites: string[];
  recentTools: RecentToolEntry[];
  searchHistory: string[];
  sidebarCollapsed: boolean;
  commandPaletteOpen: boolean;
  toggleFavorite: (slug: string) => void;
  isFavorite: (slug: string) => boolean;
  recordRecentTool: (slug: string, kind?: "tool" | "ai-tool") => void;
  clearRecentTools: () => void;
  addSearchHistory: (query: string) => void;
  clearSearchHistory: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebar: () => void;
  setCommandPaletteOpen: (open: boolean) => void;
}

export const useBopStore = create<BopStoreState>()(
  persist(
    (set, get) => ({
      favorites: [],
      recentTools: [],
      searchHistory: [],
      sidebarCollapsed: false,
      commandPaletteOpen: false,

      toggleFavorite: (slug) =>
        set((state) => {
          const exists = state.favorites.includes(slug);
          return {
            favorites: exists
              ? state.favorites.filter((s) => s !== slug)
              : [slug, ...state.favorites],
          };
        }),

      isFavorite: (slug) => get().favorites.includes(slug),

      recordRecentTool: (slug, kind = "tool") =>
        set((state) => {
          const filtered = state.recentTools.filter((item) => item.slug !== slug);
          return {
            recentTools: [{ slug, kind, openedAt: Date.now() }, ...filtered].slice(0, 16),
          };
        }),

      clearRecentTools: () => set({ recentTools: [] }),

      addSearchHistory: (query) => {
        const trimmed = query.trim();
        if (!trimmed) return;
        set((state) => {
          const filtered = state.searchHistory.filter(
            (q) => q.toLowerCase() !== trimmed.toLowerCase()
          );
          return {
            searchHistory: [trimmed, ...filtered].slice(0, 8),
          };
        });
      },

      clearSearchHistory: () => set({ searchHistory: [] }),

      setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
      toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
      setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),
    }),
    {
      name: "bop-preferences-v1",
      partialize: (state) => ({
        favorites: state.favorites,
        recentTools: state.recentTools,
        searchHistory: state.searchHistory,
        sidebarCollapsed: state.sidebarCollapsed,
      }),
    }
  )
);
