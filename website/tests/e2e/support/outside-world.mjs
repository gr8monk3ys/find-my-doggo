/**
 * Stand-ins for the three services the site talks to, so the end-to-end tests
 * need no network and send nothing to anyone:
 *   Nominatim  GET  /search, /reverse
 *   Resend     POST /emails   (and GET /emails?to= for the tests to read)
 *   map tiles  GET  /tiles/{z}/{x}/{y}.png
 */
import { createServer } from 'node:http';
import sharp from 'sharp';

const PLACES = [
  { match: /echo park/, lat: '34.0782', lon: '-118.2606', display_name: 'Echo Park, Los Angeles, California, United States' },
  { match: /pasadena/, lat: '34.1478', lon: '-118.1445', display_name: 'Pasadena, Los Angeles County, California, United States' },
  { match: /pasadena/, lat: '29.6911', lon: '-95.2091', display_name: 'Pasadena, Harris County, Texas, United States' },
];

const emails = [];
const tile = await sharp(
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#f4f3ef"/>
    <path d="M0 40H256M0 168H256M60 0V256M190 0V256" stroke="#fff" stroke-width="14"/><path d="M0 230L256 90" stroke="#fde9a9" stroke-width="18"/>
    <rect x="80" y="62" width="92" height="84" fill="#d5e8c8"/></svg>`),
)
  .png()
  .toBuffer();

createServer(async (request, response) => {
  const url = new URL(request.url, 'http://local');
  const json = (body, status = 200) => {
    response.writeHead(status, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify(body));
  };
  if (url.pathname.startsWith('/tiles/')) {
    response.writeHead(200, { 'Content-Type': 'image/png' });
    return response.end(tile);
  }
  if (url.pathname === '/search') {
    const words = (url.searchParams.get('q') ?? '').toLowerCase();
    return json(PLACES.filter((place) => place.match.test(words)).map(({ lat, lon, display_name }) => ({ lat, lon, display_name })));
  }
  if (url.pathname === '/reverse') return json({ address: { park: 'Echo Park Lake', suburb: 'Echo Park', city: 'Los Angeles' } });
  if (url.pathname === '/emails' && request.method === 'POST') {
    let body = '';
    for await (const chunk of request) body += chunk;
    const email = JSON.parse(body);
    // What Resend answers when the key or the sending domain is wrong.
    if (email.to.startsWith('refused')) return json({ message: 'not allowed' }, 403);
    emails.push(email);
    return json({ id: String(emails.length) });
  }
  if (url.pathname === '/emails') return json(emails.filter((email) => email.to === url.searchParams.get('to')));
  return json({ ok: true }, url.pathname === '/' ? 200 : 404);
}).listen(Number(process.env.PORT ?? 3199), '127.0.0.1');
