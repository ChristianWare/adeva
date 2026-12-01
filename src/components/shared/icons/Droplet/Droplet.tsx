import { SVGProps } from "react";

/** Line icon: a drop of essential oil (Emotional Release). */
export default function Droplet(props: SVGProps<SVGSVGElement>) {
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
      <path d='M12 2.5c-2.6 3.9-6.5 7.4-6.5 11.6a6.5 6.5 0 0 0 13 0c0-4.2-3.9-7.7-6.5-11.6Z' />
      <path d='M9 14.5a3 3 0 0 0 3 3' />
    </svg>
  );
}
