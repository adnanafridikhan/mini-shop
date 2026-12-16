import { Link, NavLink } from "react-router";
import { useCart } from "../context/cart-context";
import { useAuth } from "../context/auth-context";

// NavLink tells us if its page is the current one (isActive), so we can highlight it.
const linkClass = ({ isActive }: { isActive: boolean }) =>
  `inline-flex items-center whitespace-nowrap hover:text-slate-900 ${
    isActive ? "text-slate-900 underline underline-offset-8" : ""
  }`;

export default function Header() {
  const { count } = useCart();
  const { user, loading, logout } = useAuth();

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-4">
        <Link to="/" className="whitespace-nowrap text-xl font-bold text-slate-900">
          Mini Shop
        </Link>
        <nav className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-medium text-slate-600 sm:gap-x-6">
          <NavLink to="/" end className={linkClass}>Home</NavLink>
          <NavLink to="/products" className={linkClass}>Products</NavLink>
          <NavLink to="/cart" className={linkClass}>
            Cart
            {count > 0 && (
              <span
                className="ml-1.5 inline-flex min-w-5 items-center justify-center rounded-full bg-indigo-600 px-1.5 text-xs font-semibold text-white"
                aria-label={`${count} items in cart`}
              >
                {count}
              </span>
            )}
          </NavLink>
          {user && <NavLink to="/orders" className={linkClass}>Orders</NavLink>}
          {user?.role === "ADMIN" && <NavLink to="/admin" className={linkClass}>Admin</NavLink>}
          {loading ? null : user ? (
            <>
              <span className="max-w-32 truncate text-slate-900" title={user.email}>
                Hi, {user.name.split(" ")[0]}
              </span>
              <button
                type="button"
                onClick={logout}
                className="rounded-lg border border-slate-300 px-3 py-1.5 hover:bg-slate-50"
              >
                Logout
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="rounded-lg bg-indigo-600 px-3 py-1.5 text-white hover:bg-indigo-700"
            >
              Login
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
