// Runs before first paint to avoid a theme flash. Kept external for a strict CSP.
try {
  document.documentElement.classList.toggle(
    "dark",
    localStorage.theme !== "light",
  );
  document.documentElement.lang = localStorage.lang === "en" ? "en" : "tr";
} catch (e) {}
