"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "./ThemeProvider";
import { motion } from "framer-motion";

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      onClick={toggleTheme}
      className={`relative h-11 w-11 rounded-xl flex items-center justify-center transition-all shadow-lg ${
        theme === "dark"
          ? "bg-zinc-800/90 hover:bg-zinc-700 border-2 border-zinc-600 hover:border-zinc-500"
          : "bg-white hover:bg-slate-50 border-2 border-slate-300 hover:border-slate-400"
      }`}
      title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
    >
      <motion.div
        initial={false}
        animate={{ rotate: theme === "dark" ? 0 : 180 }}
        transition={{ duration: 0.3 }}
      >
        {theme === "dark" ? (
          <Moon className="w-5 h-5 text-blue-400" />
        ) : (
          <Sun className="w-5 h-5 text-amber-500" />
        )}
      </motion.div>
    </button>
  );
}

