import type {
  AddMemberRequest,
  AuthResponse,
  CreateProjectRequest,
  CreateTaskRequest,
  LoginRequest,
  PageResponse,
  Project,
  RegisterRequest,
  Task,
  TaskStatus,
  UpdateTaskStatusRequest,
} from "@/types/api";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://localhost:8080";

const TOKEN_STORAGE_KEY = "taskflow_token";
const USER_STORAGE_KEY = "taskflow_user";

export class ApiClientError extends Error {
  status: number;
  details?: Record<string, string>;

  constructor(message: string, status: number, details?: Record<string, string>) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.details = details;
  }
}

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function getStoredUser(): AuthResponse | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(USER_STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthResponse;
  } catch {
    return null;
  }
}

export function saveAuthSession(auth: AuthResponse): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(TOKEN_STORAGE_KEY, auth.token);
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(auth));
}

export function clearAuthSession(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(USER_STORAGE_KEY);
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers);

  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get("content-type") || "";
  const isJson = contentType.includes("application/json");
  const payload = isJson ? await response.json().catch(() => null) : await response.text().catch(() => "");

  if (!response.ok) {
    const message =
      (typeof payload === "object" && payload && (payload.message || payload.error)) ||
      (typeof payload === "string" && payload) ||
      `Request failed with status ${response.status}`;

    const details =
      typeof payload === "object" && payload && typeof payload.errors === "object"
        ? (payload.errors as Record<string, string>)
        : undefined;

    throw new ApiClientError(message, response.status, details);
  }

  return payload as T;
}

export const authApi = {
  register: (data: RegisterRequest) =>
    request<AuthResponse>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  login: (data: LoginRequest) =>
    request<AuthResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(data),
    }),
};

export const projectsApi = {
  list: () => request<Project[]>("/api/projects"),

  create: (data: CreateProjectRequest) =>
    request<Project>("/api/projects", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  addMember: (projectId: number, data: AddMemberRequest) =>
    request<Project>(`/api/projects/${projectId}/members`, {
      method: "POST",
      body: JSON.stringify(data),
    }),

  remove: (projectId: number) =>
    request<void>(`/api/projects/${projectId}`, {
      method: "DELETE",
    }),
};

export const tasksApi = {
  list: (
    projectId: number,
    params?: { status?: TaskStatus | "ALL"; page?: number; size?: number }
  ) => {
    const search = new URLSearchParams();
    if (params?.status && params.status !== "ALL") {
      search.set("status", params.status);
    }
    if (params?.page !== undefined) {
      search.set("page", String(params.page));
    }
    if (params?.size !== undefined) {
      search.set("size", String(params.size));
    }
    const qs = search.toString();
    return request<PageResponse<Task>>(
      `/api/projects/${projectId}/tasks${qs ? `?${qs}` : ""}`
    );
  },

  create: (projectId: number, data: CreateTaskRequest) =>
    request<Task>(`/api/projects/${projectId}/tasks`, {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateStatus: (projectId: number, taskId: number, data: UpdateTaskStatusRequest) =>
    request<Task>(`/api/projects/${projectId}/tasks/${taskId}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  remove: (projectId: number, taskId: number) =>
    request<void>(`/api/projects/${projectId}/tasks/${taskId}`, {
      method: "DELETE",
    }),
};
