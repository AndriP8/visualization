import { Moon, Sun } from "lucide-react";
import { useState } from "react";

function isLightTheme() {
	return document.documentElement.classList.contains("light");
}

export function ThemeToggle() {
	const [isLight, setIsLight] = useState(isLightTheme);

	function toggle() {
		const next = !isLight;
		setIsLight(next);
		document.documentElement.classList.toggle("light", next);
		localStorage.setItem("theme", next ? "light" : "dark");
	}

	return (
		<button
			type="button"
			onClick={toggle}
			aria-label={isLight ? "Switch to dark theme" : "Switch to light theme"}
			title={isLight ? "Switch to dark theme" : "Switch to light theme"}
			className="rounded-lg p-2 text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-50"
		>
			{isLight ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
		</button>
	);
}
