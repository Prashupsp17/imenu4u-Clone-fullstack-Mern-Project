"use client";

import { ReactNode, useEffect } from "react";
import { Provider } from "react-redux";
import { store } from "@/store/store";
import { fetchMeThunk, hydrateUser } from "@/store/slices/authSlice";

/** On every full page load: show the cached user, then confirm the cookie is still valid. */
function AuthBootstrap() {
  useEffect(() => {
    store.dispatch(hydrateUser());
    void store.dispatch(fetchMeThunk());
  }, []);
  return null;
}

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <Provider store={store}>
      <AuthBootstrap />
      {children}
    </Provider>
  );
}
