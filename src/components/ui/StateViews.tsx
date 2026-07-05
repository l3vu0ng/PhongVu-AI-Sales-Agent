import { Button, LinkButton } from "./Button";

export function SkeletonGrid() {
  return (
    <div className="product-grid">
      {Array.from({ length: 6 }).map((_, index) => (
        <div className="product-card skeleton-card" key={index}>
          <div className="skeleton skeleton-image" />
          <div className="skeleton skeleton-line" />
          <div className="skeleton skeleton-line short" />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({
  title,
  text,
  actionHref,
  actionLabel,
}: {
  title: string;
  text: string;
  actionHref?: string;
  actionLabel?: string;
}) {
  return (
    <section className="state-panel">
      <h2>{title}</h2>
      <p>{text}</p>
      {actionHref && actionLabel ? (
        <LinkButton href={actionHref}>{actionLabel}</LinkButton>
      ) : null}
    </section>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <section className="state-panel error-panel">
      <h2>Không tải được dữ liệu</h2>
      <p>{message}</p>
      {onRetry ? <Button onClick={onRetry}>Thử lại</Button> : null}
    </section>
  );
}
