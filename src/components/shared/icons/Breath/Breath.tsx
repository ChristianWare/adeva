import { SVGProps } from "react";

/** Line icon: flowing lines of breath and movement (Fascia Maneuvers). */
export default function Breath(props: SVGProps<SVGSVGElement>) {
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
      <path d='M2.5 9h11a2.75 2.75 0 1 0-2.75-2.75' />
      <path d='M2.5 13h16a2.75 2.75 0 1 1-2.75 2.75' />
      <path d='M2.5 17h6.5a2 2 0 1 1-2 2' />
    </svg>
  );
}
