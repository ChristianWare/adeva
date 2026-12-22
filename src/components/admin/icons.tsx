import type { ReactNode, SVGProps } from "react";

/** Small line icons for the admin, all drawn the same way. */
type P = SVGProps<SVGSVGElement>;

const make = (body: ReactNode) =>
  function Icon(props: P) {
    return (
      <svg
        viewBox='0 0 24 24'
        width='1em'
        height='1em'
        fill='none'
        stroke='currentColor'
        strokeWidth={1.8}
        strokeLinecap='round'
        strokeLinejoin='round'
        aria-hidden='true'
        {...props}
      >
        {body}
      </svg>
    );
  };

export const IconHome = make(
  <>
    <path d='M3 10.5 12 3l9 7.5' />
    <path d='M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5' />
  </>,
);
export const IconList = make(
  <>
    <path d='M8 6h13M8 12h13M8 18h13' />
    <path d='M3.5 6h.01M3.5 12h.01M3.5 18h.01' />
  </>,
);
export const IconCalendar = make(
  <>
    <path d='M8 2v4M16 2v4M3 10h18' />
    <rect width={18} height={18} x={3} y={4} rx={2} />
  </>,
);
export const IconUsers = make(
  <>
    <path d='M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2' />
    <circle cx={9} cy={7} r={4} />
    <path d='M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75' />
  </>,
);
export const IconTicket = make(
  <>
    <path d='M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z' />
    <path d='M13 5v2M13 17v2M13 11v2' />
  </>,
);
export const IconDollar = make(
  <path d='M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6' />,
);
export const IconChart = make(
  <path d='M4 19.5h16M7 16v-4M11.5 16V7.5M16 16v-6.5' />,
);
export const IconSliders = make(
  <path d='M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6' />,
);
export const IconClock = make(
  <>
    <circle cx={12} cy={12} r={9} />
    <path d='M12 7v5l3 2' />
  </>,
);
/** Change history: a clock with an arrow going back. */
export const IconHistory = make(
  <>
    <path d='M3 12a9 9 0 1 0 3-6.7L3 8' />
    <path d='M3 3v5h5' />
    <path d='M12 7v5l3 2' />
  </>,
);
export const IconCog = make(
  <>
    <path d='M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z' />
    <circle cx={12} cy={12} r={3} />
  </>,
);
export const IconMore = make(
  <path d='M5 12h.01M12 12h.01M19 12h.01' strokeWidth={3} />,
);
export const IconPlus = make(<path d='M12 5v14M5 12h14' />);
export const IconCheck = make(<path d='m5 12.5 4.5 4.5L19 7.5' />);
export const IconX = make(<path d='M6 6l12 12M18 6 6 18' />);
export const IconFlag = make(
  <path d='M4 22V4M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1' />,
);
export const IconVideo = make(
  <>
    <path d='m22 8-6 4 6 4V8Z' />
    <rect width={14} height={12} x={2} y={6} rx={2} />
  </>,
);
export const IconPin = make(
  <>
    <path d='M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z' />
    <circle cx={12} cy={10} r={3} />
  </>,
);
export const IconLogOut = make(
  <path d='M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9' />,
);
export const IconChevron = make(<path d='m9 6 6 6-6 6' />);
export const IconSearch = make(
  <>
    <circle cx={11} cy={11} r={7} />
    <path d='m20 20-3.5-3.5' />
  </>,
);
export const IconExternal = make(
  <path d='M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6' />,
);
export const IconLock = make(
  <>
    <rect width={18} height={11} x={3} y={11} rx={2} />
    <path d='M7 11V7a5 5 0 0 1 10 0v4' />
  </>,
);
export const IconDownload = make(
  <path d='M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19h14' />,
);
export const IconUpload = make(
  <path d='M12 15V3M7 8l5-5 5 5M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4' />,
);
export const IconTag = make(
  <>
    <path d='M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8Z' />
    <circle cx={7.5} cy={7.5} r={1.5} />
  </>,
);
export const IconTrash = make(
  <path d='M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3' />,
);
export const IconImage = make(
  <>
    <rect x={3} y={4} width={18} height={16} rx={2} />
    <circle cx={9} cy={9.5} r={1.6} />
    <path d='m21 16-5-5-9 9' />
  </>,
);
export const IconFile = make(
  <>
    <path d='M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z' />
    <path d='M14 2v6h6M9 13h6M9 17h4' />
  </>,
);
export const IconBell = make(
  <>
    <path d='M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9' />
    <path d='M10.3 21a1.94 1.94 0 0 0 3.4 0' />
  </>,
);
export const IconEye = make(
  <>
    <path d='M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z' />
    <circle cx={12} cy={12} r={3} />
  </>,
);

export const IconHelp = make(
  <>
    <circle cx='12' cy='12' r='9' />
    <path d='M9.6 9.3a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.4' />
    <path d='M12 16.6v.1' />
  </>,
);
