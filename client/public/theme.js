(() => {
  const preference = globalThis.localStorage.getItem("tixora_theme");
  const dark =
    preference === "dark" ||
    (!preference &&
      globalThis.matchMedia("(prefers-color-scheme: dark)").matches);
  globalThis.document.documentElement.dataset.theme = dark ? "dark" : "light";
})();
