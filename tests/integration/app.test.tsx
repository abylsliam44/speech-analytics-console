import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as db from '@/mocks/db';
import { renderApp } from '../renderApp';

describe('authentication', () => {
  it('redirects to login, shows an error for a wrong password, then signs in', async () => {
    const user = userEvent.setup();
    renderApp('/', { authenticated: false });

    const password = await screen.findByLabelText('Password');
    await user.type(password, 'wrong');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');

    await user.clear(password);
    await user.type(password, 'demo');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Calls processed')).toBeInTheDocument();
  });
});

describe('calls list: loading, error and retry', () => {
  it('shows the error state when the API fails and recovers on retry', async () => {
    localStorage.setItem('sac.mockApi', JSON.stringify({ latencyMs: 0, errorRate: 1 }));
    const user = userEvent.setup();
    renderApp('/calls');

    expect(await screen.findByText('Could not load data')).toBeInTheDocument();
    localStorage.setItem('sac.mockApi', JSON.stringify({ latencyMs: 0, errorRate: 0 }));
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    const table = await screen.findByRole('table');
    expect(within(table).getAllByRole('row').length).toBeGreaterThan(1);
  });
});

describe('flag review flow', () => {
  it('confirms a flag, updates the call optimistically and notifies other features', async () => {
    const target = db.listCalls({ status: 'needs_review', pageSize: 50 }).items.find((c) => c.flagsPending === 1)!;
    const user = userEvent.setup();
    const { store } = renderApp(`/calls/${target.id}`);

    await screen.findByRole('button', { name: /confirm error/i });
    expect(screen.getByText('Pending review')).toBeInTheDocument();
    expect(screen.getByText('Call audio recording')).toBeInTheDocument();
    expect(screen.getByText('Call & speech metrics')).toBeInTheDocument();
    expect(screen.getByRole('slider', { name: 'Audio timeline' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /confirm error/i }));

    expect(await screen.findByText('Error confirmed')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText(/low risk/i)).toBeInTheDocument());

    // the domain event reached the notifications feature (toast) and the calls feature (progress)
    const state = store.getState();
    expect(state.toasts.items.at(-1)?.message).toContain(`call ${target.id} fully reviewed`);
    expect(state.review.reviewedThisSession).toBe(1);
    // and the backend recorded the decision
    expect(db.getCall(target.id)!.flagsPending).toBe(0);
  });
});
