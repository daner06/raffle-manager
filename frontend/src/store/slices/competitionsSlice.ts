import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { CompetitionStatus } from '../../types';
import type { RootState } from '../store';

type StatusFilter = 'all' | CompetitionStatus;

interface CompetitionsUIState {
  statusFilter: StatusFilter;
}

const initialState: CompetitionsUIState = {
  statusFilter: 'all',
};

const competitionsSlice = createSlice({
  name: 'competitions',
  initialState,
  reducers: {
    setStatusFilter(state, action: PayloadAction<StatusFilter>) {
      state.statusFilter = action.payload;
    },
  },
});

export const { setStatusFilter } = competitionsSlice.actions;
export default competitionsSlice.reducer;

export const selectStatusFilter = (state: RootState) => state.competitions.statusFilter;
