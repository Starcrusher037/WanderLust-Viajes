import { render, screen, act, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { server } from '../mocks/server';
import { DestinationsProvider } from './DestinationsContext';
import { useDestinationsContext } from '../hooks/useDestinationsContext';

function TestConsumer() {
  const {
    destinations,
    featuredDestinations,
    isLoading,
    isFeaturedLoading,
    error,
    featuredError,
    loadDestinations,
    loadFeatured,
    selectedPlan,
    updateSelectedPlan,
    resetSelectedPlan,
    toastMessage,
    showToast,
  } = useDestinationsContext();

  return (
    <div>
      <div data-testid="dest-count">{destinations.length}</div>
      <div data-testid="featured-count">{featuredDestinations.length}</div>
      <div data-testid="loading">{String(isLoading)}</div>
      <div data-testid="featured-loading">{String(isFeaturedLoading)}</div>
      <div data-testid="error">{error || 'none'}</div>
      <div data-testid="featured-error">{featuredError || 'none'}</div>
      <div data-testid="passengers">{selectedPlan.passengers}</div>
      <div data-testid="nights">{selectedPlan.nights}</div>
      <div data-testid="toast">{toastMessage?.message || 'none'}</div>
      <button onClick={() => loadDestinations().catch(() => {})}>Load Destinations</button>
      <button onClick={() => loadDestinations({ simulateError: '500' }).catch(() => {})}>
        Fail Destinations
      </button>
      <button onClick={() => loadFeatured()}>Load Featured</button>
      <button onClick={() => updateSelectedPlan({ passengers: 3, nights: 7 })}>
        Update Plan
      </button>
      <button onClick={() => resetSelectedPlan()}>Reset Plan</button>
      <button onClick={() => showToast('Reserva guardada')}>Show Toast</button>
    </div>
  );
}

describe('DestinationsContext y useDestinationsContext', () => {
  it('lanza un error si useDestinationsContext se usa fuera de DestinationsProvider', () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<TestConsumer />)).toThrow(
      'useDestinationsContext debe utilizarse dentro de un DestinationsProvider'
    );
    consoleError.mockRestore();
  });

  it('carga destinos y destinos destacados usando MSW', async () => {
    render(
      <DestinationsProvider>
        <TestConsumer />
      </DestinationsProvider>
    );

    act(() => {
      screen.getByText('Load Destinations').click();
      screen.getByText('Load Featured').click();
    });

    await waitFor(() => {
      expect(Number(screen.getByTestId('dest-count').textContent)).toBeGreaterThan(0);
      expect(Number(screen.getByTestId('featured-count').textContent)).toBeGreaterThan(0);
    });
  });

  it('maneja errores al cargar destinos y destacados', async () => {
    server.use(
      http.get('/api/destinations/featured', () =>
        HttpResponse.json({ message: 'Error' }, { status: 500 })
      )
    );

    render(
      <DestinationsProvider>
        <TestConsumer />
      </DestinationsProvider>
    );

    act(() => {
      screen.getByText('Fail Destinations').click();
      screen.getByText('Load Featured').click();
    });

    await waitFor(() => {
      expect(screen.getByTestId('error').textContent).not.toBe('none');
      expect(screen.getByTestId('featured-error').textContent).not.toBe('none');
    });
  });

  it('actualiza y reinicia selectedPlan y muestra toast', () => {
    jest.useFakeTimers();

    render(
      <DestinationsProvider>
        <TestConsumer />
      </DestinationsProvider>
    );

    act(() => {
      screen.getByText('Update Plan').click();
    });

    expect(screen.getByTestId('passengers').textContent).toBe('3');
    expect(screen.getByTestId('nights').textContent).toBe('7');

    act(() => {
      screen.getByText('Reset Plan').click();
    });

    expect(screen.getByTestId('passengers').textContent).toBe('1');
    expect(screen.getByTestId('nights').textContent).toBe('4');

    act(() => {
      screen.getByText('Show Toast').click();
    });

    expect(screen.getByTestId('toast').textContent).toBe('Reserva guardada');

    act(() => {
      jest.advanceTimersByTime(4000);
    });

    expect(screen.getByTestId('toast').textContent).toBe('none');
    jest.useRealTimers();
  });
});
