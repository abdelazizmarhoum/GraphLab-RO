import { create } from 'zustand';

const useShortestPathStore = create((set) => ({
  algorithm: 'dijkstra',
  source: '',
  destination: '',
  trace: [],
  stepIndex: 0,
  isPlaying: false,
  result: null,
  error: null,

  setAlgorithm(algorithm) {
    set({ algorithm, result: null, error: null, trace: [], stepIndex: 0, isPlaying: false });
  },

  setEndpoints(source, destination) {
    set({ source, destination, result: null, error: null });
  },

  setResult(result) {
    set({
      result: result.ok ? result : null,
      error: result.ok ? null : result.error,
      trace: result.trace ?? [],
      stepIndex: 0,
      isPlaying: false,
    });
  },

  nextStep() {
    set((state) => ({
      stepIndex: Math.min(state.stepIndex + 1, Math.max(state.trace.length - 1, 0)),
      isPlaying: false,
    }));
  },

  previousStep() {
    set((state) => ({
      stepIndex: Math.max(state.stepIndex - 1, 0),
      isPlaying: false,
    }));
  },

  setStep(stepIndex) {
    set((state) => ({
      stepIndex: Math.max(0, Math.min(stepIndex, Math.max(state.trace.length - 1, 0))),
    }));
  },

  setPlaying(isPlaying) {
    set({ isPlaying });
  },

  reset() {
    set((state) => ({ stepIndex: 0, isPlaying: false, error: state.error }));
  },
}));

export default useShortestPathStore;

