import { SVGProps } from "react";

/** Line icon: a phone with a speech bubble (text messages). */
export default function Phone(props: SVGProps<SVGSVGElement>) {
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
      <rect x='5.5' y='2.5' width='11' height='19' rx='2.2' />
      <path d='M10 18.5h2' />
      <path d='M14.5 6.5h5a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 1-1.5 1.5h-2l-2 1.5v-1.5' />
    </svg>
  );
}
