import { useEffect, useState } from "react";

export default function useTheme() {
  const [theme, setTheme] = useState("light");
  const [themeReady, setThemeReady] = useState(false);

  // Restore saved theme
  useEffect(() => {
    const savedTheme = localStorage.getItem("trove-theme");

    if (savedTheme === "dark" || savedTheme === "light") {
      setTheme(savedTheme);
    }

    setThemeReady(true);
  }, []);

  // Apply and persist theme
  useEffect(() => {
    if (!themeReady) return;

    document.documentElement.classList.toggle("dark", theme === "dark");
    localStorage.setItem("trove-theme", theme);
  }, [theme, themeReady]);

  // Toggle between light and dark
  function toggleTheme() {
    setTheme((currentTheme) => (currentTheme === "light" ? "dark" : "light"));
  }

  return {
    theme,
    toggleTheme,
  };
}
