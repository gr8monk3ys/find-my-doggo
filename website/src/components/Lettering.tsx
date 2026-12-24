import { fitLine } from '@/lib/lettering';

/**
 * A line of poster lettering that fills the width of the `.board` around it.
 * `tallest` caps the height, in hundredths of the board's width. `narrowest`
 * lets a short word be squeezed harder to stand taller.
 */
export default function Lettering({
  text,
  tallest = 34,
  narrowest,
}: {
  text: string;
  tallest?: number;
  narrowest?: number;
}) {
  const { size, width } = fitLine(text, tallest, narrowest);
  return (
    <span className="lettering" style={{ fontSize: `${size}cqi`, fontStretch: `${width}%` }}>
      {text}
    </span>
  );
}
