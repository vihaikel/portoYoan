export const megabytes = (bytes: number) =>
  (bytes / 1e6).toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export function DownloadProgress({ bytes, total }: { bytes: number; total: number }) {
  return (
    <div>
      <p className="dim">{`${megabytes(bytes)} dari ${megabytes(total)} MB`}</p>
      <progress aria-label="Unduhan model" value={bytes} max={total} />
    </div>
  );
}
