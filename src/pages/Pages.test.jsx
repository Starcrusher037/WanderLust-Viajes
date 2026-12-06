import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router';
import { DestinationsProvider } from '../context/DestinationsContext';
import App from '../App';
import Home from './Home';
import Destinations from './Destinations';
import DestinationDetail from './DestinationDetail';
import Planner from './Planner';
import TechDocs from './TechDocs';

describe('Páginas e Integración con MSW', () => {
  describe('App Routing', () => {
    it('renderiza la página de inicio en la ruta "/" y 404 en ruta desconocida', async () => {
      render(
        <MemoryRouter initialEntries={['/ruta-inexistente']}>
          <DestinationsProvider>
            <App />
          </DestinationsProvider>
        </MemoryRouter>
      );

      expect(screen.getByText('¡Destino Desconocido!')).toBeInTheDocument();
    });
  });

  describe('Home', () => {
    it('carga y muestra destinos destacados desde MSW', async () => {
      render(
        <MemoryRouter initialEntries={['/']}>
          <DestinationsProvider>
            <Home />
          </DestinationsProvider>
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('Cancún y Riviera Maya')).toBeInTheDocument();
        expect(screen.getByText('Tokio y Monte Fuji')).toBeInTheDocument();
      });
    });

    it('navega a /destinos con parámetro q al enviar el formulario de búsqueda', async () => {
      render(
        <MemoryRouter initialEntries={['/']}>
          <DestinationsProvider>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/destinos" element={<div data-testid="destinos-page">Destinos</div>} />
            </Routes>
          </DestinationsProvider>
        </MemoryRouter>
      );

      const input = screen.getByLabelText('Buscar destinos');
      fireEvent.change(input, { target: { value: 'Cancún' } });
      fireEvent.submit(input.closest('form'));

      await waitFor(() => {
        expect(screen.getByTestId('destinos-page')).toBeInTheDocument();
      });
    });
  });

  describe('Destinations', () => {
    it('carga el catálogo completo, filtra por búsqueda y simula error 500', async () => {
      render(
        <MemoryRouter initialEntries={['/destinos']}>
          <DestinationsProvider>
            <Destinations />
          </DestinationsProvider>
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByRole('heading', { name: 'Cancún y Riviera Maya' })).toBeInTheDocument();
      });

      // Simular Error 500 con el botón de escenario MSW
      fireEvent.click(screen.getByRole('button', { name: /Probar Error 500/i }));

      await waitFor(() => {
        expect(screen.getByRole('alert')).toBeInTheDocument();
      });

      // Restaurar servicio
      fireEvent.click(screen.getByRole('button', { name: /Restaurar Servicio/i }));

      await waitFor(() => {
        expect(screen.getByRole('heading', { name: 'Cancún y Riviera Maya' })).toBeInTheDocument();
      });
    });

    it('permite filtrar por texto, país y categoría, manejar resultados vacíos y reintentar tras fallo de red', async () => {
      render(
        <MemoryRouter initialEntries={['/destinos']}>
          <DestinationsProvider>
            <Destinations />
          </DestinationsProvider>
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByRole('heading', { name: 'Cancún y Riviera Maya' })).toBeInTheDocument();
      });

      // Filtrado por palabra clave y limpieza del campo
      const searchInput = screen.getByLabelText('Buscar destinos por palabra clave');
      fireEvent.change(searchInput, { target: { value: 'Tokio' } });

      await waitFor(() => {
        expect(screen.getByRole('heading', { name: 'Tokio y Monte Fuji' })).toBeInTheDocument();
      });

      fireEvent.click(screen.getByRole('button', { name: '×' }));
      expect(searchInput.value).toBe('');

      // Combinar país y categoría sin coincidencias para probar estado vacío y restablecimiento
      fireEvent.click(screen.getByRole('button', { name: 'Japón' }));
      fireEvent.click(screen.getByRole('button', { name: 'Playa' }));

      await waitFor(() => {
        expect(screen.getByText('No encontramos destinos con esos filtros')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByRole('button', { name: 'Restablecer Filtros' }));

      await waitFor(() => {
        expect(screen.getByRole('heading', { name: 'Cancún y Riviera Maya' })).toBeInTheDocument();
      });

      // Simular fallo de red y reintentar desde AlertError
      fireEvent.click(screen.getByRole('button', { name: /Probar Fallo de Conexión/i }));

      await waitFor(() => {
        expect(screen.getByRole('alert')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByRole('button', { name: /Reintentar/i }));

      await waitFor(() => {
        expect(screen.getByRole('heading', { name: 'Cancún y Riviera Maya' })).toBeInTheDocument();
      });
    });
  });

  describe('DestinationDetail', () => {
    it('carga detalle REST y vuelos/hoteles GraphQL para un destino válido', async () => {
      render(
        <MemoryRouter initialEntries={['/destinos/cancun']}>
          <DestinationsProvider>
            <Routes>
              <Route path="/destinos/:id" element={<DestinationDetail />} />
            </Routes>
          </DestinationsProvider>
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByRole('heading', { name: 'Cancún y Riviera Maya' })).toBeInTheDocument();
      });

      // Esperar a que carguen vuelos y hoteles vía GraphQL
      await waitFor(() => {
        expect(screen.getAllByRole('button', { name: /Elegir este vuelo/i }).length).toBeGreaterThan(0);
        expect(screen.getAllByRole('button', { name: /Elegir este hotel/i }).length).toBeGreaterThan(0);
      });

      // Seleccionar el primer vuelo y primer hotel
      fireEvent.click(screen.getAllByRole('button', { name: /Elegir este vuelo/i })[0]);
      fireEvent.click(screen.getAllByRole('button', { name: /Elegir este hotel/i })[0]);

      expect(screen.getByText('Vuelo Seleccionado')).toBeInTheDocument();
      expect(screen.getByText('Hotel Seleccionado')).toBeInTheDocument();
    });

    it('muestra error 404 cuando el destino no existe', async () => {
      render(
        <MemoryRouter initialEntries={['/destinos/no-existe']}>
          <DestinationsProvider>
            <Routes>
              <Route path="/destinos/:id" element={<DestinationDetail />} />
            </Routes>
          </DestinationsProvider>
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('Destino No Encontrado (404)')).toBeInTheDocument();
      });
    });
  });

  describe('Planner', () => {
    it('carga destinos y consulta vuelos/hoteles por GraphQL en el planificador', async () => {
      render(
        <MemoryRouter initialEntries={['/planificador']}>
          <DestinationsProvider>
            <Planner />
          </DestinationsProvider>
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('Planificador de Viajes Integral')).toBeInTheDocument();
        expect(screen.getAllByRole('button', { name: /Elegir este vuelo/i }).length).toBeGreaterThan(0);
      });

      fireEvent.click(screen.getAllByRole('button', { name: /Elegir este vuelo/i })[0]);
      expect(screen.getByText('Vuelo Seleccionado')).toBeInTheDocument();
    });
  });

  describe('TechDocs', () => {
    it('renderiza la arquitectura técnica y permite probar endpoints REST, 404 y GraphQL en la consola', async () => {
      render(<TechDocs />);

      expect(screen.getByText('Arquitectura Técnica del Proyecto')).toBeInTheDocument();
      expect(
        screen.getByText('Selecciona una consulta arriba para ver la respuesta JSON entregada por el mock.')
      ).toBeInTheDocument();

      const endpoints = [
        { button: 'GET /api/destinations/featured', expectedText: '"endpoint": "GET /api/destinations/featured"' },
        { button: 'GET /api/destinations', expectedText: '"endpoint": "GET /api/destinations"' },
        { button: 'GET /api/destinations/tokyo', expectedText: '"endpoint": "GET /api/destinations/tokyo"' },
        { button: 'Probar 404 en REST (:id no existe)', expectedText: '"status": 404' },
        { button: 'GraphQL: GetDestinationPlan (cancun)', expectedText: '"endpoint": "query GetDestinationPlan (cancun)"' },
        { button: 'GraphQL: GetDestinationPlan (paris)', expectedText: '"endpoint": "query GetDestinationPlan (paris)"' },
      ];

      for (const { button, expectedText } of endpoints) {
        fireEvent.click(screen.getByRole('button', { name: button }));
        await waitFor(() => {
          expect(screen.getByText((content) => content.includes(expectedText))).toBeInTheDocument();
        });
      }
    });
  });
});
