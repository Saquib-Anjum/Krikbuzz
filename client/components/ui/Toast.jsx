export function Toast({ toast, caught }) {
  return (
    <div className="toast" role="status">
      {toast || `Caught up on ${caught} missed deliveries`}
    </div>
  )
}
