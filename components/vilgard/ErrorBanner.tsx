'use client';

export function ErrorBanner({
  message,
  onDismiss,
}: {
  message: string;
  onDismiss?: () => void;
}) {
  return (
    <div
      className="error-banner bg-vg-maroon-light/15 border border-vg-maroon-light text-vg-maroon-light px-3.5 py-2.5 rounded text-[13px] font-semibold flex justify-between items-center gap-3"
    >
      <span>
        {message}
      </span>

      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          className="bg-transparent border-none text-inherit cursor-pointer text-[13px]"
        >
          ✕
        </button>
      ) : null}
    </div>
  );
}
