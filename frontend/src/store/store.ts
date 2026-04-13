import { configureStore } from '@reduxjs/toolkit';
import { api } from './apiSlice';
import competitionsReducer from './slices/competitionsSlice';
import winnersReducer from './slices/winnersSlice';

export const store = configureStore({
  reducer: {
    [api.reducerPath]: api.reducer,
    competitions: competitionsReducer,
    winners: winnersReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(api.middleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
