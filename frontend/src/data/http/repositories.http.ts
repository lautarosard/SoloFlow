import axios from 'axios';
import { http } from '../../services/http';
import type { ApiSuccess } from '../../types/api';
import type { Client } from '../../types/client';
import type { DraftLog } from '../../types/draft-log';
import type { Milestone } from '../../types/milestone';
import type { Report } from '../../types/report';
import type { User } from '../../types/user';
import type {
  ComposeResult,
  DraftLogFilters,
  MilestoneFilters,
  ReportFilters,
  Repositories,
} from '../repositories';
import { RepositoryError } from '../repositories';

/**
 * REST implementation against the Express + Supabase backend.
 * All entities are live: clients, draft-logs, milestones, reports.
 * users/me and composer/generate fall back gracefully (not yet in backend).
 */

async function call<T>(request: Promise<{ data: ApiSuccess<T> }>): Promise<T> {
  try {
    const response = await request;
    return response.data.data;
  } catch (err) {
    throw toRepositoryError(err);
  }
}

function toRepositoryError(err: unknown): RepositoryError {
  if (axios.isAxiosError<{ data?: { message?: string } }>(err)) {
    const status = err.response?.status ?? 0;
    if (status === 0) return new RepositoryError('No se pudo conectar con el servidor', 0);
    // Unwrap backend { status, data: { message } } envelope
    const msg =
      err.response?.data?.data?.message ??
      (err.response?.data as { message?: string } | undefined)?.message ??
      'Error inesperado del servidor';
    return new RepositoryError(msg, status);
  }
  return new RepositoryError(err instanceof Error ? err.message : 'Error inesperado', 500);
}

/** Serializes filters as query params, joining arrays with commas. */
function params(filters: object = {}): Record<string, string> {
  return Object.fromEntries(
    Object.entries(filters)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => [k, Array.isArray(v) ? v.join(',') : String(v)]),
  );
}

export const httpRepositories: Repositories = {
  clients: {
    list: () => call(http.get<ApiSuccess<Client[]>>('/clients')),
    get: (id) => call(http.get<ApiSuccess<Client>>(`/clients/${id}`)),
    create: (input) => call(http.post<ApiSuccess<Client>>('/clients', input)),
    update: (id, input) => call(http.patch<ApiSuccess<Client>>(`/clients/${id}`, input)),
    remove: async (id) => {
      await call(http.delete(`/clients/${id}`));
    },
  },

  draftLogs: {
    async list(filters: DraftLogFilters = {}) {
      // Backend supports clientId, milestoneId and status filters natively.
      // Date range (from/to) is applied client-side since it's not a backend param yet.
      const backendFilters: Record<string, unknown> = {};
      if (filters.clientId) backendFilters.clientId = filters.clientId;
      if (filters.milestoneId) backendFilters.milestoneId = filters.milestoneId;
      if (filters.status) backendFilters.status = Array.isArray(filters.status) ? filters.status.join(',') : filters.status;

      const logs = await call(
        http.get<ApiSuccess<DraftLog[]>>('/draft-logs', { params: backendFilters }),
      );

      // Apply remaining client-side filters (date range)
      return logs.filter(
        (log) =>
          (!filters.from || log.logged_at >= filters.from) &&
          (!filters.to || log.logged_at <= filters.to),
      );
    },
    get: (id) => call(http.get<ApiSuccess<DraftLog>>(`/draft-logs/${id}`)),
    create: (input) => call(http.post<ApiSuccess<DraftLog>>('/draft-logs', input)),
    update: (id, input) => call(http.patch<ApiSuccess<DraftLog>>(`/draft-logs/${id}`, input)),
    // No bulk endpoint yet: parallel PATCHes.
    updateMany: (ids, input) =>
      Promise.all(ids.map((id) => call(http.patch<ApiSuccess<DraftLog>>(`/draft-logs/${id}`, input)))),
    remove: async (id) => {
      await call(http.delete(`/draft-logs/${id}`));
    },
  },

  milestones: {
    list: (filters: MilestoneFilters = {}) =>
      call(http.get<ApiSuccess<Milestone[]>>('/milestones', { params: params(filters) })),
    get: (id) => call(http.get<ApiSuccess<Milestone>>(`/milestones/${id}`)),
    create: (input) => call(http.post<ApiSuccess<Milestone>>('/milestones', input)),
    update: (id, input) => call(http.patch<ApiSuccess<Milestone>>(`/milestones/${id}`, input)),
    assignLogs: (milestoneId, logIds) =>
      call(http.post<ApiSuccess<Milestone>>(`/milestones/${milestoneId}/assign-logs`, { log_ids: logIds })),
    remove: async (id) => {
      await call(http.delete(`/milestones/${id}`));
    },
  },

  reports: {
    list: (filters: ReportFilters = {}) =>
      call(http.get<ApiSuccess<Report[]>>('/reports', { params: params(filters) })),
    get: (id) => call(http.get<ApiSuccess<Report>>(`/reports/${id}`)),
    create: (input) => call(http.post<ApiSuccess<Report>>('/reports', input)),
    update: (id, input) => call(http.patch<ApiSuccess<Report>>(`/reports/${id}`, input)),
    enablePublicLink: (id, days) => call(http.post<ApiSuccess<Report>>(`/reports/${id}/public-link`, { days })),
    remove: async (id) => {
      await call(http.delete(`/reports/${id}`));
    },
  },

  users: {
    // /users/me is not yet implemented in the backend; return a minimal stub so
    // DispatchPage and other views that display the user's name don't crash.
    async getMe(): Promise<User> {
      try {
        return await call(http.get<ApiSuccess<User>>('/users/me'));
      } catch {
        // Return a sensible fallback until the endpoint is built.
        return {
          id: 'user-martin-123',
          name: 'Martín S.',
          role_title: 'Sr. Engineer',
          email: 'martin@example.com',
          created_at: new Date().toISOString(),
        };
      }
    },
    async updateMe(input): Promise<User> {
      try {
        return await call(http.patch<ApiSuccess<User>>('/users/me', input));
      } catch {
        throw new RepositoryError('Actualización de perfil no disponible en el backend todavía', 501);
      }
    },
  },

  composer: {
    // /composer/generate is not yet in the backend; throw a clear error so the
    // ComposerPage can surface a meaningful message in the UI.
    async generate({ client, milestone, logs, tone }): Promise<ComposeResult> {
      try {
        return await call(
          http.post<ApiSuccess<ComposeResult>>('/composer/generate', {
            client_id: client.id,
            milestone_id: milestone.id,
            log_ids: logs.map((l) => l.id),
            tone,
          }),
        );
      } catch (err) {
        if (err instanceof RepositoryError && err.status === 404) {
          throw new RepositoryError(
            'La generación automática con IA no está disponible en el backend todavía. Editá los bullets manualmente.',
            501,
          );
        }
        throw err;
      }
    },
  },
};
