import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { authApi } from "@/lib/api";
import type { AuthFailure, AuthResult, LoginInput, RegisterInput } from "@/lib/api/services/authApi";
import type { User } from "@/types";

/**
 * The JWT lives in an httpOnly cookie set by the backend, so JavaScript never sees it.
 * We only keep the (non-secret) user object, in Redux + localStorage, for instant UI.
 * `fetchMeThunk` re-checks it against the cookie on every app load.
 */
interface AuthState {
  user: User | null;
  /** true once we know for sure whether someone is logged in */
  ready: boolean;
  loading: boolean;
  error: string | null;
}

const USER_KEY = "user";

const loadStoredUser = (): User | null => {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
};

const storeUser = (user: User | null) => {
  if (typeof window === "undefined") return;
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
  else localStorage.removeItem(USER_KEY);
};

// The server has no localStorage, so the first render is "no user" on both server and client
// (avoids hydration mismatches). `hydrateUser` fills in the cached user right after mount.
const initialState: AuthState = {
  user: null,
  ready: false,
  loading: false,
  error: null,
};

type ThunkConfig = { rejectValue: AuthFailure };

function toResult(res: Awaited<ReturnType<typeof authApi.login>>, fallback: string) {
  if (!res.success || !res.data) {
    return { failure: { message: res.message ?? fallback, errors: res.errors } satisfies AuthFailure };
  }
  return { data: res.data };
}

export const loginThunk = createAsyncThunk<AuthResult, LoginInput, ThunkConfig>(
  "auth/login",
  async (input, { rejectWithValue }) => {
    const out = toResult(await authApi.login(input), "Login failed");
    return out.data ?? rejectWithValue(out.failure!);
  }
);

export const registerThunk = createAsyncThunk<AuthResult, RegisterInput, ThunkConfig>(
  "auth/register",
  async (input, { rejectWithValue }) => {
    const out = toResult(await authApi.registerCustomer(input), "Register failed");
    return out.data ?? rejectWithValue(out.failure!);
  }
);

export const registerMerchantThunk = createAsyncThunk<AuthResult, RegisterInput, ThunkConfig>(
  "auth/registerMerchant",
  async (input, { rejectWithValue }) => {
    const out = toResult(await authApi.registerMerchant(input), "Register failed");
    return out.data ?? rejectWithValue(out.failure!);
  }
);

/** Asks the backend "who does my cookie belong to?" */
export const fetchMeThunk = createAsyncThunk<User, void, ThunkConfig>(
  "auth/fetchMe",
  async (_, { rejectWithValue }) => {
    const res = await authApi.getMe();
    if (!res.success || !res.data) {
      return rejectWithValue({ message: res.message ?? "Not signed in" });
    }
    return res.data;
  }
);

/** Clears the cookie on the backend, then the local user. */
export const logoutThunk = createAsyncThunk<void, void>(
  "auth/logoutRemote",
  async (_, { dispatch }) => {
    try {
      await authApi.logout();
    } finally {
      dispatch(logout());
    }
  }
);

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    hydrateUser(state) {
      if (!state.user) state.user = loadStoredUser();
    },
    logout(state) {
      state.user = null;
      state.error = null;
      storeUser(null);
    },
  },
  extraReducers: (builder) => {
    const onPending = (state: AuthState) => {
      state.loading = true;
      state.error = null;
    };
    const onSuccess = (state: AuthState, user: User) => {
      state.loading = false;
      state.ready = true;
      state.user = user;
      storeUser(user);
    };

    builder
      .addCase(loginThunk.pending, onPending)
      .addCase(loginThunk.fulfilled, (state, action) => onSuccess(state, action.payload.user))
      .addCase(loginThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message ?? action.error.message ?? "Login failed";
      })
      .addCase(registerThunk.pending, onPending)
      .addCase(registerThunk.fulfilled, (state, action) => onSuccess(state, action.payload.user))
      .addCase(registerThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message ?? action.error.message ?? "Register failed";
      })
      .addCase(registerMerchantThunk.pending, onPending)
      .addCase(registerMerchantThunk.fulfilled, (state, action) =>
        onSuccess(state, action.payload.user)
      )
      .addCase(registerMerchantThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message ?? action.error.message ?? "Register failed";
      })
      .addCase(fetchMeThunk.fulfilled, (state, action) => onSuccess(state, action.payload))
      .addCase(fetchMeThunk.rejected, (state) => {
        // Cookie missing/expired/invalid: forget the cached user.
        state.loading = false;
        state.ready = true;
        state.user = null;
        storeUser(null);
      });
  },
});

export const { logout, hydrateUser } = authSlice.actions;
export default authSlice.reducer;
