import { http, HttpResponse } from 'msw';
import { server } from '../mocks/server';
import {
  getDestinations,
  getFeaturedDestinations,
  getDestinationById,
  getDestinationPlan,
} from './api';

describe('API Service (REST & GraphQL con MSW)', () => {
  describe('getDestinations', () => {
    it('obtiene la lista completa de destinos', async () => {
      const data = await getDestinations();
      expect(Array.isArray(data)).toBe(true);
      expect(data.length).toBeGreaterThan(0);
      expect(data[0]).toHaveProperty('id');
      expect(data[0]).toHaveProperty('name');
    });

    it('filtra destinos por búsqueda, país y categoría', async () => {
      const bySearch = await getDestinations({ search: 'Cancún' });
      expect(bySearch.length).toBeGreaterThan(0);
      expect(bySearch[0].id).toBe('cancun');

      const byCountry = await getDestinations({ country: 'Japón' });
      expect(byCountry.length).toBeGreaterThan(0);
      expect(byCountry.every((d) => d.country === 'Japón')).toBe(true);

      const byCategory = await getDestinations({ category: 'Playa' });
      expect(byCategory.length).toBeGreaterThan(0);
      expect(byCategory.some((d) => d.category.includes('Playa'))).toBe(true);
    });

    it('lanza ApiError en respuesta 500 simulada', async () => {
      await expect(getDestinations({ simulateError: '500' })).rejects.toMatchObject({
        name: 'ApiError',
        status: 500,
      });
    });

    it('lanza ApiError amigable en fallo de red simulado', async () => {
      await expect(getDestinations({ simulateError: 'network' })).rejects.toMatchObject({
        name: 'ApiError',
        status: 0,
      });
    });

    it('lanza ApiError 404 cuando el servidor responde 404', async () => {
      server.use(
        http.get('/api/destinations', () =>
          HttpResponse.json({ message: 'Not Found' }, { status: 404 })
        )
      );

      await expect(getDestinations()).rejects.toMatchObject({
        name: 'ApiError',
        status: 404,
      });
    });

    it('respeta AbortSignal pre-abortado', async () => {
      const controller = new AbortController();
      controller.abort();
      await expect(getDestinations({ signal: controller.signal })).rejects.toThrow();
    });
  });

  describe('getFeaturedDestinations', () => {
    it('obtiene únicamente destinos destacados', async () => {
      const featured = await getFeaturedDestinations();
      expect(Array.isArray(featured)).toBe(true);
      expect(featured.length).toBeGreaterThan(0);
      expect(featured.every((d) => d.featured)).toBe(true);
    });

    it('lanza ApiError cuando falla la petición de destacados', async () => {
      server.use(
        http.get('/api/destinations/featured', () =>
          HttpResponse.json({ message: 'Server error' }, { status: 500 })
        )
      );

      await expect(getFeaturedDestinations()).rejects.toMatchObject({
        name: 'ApiError',
        status: 500,
      });
    });
  });

  describe('getDestinationById', () => {
    it('obtiene el detalle de un destino existente', async () => {
      const dest = await getDestinationById('cancun');
      expect(dest.id).toBe('cancun');
      expect(dest.country).toBe('México');
    });

    it('lanza ApiError 404 si el destino no existe', async () => {
      await expect(getDestinationById('destino-inexistente')).rejects.toMatchObject({
        name: 'ApiError',
        status: 404,
      });
    });

    it('lanza ApiError en error 500 del servidor', async () => {
      server.use(
        http.get('/api/destinations/:id', () =>
          HttpResponse.json({ message: 'Error' }, { status: 500 })
        )
      );

      await expect(getDestinationById('cancun')).rejects.toMatchObject({
        name: 'ApiError',
        status: 500,
      });
    });
  });

  describe('getDestinationPlan (GraphQL)', () => {
    it('obtiene vuelos y hoteles para un destino válido', async () => {
      const plan = await getDestinationPlan('cancun');
      expect(plan).not.toBeNull();
      expect(plan.destinationId).toBe('cancun');
      expect(Array.isArray(plan.flights)).toBe(true);
      expect(Array.isArray(plan.hotels)).toBe(true);
      expect(plan.flights.length).toBeGreaterThan(0);
      expect(plan.hotels.length).toBeGreaterThan(0);
    });

    it('lanza ApiError cuando GraphQL devuelve errores para un destino inexistente', async () => {
      await expect(getDestinationPlan('inexistente')).rejects.toMatchObject({
        name: 'ApiError',
        status: 404,
      });
    });

    it('lanza ApiError cuando el endpoint /graphql responde con error HTTP 500', async () => {
      server.use(
        http.post('/graphql', () =>
          HttpResponse.json({ message: 'Internal Error' }, { status: 500 })
        )
      );

      await expect(getDestinationPlan('cancun')).rejects.toMatchObject({
        name: 'ApiError',
        status: 500,
      });
    });
  });
});
