import { SVGProps } from "react";

/** Line icon: two speech bubbles (listening, conversation). */
export default function Chat(props: SVGProps<SVGSVGElement>) {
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
      <path d='M3.5 5.5A2 2 0 0 1 5.5 3.5h9a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H9l-3.5 3v-3h0a2 2 0 0 1-2-2v-5Z' />
      <path d='M16.5 8.5h2a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2v3l-3.5-3h-4.5a2 2 0 0 1-2-2v-.5' />
    </svg>
  );
}
