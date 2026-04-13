import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { apiBaseUrl } from '../constants';
import type {
  Competition,
  CompetitionCreate,
  CompetitionUpdate,
  CompetitionStatus,
  Entry,
  EntryCreate,
  ImageUploadResponse,
  Winner,
} from '../types';

export const api = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({ baseUrl: apiBaseUrl }),
  tagTypes: ['Competition', 'Entry', 'Winner'],
  endpoints: (builder) => ({

    getCompetitions: builder.query<Competition[], { status?: CompetitionStatus } | void>({
      query: (params) => ({
        url: '/competitions/',
        params: params ?? undefined,
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: 'Competition' as const, id })),
              { type: 'Competition' as const, id: 'LIST' },
            ]
          : [{ type: 'Competition' as const, id: 'LIST' }],
    }),

    getCompetitionById: builder.query<Competition, string>({
      query: (id) => `/competitions/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'Competition' as const, id }],
    }),

    createCompetition: builder.mutation<Competition, CompetitionCreate>({
      query: (body) => ({
        url: '/competitions/',
        method: 'POST',
        body,
      }),
      invalidatesTags: [{ type: 'Competition', id: 'LIST' }],
    }),

    updateCompetition: builder.mutation<Competition, { id: string; data: CompetitionUpdate }>({
      query: ({ id, data }) => ({
        url: `/competitions/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Competition' as const, id },
        { type: 'Competition' as const, id: 'LIST' },
      ],
    }),

    deleteCompetition: builder.mutation<void, string>({
      query: (id) => ({
        url: `/competitions/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, _error, id) => [
        { type: 'Competition' as const, id },
        { type: 'Competition' as const, id: 'LIST' },
      ],
    }),

    getEntries: builder.query<Entry[], { competitionId: string; winning_ticket?: number }>({
      query: ({ competitionId, winning_ticket }) => ({
        url: `/competitions/${competitionId}/entries`,
        params: winning_ticket != null ? { winning_ticket } : undefined,
      }),
      providesTags: (_result, _error, { competitionId }) => [
        { type: 'Entry' as const, id: competitionId },
      ],
    }),

    createEntry: builder.mutation<Entry, { competitionId: string; data: EntryCreate }>({
      query: ({ competitionId, data }) => ({
        url: `/competitions/${competitionId}/entries`,
        method: 'POST',
        body: data,
      }),
      invalidatesTags: (_result, _error, { competitionId }) => [
        { type: 'Entry' as const, id: competitionId },
        { type: 'Competition' as const, id: competitionId },
        { type: 'Competition' as const, id: 'LIST' },
      ],
    }),

    announceWinner: builder.mutation<Winner, string>({
      query: (competitionId) => ({
        url: `/competitions/${competitionId}/announce-winner`,
        method: 'POST',
      }),
      invalidatesTags: (_result, _error, competitionId) => [
        { type: 'Winner' as const, id: competitionId },
        { type: 'Competition' as const, id: competitionId },
        { type: 'Competition' as const, id: 'LIST' },
      ],
    }),

    uploadImage: builder.mutation<ImageUploadResponse, FormData>({
      query: (formData) => ({
        url: '/upload/image',
        method: 'POST',
        body: formData,
      }),
    }),
  }),
});

export const {
  useGetCompetitionsQuery,
  useGetCompetitionByIdQuery,
  useCreateCompetitionMutation,
  useUpdateCompetitionMutation,
  useDeleteCompetitionMutation,
  useGetEntriesQuery,
  useCreateEntryMutation,
  useAnnounceWinnerMutation,
  useUploadImageMutation,
} = api;

/** Returns the backend URL for streaming a CSV download of competition entries. */
export const buildEntriesCsvUrl = (competitionId: string): string =>
  `${apiBaseUrl}/competitions/${competitionId}/entries?export=csv`;
