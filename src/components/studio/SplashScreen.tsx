import { StudioMark } from "./StudioMark";

/**
 * Skrypt wbudowany w HTML, żeby ekran pojawił się w pierwszej klatce, przed
 * załadowaniem Reacta. Element jest domyślnie `hidden`, więc bez skryptu nie
 * pokaże się wcale. Po animacji wraca do `hidden` i zostaje w dokumencie, bo
 * usunięcie go przed hydracją rozjechałoby HTML z serwera z drzewem Reacta.
 */
const SHOW_ONCE = `(function () {
  var splash = document.getElementById("splash"), key = "ytdl.splash";
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
  } catch (e) {}
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  function end() {
    splash.hidden = true;
    removeEventListener("keydown", end, true);
  }
  splash.addEventListener("animationend", function (e) { if (e.target === splash) end(); });
  splash.addEventListener("click", end);
  addEventListener("keydown", end, true);
  splash.hidden = false;
})();`;

const LINE = {
  viewBox: "0 0 64 64",
  fill: "none",
  stroke: "#ff0000",
  strokeWidth: 5,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

/**
 * Ekran startowy: strzałka z ikony przelatuje przez kafelek, tacka wypełnia
 * się jak pasek postępu, a przy 100% strzałka na niej ląduje. Pokazuje się raz
 * na sesję karty, trwa 0,9 s i znika samym CSS-em (`.splash` w styles.css).
 */
export function SplashScreen() {
  return (
    <>
      <div id="splash" className="splash" hidden aria-hidden suppressHydrationWarning>
        <div className="splash-glow" />
        <div className="splash-tile">
          <svg className="splash-arrow" {...LINE}>
            <path d="M32 15V37M21 28 32 39 43 28" />
          </svg>
          <svg className="splash-tray" {...LINE}>
            <path d="M19 48H45" strokeOpacity=".28" />
          </svg>
          <div className="splash-fill">
            <svg {...LINE}>
              <path d="M19 48H45" />
            </svg>
          </div>
        </div>
        <div className="splash-studio">
          <StudioMark />
          NullPointer Studio
        </div>
      </div>
      <script dangerouslySetInnerHTML={{ __html: SHOW_ONCE }} />
    </>
  );
}
