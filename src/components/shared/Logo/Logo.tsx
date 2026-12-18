import { SVGProps } from "react";
import { LOTUS_PATH, WORDMARK_PATH } from "@/lib/logoPaths";

/** The Adeva4Wellness logo on one line: the lotus, then ADEVA·4·WELLNESS,
 *  in dark green. Size it by height; the width follows. */
export const LOGO_COLOR = "#24442f";

export default function Logo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns='http://www.w3.org/2000/svg'
      viewBox='0 0 1537 150'
      fill={LOGO_COLOR}
      role='img'
      aria-label='Adeva4Wellness'
      {...props}
    >
      <path transform='scale(0.27574)' d={LOTUS_PATH} />
      <path transform='translate(247.8 37.0)' d={WORDMARK_PATH} />
    </svg>
  );
}
