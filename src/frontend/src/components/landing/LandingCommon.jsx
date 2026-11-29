import { CircleStackIcon } from '@heroicons/react/24/solid';
import { SYSTEM_NAME } from './landingData';

/** Cuộn mượt đến khu vực có id tương ứng trên trang chủ. */
export function scrollToSection(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/** Logo + tên hệ thống, dùng chung cho thanh điều hướng và chân trang. */
export function Logo({ light = false, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 rounded-lg"
      aria-label={SYSTEM_NAME}
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 text-white shadow-md shadow-primary-600/30">
        <CircleStackIcon className="h-6 w-6" />
      </span>
      <span className={`text-base font-bold leading-tight sm:text-lg ${light ? 'text-white' : 'text-slate-900'}`}>
        {SYSTEM_NAME}
      </span>
    </button>
  );
}
