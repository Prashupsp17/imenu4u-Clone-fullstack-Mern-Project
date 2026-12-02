import type { ApiResponse, User } from "@/types";
import { apiClient } from "../client";

export interface AuthResult {
  /** The JWT is delivered as an httpOnly cookie; the body copy is ignored by the frontend. */
  token?: string;
  user: User;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput {
  name: string;
  email: string;
  phone?: string;
  password: string;
  confirmPassword?: string;
}

export interface AuthFailure {
  message: string;
  errors?: Record<string, string>;
}

/** Backend stores merchants as "owner"; the frontend calls them "restaurant_owner". */
function normalizeAuthResult(result: AuthResult): AuthResult {
  const role = (result.user.role as string) === "owner" ? "restaurant_owner" : result.user.role;
  return { ...result, user: { ...result.user, role } };
}

async function postAuth(path: string, body: unknown): Promise<ApiResponse<AuthResult>> {
  const { data } = await apiClient.post<ApiResponse<AuthResult>>(path, body);
  return data.data ? { ...data, data: normalizeAuthResult(data.data) } : data;
}

export function login(input: LoginInput) {
  return postAuth("/auth/login", input);
}

export function registerMerchant(input: RegisterInput) {
  return postAuth("/auth/register", input);
}

export function registerCustomer(input: RegisterInput) {
  return postAuth("/auth/register/customer", input);
}

export async function getMe(): Promise<ApiResponse<User>> {
  const { data } = await apiClient.get<ApiResponse<Omit<User, "role"> & { role: string }>>(
    "/auth/me"
  );
  if (!data.data) return data as ApiResponse<User>;
  const role = data.data.role === "owner" ? "restaurant_owner" : data.data.role;
  return { ...data, data: { ...data.data, role } as User };
}

export async function logout(): Promise<ApiResponse> {
  const { data } = await apiClient.post<ApiResponse>("/auth/logout");
  return data;
}
