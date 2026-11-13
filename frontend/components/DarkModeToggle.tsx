"use client";
import React, { useState, useEffect } from "react";

const DarkModeToggle: React.FC = () => {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    if (dark) document.documentElement.classList.add("dark");
    else document.documentElement.classList.remove("dark");
  }, [dark]);

  return (
    <button
      type="button"
      className="px-3 py-1.5 border border-slate-600 rounded text-sm text-slate-100 bg-white/10 hover:bg-white/20 transition whitespace-nowrap"
      aria-pressed={dark}
      onClick={() => setDark(!dark)}
    >
      {dark ? "Light Mode" : "Dark Mode"}
    </button>
  );
};

export default DarkModeToggle;
