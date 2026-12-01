import { SVGProps } from "react";

/** Line icon: a sleeping baby's face with a curl (Babies & Children). */
export default function Baby(props: SVGProps<SVGSVGElement>) {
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
      <circle cx='12' cy='13.5' r='7.5' />
      <path d='M12 6c-.4-1.9 1.2-3.3 2.9-2.6' />
      <path d='M8.6 12.6a1.1 1.1 0 0 0 2.2 0M13.2 12.6a1.1 1.1 0 0 0 2.2 0' />
      <path d='M10.4 16.4a2.2 2.2 0 0 0 3.2 0' />
    </svg>
  );
}
