/** Loading UI, factory app-shell bundle. */
export default function Loading() {
  return (
    <main style={{ minHeight: '60dvh', display: 'grid', placeItems: 'center' }}>
      <div aria-label="Loading" style={{ width: 28, height: 28, border: '3px solid var(--border, #e5e5e5)', borderTopColor: 'var(--primary, #111)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </main>
  );
}
