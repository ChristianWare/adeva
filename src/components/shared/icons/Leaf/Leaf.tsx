import { SVGProps } from "react";

/** Line icon: a leaf (herbal support). */
export default function Leaf(props: SVGProps<SVGSVGElement>) {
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
      <path d='M5 19c-.6-8.4 4.6-14 14.5-14.5C19.4 14 14 19.4 5 19Z' />
      <path d='M5 19 15 9M9.5 14.5h3.8M12 12V8.6' />
    </svg>
  );
}
