import { useEffect, useState } from "react";
import type { Lang } from "@/lib/artworks";

/** Browser-persisted language and theme shared by every page frame. */
export function useSitePrefs() {
  const [lang, setLangState] = useState<Lang>("ru");
  const [dark, setDarkState] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (localStorage.getItem("prosetskaya-lang") === "en") setLangState("en");
    const d = localStorage.getItem("prosetskaya-theme") === "dark";
    setDarkState(d); document.documentElement.classList.toggle("dark", d); setReady(true);
  }, []);
  const setLang = (l: Lang) => { setLangState(l); localStorage.setItem("prosetskaya-lang", l); document.documentElement.lang = l; };
  const setDark = (d: boolean) => { setDarkState(d); localStorage.setItem("prosetskaya-theme", d ? "dark" : "light"); document.documentElement.classList.toggle("dark", d); };
  return { lang, setLang, dark, setDark, ready };
}
