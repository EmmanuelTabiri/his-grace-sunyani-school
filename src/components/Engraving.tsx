export function Engraving({ kind }: { kind: "book" | "place" | "calendar" | "lamp" }) {
  return (
    <svg
      viewBox="0 0 72 66"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {kind === "lamp" ? (
        <>
          <path d="M29 15a7 7 0 1 1 14 0M26 16h20l5 8H21zM23 27l-3 23h32l-3-23M27 27l-2 19h22l-2-19M22 51l-4 6h36l-4-6M33 35q-7 11 3 11t0-17q0 6-3 6Z" />
          <path d="M7 25l8 3m-10 8h9M6 48l8-3m51-20-8 3m10 8h-9m8 12-8-3" />
        </>
      ) : kind === "book" ? (
        <>
          <path d="M36 21Q26 12 9 14v33q16-2 27 7 11-9 27-7V14q-17-2-27 7v33M9 19H4v33q18-1 27 5h10q9-6 27-5V19h-5" />
          <path
            stroke="#b48136"
            d="M16 23q8 0 14 4m-14 3q8 0 14 4m-14 3q8 0 14 4m26-18q-8 0-14 4m14 3q-8 0-14 4m14 3q-8 0-14 4"
          />
        </>
      ) : kind === "place" ? (
        <>
          <path d="M4 55h64M9 51V24h8v27M55 51V24h8v27M17 29q19-19 38 0M17 34q19-19 38 0M7 24l6-6 6 6zm46 0 6-6 6 6zM36 21V5l14 3-14 5M21 33v18h30V33M36 28v23" />
          <path stroke="#b48136" d="M26 34v13m5-15v15m10-15v15m5-13v13M12 59h48" />
        </>
      ) : (
        <>
          <rect x="10" y="15" width="52" height="42" rx="3" />
          <path d="M10 26h52M22 10v10m28-10v10M10 30h52M19 37h5m8 0h5m8 0h5M19 46h5m8 0h5" />
          <path stroke="#b48136" strokeWidth="2.4" d="m44 45 4 4 8-9" />
        </>
      )}
    </svg>
  );
}
