import { SHARE_SIZE, shareImage } from '@/components/ShareImage';

export const alt = 'A yellow poster that says Lost dog';
export const size = SHARE_SIZE;
export const contentType = 'image/png';

export default function Image() {
  return shareImage({ look: 'lost', lines: ['Lost dog', 'Or found one? Post it on Find My Doggo.'] });
}
