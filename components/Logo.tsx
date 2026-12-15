import Link from "next/link";
export function Logo() {
  return (
    <Link className="identity" href="/" aria-label="Secure Hind Pay home">
      <svg viewBox="0 0 64 56" width="59" height="52" aria-hidden="true">
        <g fill="#ffbf28">
          <circle cx="32" cy="26" r="14.6" />
          {Array.from({ length: 11 }, (_, i) => (
            <path key={i} transform={"rotate(" + (i * 18 - 90) + " 32 26)"} d="M29.9 8.5 32 0 34.1 8.5Z" />
          ))}
        </g>
        <path d="M1 30Q35 16 63 33Q29 26 1 30" fill="#fff" />
        <g fill="#398dff">
          <path d="M8 33Q14 31 23 30L20 38 5 40Z M26 30Q34 29 43 30L41 38Q33 37 23 38Z M46 30Q55 31 62 35L60 43Q51 39 44 38Z" />
          <path
            fill="#1465e8"
            d="M4 42L19 40 15 51 0 55Z M22 40Q32 39 40 40L37 50Q26 49 18 51Z M43 40Q53 41 59 45L57 55Q49 52 40 50Z"
          />
        </g>
      </svg>
      <span>
        Secure Hind <b>Pay</b>
      </span>
    </Link>
  );
}
