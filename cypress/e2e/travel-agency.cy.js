import { DESTINATIONS_DATA, FLIGHTS_AND_HOTELS_DATA } from '../../src/mocks/data';

describe('Flujos E2E - Agencia de Viajes WanderLust', () => {
  beforeEach(() => {
    cy.intercept('GET', '/api/destinations/featured', {
      statusCode: 200,
      body: DESTINATIONS_DATA.filter((d) => d.featured),
    }).as('getFeatured');

    cy.intercept('GET', '/api/destinations?*', (req) => {
      const url = new URL(req.url);
      if (url.searchParams.get('simulateError') === '500') {
        req.reply({
          statusCode: 500,
          body: { message: 'Error interno simulado en el servidor de destinos' },
        });
        return;
      }

      const q = (url.searchParams.get('q') || '').toLowerCase();
      let results = DESTINATIONS_DATA;
      if (q) {
        results = results.filter(
          (d) =>
            d.name.toLowerCase().includes(q) ||
            d.country.toLowerCase().includes(q) ||
            d.activities.some((a) => a.toLowerCase().includes(q))
        );
      }
      req.reply({ statusCode: 200, body: results });
    }).as('getDestinationsFiltered');

    cy.intercept('GET', '/api/destinations', {
      statusCode: 200,
      body: DESTINATIONS_DATA,
    }).as('getDestinations');

    cy.intercept('GET', '/api/destinations/*', (req) => {
      const id = req.url.split('/').pop();
      const destination = DESTINATIONS_DATA.find((d) => d.id === id);
      if (!destination) {
        req.reply({ statusCode: 404, body: { error: 'Not Found' } });
        return;
      }
      req.reply({ statusCode: 200, body: destination });
    }).as('getDestinationById');

    cy.intercept('POST', '/graphql', (req) => {
      const destinationId = req.body?.variables?.destinationId;
      const plan = FLIGHTS_AND_HOTELS_DATA[destinationId];
      if (!plan) {
        req.reply({
          statusCode: 200,
          body: { errors: [{ message: 'Destino no encontrado' }], data: null },
        });
        return;
      }
      req.reply({
        statusCode: 200,
        body: {
          data: {
            destinationPlan: {
              destinationId,
              flights: plan.flights,
              hotels: plan.hotels,
            },
          },
        },
      });
    }).as('graphqlPlan');
  });

  it('1. Carga la página de inicio y realiza una búsqueda rápida hacia el catálogo', () => {
    cy.visit('/');
    cy.get('main').contains('Destinos Destacados de la Temporada').should('be.visible');
    cy.get('main').contains('Cancún y Riviera Maya').should('be.visible');

    cy.get('input[aria-label="Buscar destinos"]').type('Tokio');
    cy.contains('button', 'Buscar Destinos').click();

    cy.url().should('include', '/destinos?q=Tokio');
    cy.get('main').contains('Tokio y Monte Fuji').should('be.visible');
  });

  it('2. Permite filtrar destinos en el catálogo, simular un fallo 500 y recuperar el servicio', () => {
    cy.visit('/destinos');
    cy.get('main').contains('Catálogo de Destinos Internacionales').should('be.visible');
    cy.get('main').contains('Cancún y Riviera Maya').should('be.visible');

    // Simular error 500 desde los controles de resiliencia MSW
    cy.contains('button', 'Probar Error 500').click();
    cy.get('[role="alert"]').should('be.visible');

    // Restaurar servicio y verificar que los destinos vuelven a mostrarse
    cy.contains('button', 'Restaurar Servicio').click();
    cy.get('main').contains('Cancún y Riviera Maya').should('be.visible');
  });

  it('3. Selecciona vuelo y hotel en el detalle de destino y completa una reserva simulada', () => {
    cy.visit('/destinos');
    cy.get('main').contains('Cancún y Riviera Maya').should('be.visible');
    cy.get('main a[href="/destinos/cancun"]').first().click();

    cy.url().should('include', '/destinos/cancun');
    cy.get('main').contains('h1', 'Cancún y Riviera Maya').should('be.visible');

    // Esperar opciones cargadas por GraphQL y seleccionar vuelo y hotel
    cy.contains('button', 'Elegir este vuelo').first().click();
    cy.contains('Vuelo Seleccionado').should('be.visible');

    cy.contains('button', 'Elegir este hotel').first().click();
    cy.contains('Hotel Seleccionado').should('be.visible');

    // Cambiar parámetros del viaje
    cy.get('#passengers-select').select('2');
    cy.get('#nights-select').select('5');

    // Abrir modal y emitir reserva simulada
    cy.contains('button', 'Confirmar y Reservar Plan').should('not.be.disabled').click();
    cy.contains('Confirmar Plan de Viaje a Cancún y Riviera Maya').should('be.visible');
    cy.contains('button', 'Emitir Reserva Simulada').click();

    cy.contains('¡Tu Viaje ha sido Confirmado!').should('be.visible');
    cy.contains('Código de reserva simulada:').should('be.visible');
  });

  it('4. Permite cambiar de destino dinámicamente en el Planificador Integral (GraphQL)', () => {
    cy.visit('/planificador');
    cy.get('main').contains('Planificador de Viajes Integral').should('be.visible');
    cy.get('main').contains('h3', 'Vuelos hacia Cancún y Riviera Maya').should('be.visible');

    // Cambiar destino en el selector
    cy.get('#select-destination').select('tokyo');
    cy.get('main').contains('h3', 'Vuelos hacia Tokio y Monte Fuji').should('be.visible');
    cy.contains('button', 'Elegir este vuelo').should('have.length.greaterThan', 0);
  });

  it('5. Muestra la página 404 ante una ruta inexistente y permite volver al inicio', () => {
    cy.visit('/ruta-inexistente');
    cy.get('[role="alert"]').should('be.visible');
    cy.contains('Error 404').should('be.visible');
    cy.contains('¡Destino Desconocido!').should('be.visible');

    cy.contains('a', 'Volver al Inicio').click();
    cy.url().should('eq', `${Cypress.config('baseUrl')}/`);
  });
});
