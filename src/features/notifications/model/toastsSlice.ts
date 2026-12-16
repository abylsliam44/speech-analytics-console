import { createSlice, nanoid, type PayloadAction } from '@reduxjs/toolkit';
import { flagReviewed, sessionExpired, toastRequested } from '@/shared/model/events';

export interface Toast {
  id: string;
  tone: 'info' | 'success' | 'error';
  message: string;
}

export interface ToastsState {
  items: Toast[];
}

const MAX_TOASTS = 4;
const initialState: ToastsState = { items: [] };

function push(state: ToastsState, toast: Omit<Toast, 'id'>) {
  state.items.push({ id: nanoid(), ...toast });
  if (state.items.length > MAX_TOASTS) state.items.shift();
}

/**
 * Transient UI messages. Note that this slice reacts to events produced by OTHER
 * features (flag review in "calls", session expiry in "auth") without importing them.
 */
const toastsSlice = createSlice({
  name: 'toasts',
  initialState,
  reducers: {
    toastDismissed(state, action: PayloadAction<string>) {
      state.items = state.items.filter((t) => t.id !== action.payload);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(toastRequested, (state, { payload }) => push(state, payload))
      .addCase(flagReviewed, (state, { payload }) => {
        const verb = payload.status === 'confirmed' ? 'Error confirmed' : 'Flag rejected';
        const tail = payload.remainingInCall === 0 ? ` · call ${payload.callId} fully reviewed` : ` · ${payload.remainingInCall} left in this call`;
        push(state, { tone: payload.status === 'confirmed' ? 'success' : 'info', message: verb + tail });
      })
      .addCase(sessionExpired, (state) => push(state, { tone: 'error', message: 'Session expired' }));
  },
});

export const { toastDismissed } = toastsSlice.actions;
export const toastsReducer = toastsSlice.reducer;
export const selectToasts = (s: { toasts: ToastsState }) => s.toasts.items;
