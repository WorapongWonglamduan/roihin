import { create } from "zustand";

interface ConfiguratorState {
  sizeOptionId: string | null;
  beadCount: number;
  wholePiece: Record<string, string>;
  /** Always fully populated (length === beadCount), never null entries — see selectSize. */
  beads: string[];
  /** Which bead position the catalog picker is currently editing; null = nothing selected. */
  selectedBeadIndex: number | null;

  selectSize: (sizeOptionId: string, beadCount: number, defaultBeadOptionId: string) => void;
  selectWholePieceOption: (groupId: string, optionId: string) => void;
  assignBead: (index: number, optionId: string) => void;
  setAllBeads: (optionId: string) => void;
  selectBeadForEditing: (index: number | null) => void;
  reset: () => void;
}

const initialState = {
  sizeOptionId: null,
  beadCount: 0,
  wholePiece: {},
  beads: [] as string[],
  selectedBeadIndex: null,
};

export const useConfiguratorStore = create<ConfiguratorState>((set) => ({
  ...initialState,

  // Resizing preserves existing picks by position (whether growing or shrinking — both are just
  // "read positions 0..beadCount-1 from the existing array, default-fill whatever's missing").
  selectSize: (sizeOptionId, beadCount, defaultBeadOptionId) =>
    set((state) => ({
      sizeOptionId,
      beadCount,
      beads: Array.from({ length: beadCount }, (_, i) => state.beads[i] ?? defaultBeadOptionId),
      selectedBeadIndex:
        state.selectedBeadIndex !== null && state.selectedBeadIndex < beadCount ? state.selectedBeadIndex : null,
    })),

  selectWholePieceOption: (groupId, optionId) =>
    set((state) => ({ wholePiece: { ...state.wholePiece, [groupId]: optionId } })),

  assignBead: (index, optionId) =>
    set((state) => ({
      beads: state.beads.map((current, i) => (i === index ? optionId : current)),
    })),

  setAllBeads: (optionId) => set((state) => ({ beads: state.beads.map(() => optionId) })),

  selectBeadForEditing: (index) => set({ selectedBeadIndex: index }),

  reset: () => set(initialState),
}));
