// Same footprint as a BookCard so the layout doesn't jump when data arrives.
export default function BookCardSkeleton() {
  return (
    <div className="card" aria-hidden="true">
      <div className="cover-skeleton skeleton" />
      <span className="line-skeleton skeleton" />
      <span className="line-skeleton short skeleton" />
    </div>
  );
}
