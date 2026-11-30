(function () {
  try {
    var p = JSON.parse(localStorage.getItem("pulseflow_preferences") || "{}");
    var pref = p.theme === "light" || p.theme === "system" ? p.theme : "dark";
    var light = pref === "light" || (pref === "system" && window.matchMedia("(prefers-color-scheme: light)").matches);
    var c = document.documentElement.classList;
    c.add(light ? "light" : "dark");
    c.remove(light ? "dark" : "light");
    if (p.performanceMode) c.add("perf");
    document.documentElement.style.background = light ? "#f6f7f9" : "#14171c";
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute("content", light ? "#f6f7f9" : "#14171c");
  } catch (e) {}
})();
