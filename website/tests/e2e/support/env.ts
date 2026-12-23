/** Shared by the build and the tests: the map's address is fixed into the page when it is built. */
export const PORT = Number(process.env.E2E_PORT) || 3100;
export const OUTSIDE = `http://127.0.0.1:${PORT + 99}`;
export const SITE = `http://127.0.0.1:${PORT}`;
