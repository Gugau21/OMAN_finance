import { Link, NavLink } from 'react-router-dom';
import appIcon from '../../assets/AppIcon.png';

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `text-sm font-semibold text-brand-600 hover:underline ${isActive ? 'underline' : ''}`;

export function AppHeader() {
  return (
    <header className="border-b border-gray-200">
      <div className="mx-auto flex w-full max-w-7xl flex-row items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <Link to="/" className="flex flex-row items-center gap-1.5" aria-label="OMAN finance home">
          <img className="size-8" src={appIcon} alt="" />
          <span className="text-xl font-bold text-brand-600">OMAN</span>
          <span className="text-sm text-gray-500">finance</span>
        </Link>

        <nav aria-label="Main" className="flex flex-row items-center gap-4">
          <NavLink to="/" end className={navLinkClass}>
            Markets
          </NavLink>
        </nav>
      </div>
    </header>
  );
}
