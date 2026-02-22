import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import type { Role } from "@/types";

interface AuthState {
  userId: string | null;
  email: string | null;
  name: string | null;
  role: Role | null;
  isInitialized: boolean;
}

const initialState: AuthState = {
  userId: null,
  email: null,
  name: null,
  role: null,
  isInitialized: false,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setUser(
      _state,
      action: PayloadAction<Omit<AuthState, "isInitialized">>
    ) {
      return { ...action.payload, isInitialized: true };
    },
    clearUser() {
      return { ...initialState, isInitialized: true };
    },
  },
});

export const { setUser, clearUser } = authSlice.actions;
export default authSlice.reducer;
