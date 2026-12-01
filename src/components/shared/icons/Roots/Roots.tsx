import { SVGProps } from "react";

/** Line icon: a sprout above ground with roots below (root cause). */
export default function Roots(props: SVGProps<SVGSVGElement>) {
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
      <path d='M2.5 11h19' />
      <path d='M12 11V6.5' />
      <path d='M12 6.5C12 3.7 14.4 1.8 18 2c0 3-2.4 4.7-6 4.5Z' />
      <path d='M12 7.5C12 5.3 10 3.8 6.5 4c0 2.4 2 3.8 5.5 3.5' />
      <path d='M12 11v10M12 13.5c-2.6 0-4.4 1.6-5 4.5M12 13.5c2.6 0 4.4 1.6 5 4.5M12 16.5c-1 .6-1.6 1.7-1.8 3M12 16.5c1 .6 1.6 1.7 1.8 3' />
    </svg>
  );
}
