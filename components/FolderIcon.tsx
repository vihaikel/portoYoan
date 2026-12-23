/** Folder piksel. Pola 7x5 di badannya digambar ungu. */
export function FolderIcon({ pattern }: { pattern: readonly string[] }) {
  return (
    <svg viewBox="0 0 32 26" aria-hidden="true">
      <path d="M1 3h9v2h20v20H1z" fill="var(--win)" stroke="currentColor" strokeWidth="2" />
      <path d="M1 8h29" stroke="currentColor" strokeWidth="2" />
      {pattern.flatMap((row, y) =>
        [...row].map((cell, x) =>
          cell === '1' ? (
            <rect key={`${x}-${y}`} x={8.5 + x * 2} y={11.5 + y * 2} width="2" height="2" fill="var(--acc)" />
          ) : null,
        ),
      )}
    </svg>
  );
}
