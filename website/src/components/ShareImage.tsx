import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';
import { lineWidth } from '@/lib/lettering';

export const SHARE_SIZE = { width: 1200, height: 630 };

/** The colours are repeated from globals.css because an image can't read CSS variables. */
const GROUND = { lost: '#fff01f', found: '#ff8acb', home: '#ffffff' };

/** The picture a link turns into when it is shared: a sheet of board, and the dog's photo when there is one. */
export async function shareImage({ look, lines, photo }: { look: keyof typeof GROUND; lines: string[]; photo?: string | null }) {
  const [big = '', ...rest] = lines;
  const board = photo ? 570 : SHARE_SIZE.width;
  const size = Math.min(330, (board - 95) / lineWidth(big, 100));
  return new ImageResponse(
    (
      <div style={{ display: 'flex', width: '100%', height: '100%', background: GROUND[look], fontFamily: 'Anybody' }}>
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', width: board, padding: 45 }}>
          <div style={{ fontSize: size, lineHeight: 0.9 }}>{big.toUpperCase()}</div>
          {rest.map((line) => (
            <div key={line} style={{ marginTop: 24, fontSize: photo ? 42 : 64, lineHeight: 1.15 }}>
              {line.charAt(0).toUpperCase() + line.slice(1)}
            </div>
          ))}
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element -- drawn into a picture, never sent to a browser */}
        {photo && <img src={photo} alt="" width={630} height={630} style={{ objectFit: 'cover' }} />}
      </div>
    ),
    {
      ...SHARE_SIZE,
      fonts: [
        {
          name: 'Anybody',
          weight: 900,
          data: await readFile(path.join(process.cwd(), 'node_modules/@fontsource/anybody/files/anybody-latin-900-normal.woff')),
        },
      ],
    },
  );
}
