export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export interface ApiProblemDetails {
  status?: number;
  title?: string;
  detail?: string;
  instance?: string;
  errors?: Record<string, string[]>;
}
