import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

const links = [
  { label: "Home", to: "/" },
  { label: "Subjects", to: "/subjects" },
  { label: "Revision", to: "/revision" },
  { label: "Study timer", to: "/timer" },
  { label: "Progress", to: "/progress" },
  { label: "Profile", to: "/profile" },
];

export default function Navbar() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  function handleLogout() {
    setMenuOpen(false);
    logout();
    navigate("/login", { replace: true });
  }

  return (
    <header className="border-b border-slate-200 bg-white">
      <nav className="navbar mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
        <NavLink className="text-xl font-bold text-navy" onClick={() => setMenuOpen(false)} to="/">
          StudySprint
        </NavLink>
        <button
          aria-controls="primary-navigation"
          aria-expanded={menuOpen}
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          className="navbar-menu-toggle"
          onClick={() => setMenuOpen((open) => !open)}
          type="button"
        >
          <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
            {menuOpen ? (
              <path d="m6 6 12 12M18 6 6 18" />
            ) : (
              <path d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>
        </button>
        <div className={`navbar-links ${menuOpen ? "navbar-links-open" : ""}`} id="primary-navigation">
          {links.map(({ label, to }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) =>
                `text-sm font-medium ${isActive ? "text-teal" : "text-slate-600"}`
              }
            >
              {label}
            </NavLink>
          ))}
          <button
            className="rounded-md bg-navy px-3 py-2 text-sm font-medium text-white hover:bg-teal"
            onClick={handleLogout}
            type="button"
          >
            Log out
          </button>
        </div>
      </nav>
    </header>
  );
}
