import { SVGProps } from "react";

/** Line icon: two overlapping circles (working alongside). */
export default function Together(props: SVGProps<SVGSVGElement>) {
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
      <circle cx='9' cy='12' r='5.5' />
      <circle cx='15' cy='12' r='5.5' />
    </svg>
  );
}
