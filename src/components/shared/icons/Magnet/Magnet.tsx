import { SVGProps } from "react";

/** Line icon: a horseshoe magnet (Biomagnetic Adjustment Therapy). */
export default function Magnet(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns='http://www.w3.org/2000/svg'
      width='24'
      height='24'
      viewBox='0 0 24 24'
      fill='none'
      stroke='currentColor'
      strokeWidth='1.2'
      strokeLinecap='round'
      strokeLinejoin='round'
      aria-hidden='true'
      {...props}
    >
      <g transform='translate(-2 2) rotate(45 12 13)'>
        <path d='M6.5 6h3.5v7a2 2 0 0 0 4 0V6h3.5v7a5.5 5.5 0 0 1-11 0V6Z' />
        <path d='M6.5 9.5h3.5M14 9.5h3.5' />
      </g>
      <path d='M17.4 3.4a7 7 0 0 1 4.2 4.2M18.8 1.85a9 9 0 0 1 3.35 3.35' />
    </svg>
  );
}
