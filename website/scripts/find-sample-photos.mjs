/* global console, process, fetch, setTimeout */
/**
 * Finds photos of dogs on Wikimedia Commons that are CC0 or public domain, and saves candidates for the sample board:
 *
 *   node scripts/find-sample-photos.mjs ../../candidates
 *
 * Writes <sample>-<n>.jpg (at most 1200 px wide) and photos.json with each one's page, licence and author. Somebody
 * then looks at them and picks.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const [folder] = process.argv.slice(2);
if (!folder) {
  console.error('usage: node scripts/find-sample-photos.mjs <folder>');
  process.exit(2);
}

const API = 'https://commons.wikimedia.org/w/api.php';
const HEADERS = { 'User-Agent': 'find-my-doggo-sample-photos/1.0 (https://github.com/gr8monk3ys/find-my-doggo)' };
/** Searches that suit each sample dog, best first. */
const SEARCHES = {
  terrier: ['terrier mix dog', 'small brown dog', 'jack russell terrier dog portrait'],
  black: ['old black labrador dog', 'black dog portrait', 'senior dog grey muzzle'],
  spotted: ['brown and white dog', 'beagle dog portrait', 'pointer dog portrait'],
  white: ['white fluffy dog', 'maltese dog', 'bichon dog', 'samoyed dog'],
  husky: ['siberian husky dog portrait', 'husky blue eyes'],
  mask: ['pug dog portrait', 'german shepherd dog portrait', 'belgian malinois dog', 'boxer dog portrait'],
  any: ['stray dog portrait', 'mixed breed dog portrait', 'puppy portrait'],
};
const PER_SEARCH = 5;
const FREE = /^(cc0|public domain|pd\b|cc-pd)/i;

const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const plain = (html = '') => html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

async function get(url) {
  for (let turn = 1; ; turn += 1) {
    const response = await fetch(url, { headers: HEADERS });
    if (response.ok) return response;
    if (turn === 4) throw new Error(`${response.status} from ${url}`);
    await wait(turn * 5000);
  }
}

async function search(words) {
  const query = new URLSearchParams({
    action: 'query',
    format: 'json',
    generator: 'search',
    gsrnamespace: '6',
    gsrlimit: '50',
    gsrsearch: `${words} filemime:image/jpeg haslicense:unrestricted`,
    prop: 'imageinfo',
    iiprop: 'url|size|extmetadata',
    iiurlwidth: '1200',
  });
  const { query: found } = await (await get(`${API}?${query}`)).json();
  return Object.values(found?.pages ?? {}).sort((a, b) => a.index - b.index);
}

await mkdir(folder, { recursive: true });
const seen = new Set();
const list = [];
for (const [dog, searches] of Object.entries(SEARCHES)) {
  let count = 0;
  for (const words of searches) {
    let taken = 0;
    for (const { title, imageinfo: [info] = [] } of await search(words)) {
      const about = info?.extmetadata ?? {};
      const licence = plain(about.LicenseShortName?.value);
      if (!info || seen.has(title) || !FREE.test(licence) || info.width < 900 || info.height < 900) continue;
      seen.add(title);
      count += 1;
      taken += 1;
      const file = `${dog}-${count}.jpg`;
      await writeFile(path.join(folder, file), Buffer.from(await (await get(info.thumburl ?? info.url)).arrayBuffer()));
      list.push({
        file,
        title,
        page: info.descriptionurl,
        licence,
        licenceUrl: about.LicenseUrl?.value ?? null,
        author: plain(about.Artist?.value),
        description: plain(about.ImageDescription?.value).slice(0, 300),
      });
      console.log(file, title, licence);
      await wait(1000);
      if (taken === PER_SEARCH) break;
    }
  }
}
await writeFile(path.join(folder, 'photos.json'), `${JSON.stringify(list, null, 2)}\n`);
console.log(`${list.length} photos in ${folder}`);
