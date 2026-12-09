export default function Spinner({ className = "" }) {
  return <span aria-hidden="true" className={`app-spinner ${className}`} />;
}
