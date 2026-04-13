import { createSlice } from '@reduxjs/toolkit';
import type { Winner } from '../../types';
import { api } from '../apiSlice';
import type { RootState } from '../store';

interface WinnersUIState {
  announcedWinners: Winner[];
  lastWinner: Winner | null;
}

const initialState: WinnersUIState = {
  announcedWinners: [],
  lastWinner: null,
};

const winnersSlice = createSlice({
  name: 'winners',
  initialState,
  reducers: {
    clearLastWinner(state) {
      state.lastWinner = null;
    },
  },
  extraReducers: (builder) => {
    builder.addMatcher(api.endpoints.announceWinner.matchFulfilled, (state, { payload }) => {
      // Avoid duplicates if the same competition announces again
      const exists = state.announcedWinners.some((w) => w.competition_id === payload.competition_id);
      if (!exists) {
        state.announcedWinners.unshift(payload);
      }
      state.lastWinner = payload;
    });
  },
});

export const { clearLastWinner } = winnersSlice.actions;
export default winnersSlice.reducer;

export const selectAnnouncedWinners = (state: RootState) => state.winners.announcedWinners;
export const selectLastWinner = (state: RootState) => state.winners.lastWinner;
