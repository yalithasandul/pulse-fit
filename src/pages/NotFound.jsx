import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="container center" style={{ paddingTop: 'calc(var(--nav-h) + 20vh)', paddingBottom: '20vh' }}>
      <h1 className="page-title">404</h1>
      <p className="lead" style={{ marginInline: 'auto' }}>This page skipped leg day. Let’s get you back on track.</p>
      <Link to="/" className="btn" style={{ marginTop: '1.5rem' }}>Go home</Link>
    </div>
  );
}
