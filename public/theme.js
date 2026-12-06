(() => {
  const saved = localStorage.getItem("akarjwt_theme");
  const theme = saved === "dark" ? "dark" : "light";
  document.documentElement.dataset.theme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = theme === "dark" ? "#171b22" : "#f2f1ec";
})();
