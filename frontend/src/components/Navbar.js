import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useState, useEffect } from 'react';
import api from '../utils/api';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [notifs, setNotifs] = useState([]);
  const [showNotifs, setShowNotifs] = useState(false);
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    api.get('/categories').then(r => setCategories(r.data.slice(0, 6))).catch(() => {});
    if (user) {
      api.get('/notifications').then(r => setNotifs(r.data)).catch(() => {});
    }
  }, [user]);

  const handleLogout = () => { logout(); navigate('/'); };
  const unread = notifs.filter(n => !n.is_read).length;

  const dashLink = user?.role === 'admin' ? '/admin' : user?.role === 'reporter' ? '/reporter' : null;

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="navbar-logo">
          The<span>Press</span>
        </Link>

        <div className="navbar-links">
          <NavLink to="/" end className={({ isActive }) => isActive ? 'active' : ''}>Home</NavLink>
          {categories.slice(0, 4).map(c => (
            <NavLink key={c.id} to={`/?category=${c.slug}`} className="hide-mobile">{c.name}</NavLink>
          ))}

          {user ? (
            <>
              {user && (
                <div style={{ position: 'relative' }}>
                  <button
                    onClick={() => { setShowNotifs(!showNotifs); if (!showNotifs && unread) api.patch('/notifications/read').then(() => setNotifs(n => n.map(x => ({ ...x, is_read: 1 }))));}}
                    style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.75)', cursor: 'pointer', position: 'relative', padding: '6px', fontSize: '1.1rem' }}
                  >
                    🔔
                    {unread > 0 && (
                      <span style={{ position: 'absolute', top: 0, right: 0, background: 'var(--accent)', color: '#fff', borderRadius: '50%', width: 16, height: 16, fontSize: '0.65rem', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700 }}>{unread}</span>
                    )}
                  </button>
                  {showNotifs && (
                    <div style={{ position: 'absolute', right: 0, top: '100%', background: '#fff', borderRadius: 8, boxShadow: 'var(--shadow-lg)', width: 300, zIndex: 9999, maxHeight: 360, overflowY: 'auto' }}>
                      {notifs.length === 0 ? (
                        <div style={{ padding: 20, color: 'var(--ink-muted)', textAlign: 'center', fontSize: '0.85rem' }}>No notifications</div>
                      ) : notifs.map(n => (
                        <div key={n.id} style={{ padding: '12px 16px', borderBottom: '1px solid var(--cream-dark)', background: n.is_read ? '#fff' : 'var(--accent-light)' }}>
                          <div style={{ fontSize: '0.82rem', color: 'var(--ink)' }}>{n.message}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
              {dashLink && <NavLink to={dashLink} className="nav-btn">Dashboard</NavLink>}
              <button onClick={handleLogout} className="btn btn-ghost btn-sm" style={{ color: 'rgba(255,255,255,0.7)' }}>Logout</button>
            </>
          ) : (
            <>
              <NavLink to="/login">Login</NavLink>
              <NavLink to="/register" className="nav-btn">Register</NavLink>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
