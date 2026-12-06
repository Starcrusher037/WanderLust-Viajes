import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { DestinationsProvider } from '../context/DestinationsContext';
import { useDestinationsContext } from '../hooks/useDestinationsContext';
import AlertError from './AlertError';
import FlightCard from './FlightCard';
import HotelCard from './HotelCard';
import Navbar from './Navbar';
import Footer from './Footer';
import Toast from './Toast';
import TripPlannerSummary from './TripPlannerSummary';
import NotFound from '../pages/NotFound';

const sampleFlight = {
  id: 'fl-1',
  airline: 'AeroMéxico',
  flightNumber: 'AM-402',
  origin: 'SCL',
  destination: 'CUN',
  departureTime: '08:30',
  arrivalTime: '15:15',
  duration: '7h 45m',
  price: 450,
  stops: 'Directo',
  availableSeats: 12,
  cabinClass: 'Económica',
};

const sampleHotel = {
  id: 'ht-1',
  name: 'Grand Oasis Cancún',
  stars: 5,
  pricePerNight: 220,
  address: 'Blvd. Kukulcán Km 16.5',
  amenities: ['Wi-Fi Gratis', 'Todo Incluido', 'Playa Privada'],
  rating: 4.8,
  reviewsCount: 1250,
  roomType: 'Suite Vista al Mar',
  availableRooms: 5,
  imageUrl: 'https://example.com/hotel.jpg',
};

const sampleDestination = {
  id: 'cancun',
  name: 'Cancún y Riviera Maya',
  country: 'México',
};

describe('Componentes UI', () => {
  describe('AlertError', () => {
    it('muestra el título, mensaje, código HTTP y ejecuta onRetry', () => {
      const handleRetry = jest.fn();
      render(
        <AlertError
          title="Error de servidor"
          message="No se pudo conectar"
          status={500}
          onRetry={handleRetry}
        />
      );

      expect(screen.getByRole('alert')).toBeInTheDocument();
      expect(screen.getByText('Error de servidor')).toBeInTheDocument();
      expect(screen.getByText('HTTP 500')).toBeInTheDocument();
      expect(screen.getByText('No se pudo conectar')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: /Reintentar/i }));
      expect(handleRetry).toHaveBeenCalledTimes(1);
    });

    it('muestra estado de reintento deshabilitado cuando isRetrying es true', () => {
      render(
        <AlertError
          message="Tiempo de espera agotado"
          status={408}
          onRetry={() => {}}
          isRetrying={true}
        />
      );

      const btn = screen.getByRole('button', { name: /Reintentar/i });
      expect(btn).toBeDisabled();
      expect(btn).toHaveTextContent('Reintentando...');
    });
  });

  describe('FlightCard', () => {
    it('renderiza los datos del vuelo y dispara onSelect al hacer clic', () => {
      const onSelect = jest.fn();
      render(<FlightCard flight={sampleFlight} isSelected={false} onSelect={onSelect} />);

      expect(screen.getByText('AeroMéxico')).toBeInTheDocument();
      expect(screen.getByText('(AM-402)')).toBeInTheDocument();
      expect(screen.getByText('450')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: /Elegir este vuelo/i }));
      expect(onSelect).toHaveBeenCalledWith(sampleFlight);
    });

    it('muestra estado seleccionado cuando isSelected es true', () => {
      render(<FlightCard flight={sampleFlight} isSelected={true} onSelect={() => {}} />);
      expect(screen.getByText('Vuelo Seleccionado')).toBeInTheDocument();
    });
  });

  describe('HotelCard', () => {
    it('renderiza información del hotel, amenidades y dispara onSelect', () => {
      const onSelect = jest.fn();
      render(<HotelCard hotel={sampleHotel} isSelected={false} onSelect={onSelect} />);

      expect(screen.getByText('Grand Oasis Cancún')).toBeInTheDocument();
      expect(screen.getByText('Suite Vista al Mar')).toBeInTheDocument();
      expect(screen.getByText('Wi-Fi Gratis')).toBeInTheDocument();
      expect(screen.getByText('220')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: /Elegir este hotel/i }));
      expect(onSelect).toHaveBeenCalledWith(sampleHotel);
    });

    it('muestra estado seleccionado cuando isSelected es true', () => {
      render(<HotelCard hotel={sampleHotel} isSelected={true} onSelect={() => {}} />);
      expect(screen.getByText('Hotel Seleccionado')).toBeInTheDocument();
    });
  });

  describe('Navbar y Footer', () => {
    it('renderiza los enlaces de navegación principales y el pie de página', () => {
      render(
        <MemoryRouter initialEntries={['/']}>
          <DestinationsProvider>
            <Navbar />
            <Footer />
          </DestinationsProvider>
        </MemoryRouter>
      );

      expect(screen.getByText('WanderLust')).toBeInTheDocument();
      expect(screen.getAllByText('Inicio').length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText('Destinos (REST)')).toBeInTheDocument();
      expect(screen.getByText('Planificador (GraphQL)')).toBeInTheDocument();
      expect(screen.getByText('MSW Online')).toBeInTheDocument();
      expect(screen.getByText('WanderLust Viajes')).toBeInTheDocument();
    });
  });

  describe('Toast', () => {
    it('no renderiza nada si no hay toast activo y muestra el mensaje cuando se dispara', () => {
      function ToastTrigger() {
        const { showToast } = useDestinationsContext();
        return <button onClick={() => showToast('Error simulado', 'error')}>Disparar</button>;
      }

      render(
        <DestinationsProvider>
          <Toast />
          <ToastTrigger />
        </DestinationsProvider>
      );

      expect(screen.queryByRole('status')).not.toBeInTheDocument();

      fireEvent.click(screen.getByText('Disparar'));
      expect(screen.getByRole('status')).toHaveTextContent('Error simulado');
    });
  });

  describe('TripPlannerSummary', () => {
    it('permite cambiar pasajeros y noches, abrir el modal y confirmar una reserva simulada', () => {
      function PlannerHarness() {
        const { updateSelectedPlan } = useDestinationsContext();
        return (
          <>
            <button
              onClick={() =>
                updateSelectedPlan({
                  destination: sampleDestination,
                  selectedFlight: sampleFlight,
                  selectedHotel: sampleHotel,
                })
              }
            >
              Seleccionar Opciones
            </button>
            <TripPlannerSummary destination={sampleDestination} />
          </>
        );
      }

      render(
        <MemoryRouter>
          <DestinationsProvider>
            <PlannerHarness />
            <Toast />
          </DestinationsProvider>
        </MemoryRouter>
      );

      const reserveBtn = screen.getByRole('button', { name: /Confirmar y Reservar Plan/i });
      expect(reserveBtn).toBeDisabled();

      fireEvent.click(screen.getByText('Seleccionar Opciones'));
      expect(reserveBtn).toBeEnabled();

      // Cambiar pasajeros a 2 y noches a 5
      fireEvent.change(screen.getByLabelText(/Pasajeros/i), { target: { value: '2' } });
      fireEvent.change(screen.getByLabelText(/Noches/i), { target: { value: '5' } });

      // Total esperado: 450 * 2 + 220 * 5 = 900 + 1100 = 2000
      expect(screen.getByText('$2000')).toBeInTheDocument();

      // Abrir modal
      fireEvent.click(reserveBtn);
      expect(screen.getByText(/Confirmar Plan de Viaje a Cancún/i)).toBeInTheDocument();

      // Emitir reserva simulada
      fireEvent.click(screen.getByRole('button', { name: /Emitir Reserva Simulada/i }));
      expect(screen.getByText('¡Tu Viaje ha sido Confirmado!')).toBeInTheDocument();
      expect(screen.getByRole('status')).toHaveTextContent(/Reserva confirmada con éxito/i);

      // Cerrar modal
      fireEvent.click(screen.getByRole('button', { name: /Aceptar y Planificar Otro Viaje/i }));
      expect(screen.queryByText('¡Tu Viaje ha sido Confirmado!')).not.toBeInTheDocument();
    });
  });

  describe('NotFound', () => {
    it('renderiza la página 404 con enlaces de retorno', () => {
      render(
        <MemoryRouter>
          <NotFound />
        </MemoryRouter>
      );

      expect(screen.getByRole('alert')).toBeInTheDocument();
      expect(screen.getByText('Error 404')).toBeInTheDocument();
      expect(screen.getByText('¡Destino Desconocido!')).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /Volver al Inicio/i })).toHaveAttribute('href', '/');
    });
  });
});
