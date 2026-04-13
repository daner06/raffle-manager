export { store } from './store';
export type { RootState, AppDispatch } from './store';

export { useAppDispatch, useAppSelector } from './hooks';

export { setStatusFilter, selectStatusFilter } from './slices/competitionsSlice';

export { clearLastWinner, selectAnnouncedWinners, selectLastWinner } from './slices/winnersSlice';

export {
  api,
  useGetCompetitionsQuery,
  useGetCompetitionByIdQuery,
  useCreateCompetitionMutation,
  useUpdateCompetitionMutation,
  useDeleteCompetitionMutation,
  useGetEntriesQuery,
  useCreateEntryMutation,
  useAnnounceWinnerMutation,
  useUploadImageMutation,
  buildEntriesCsvUrl,
} from './apiSlice';
