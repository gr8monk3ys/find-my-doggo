import { fitLine } from '@/lib/lettering';

/**
 * A line of poster lettering that fills the width of the `.board` around it.
 * `tallest` caps the height, in hundredths of the board's width.
 */
export default function Lettering({ text, tallest = 34 }: { text: string; tallest?: number }) {
  const { size, width } = fitLine(text, tallest);
  return (
    <span className="lettering" style={{ fontSize: `${size}cqi`, fontStretch: `${width}%` }}>
      {text}
    </span>
  );
}
