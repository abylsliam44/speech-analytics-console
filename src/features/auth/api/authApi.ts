import { baseApi } from '@/shared/api/baseApi';
import type { LoginRequest, LoginResponse, User } from '@/shared/api/contracts';

export const authApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    login: build.mutation<LoginResponse, LoginRequest>({
      query: (body) => ({ url: '/auth/login', method: 'POST', body }),
    }),
    getMe: build.query<User, void>({
      query: () => '/auth/me',
      providesTags: ['Me'],
    }),
    updateProfile: build.mutation<User, Partial<Pick<User, 'name' | 'team'>>>({
      query: (body) => ({ url: '/auth/me', method: 'PATCH', body }),
      invalidatesTags: ['Me'],
    }),
  }),
});

export const { useLoginMutation, useGetMeQuery, useUpdateProfileMutation } = authApi;
