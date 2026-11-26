export default function PageHeader({ eyebrow, title, children }) {
  return (
    <header className="page-header container">
      <span className="page-header__orb" aria-hidden="true" />
      <p className="eyebrow reveal is-in">{eyebrow}</p>
      <h1 className="page-title reveal is-in">{title}</h1>
      {children && <p className="lead reveal is-in">{children}</p>}
    </header>
  );
}
