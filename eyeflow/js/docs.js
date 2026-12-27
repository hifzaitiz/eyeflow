/**
 * docs.js — scrollspy for the "How it works" table of contents.
 * Highlights whichever section currently owns the top of the viewport.
 */

const links = [...document.querySelectorAll(".toc a")];
const sections = links
  .map((a) => document.querySelector(a.getAttribute("href")))
  .filter(Boolean);

if (sections.length) {
  const setActive = (id) => {
    for (const a of links)
      a.classList.toggle("on", a.getAttribute("href") === "#" + id);
  };

  // rootMargin pins the "active" line just under the sticky nav.
  const io = new IntersectionObserver(
    (entries) => {
      // Prefer the entry nearest the top of the reading area.
      const visible = entries
        .filter((e) => e.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (visible.length) setActive(visible[0].target.id);
    },
    { rootMargin: "-18% 0px -68% 0px", threshold: 0 }
  );

  sections.forEach((s) => io.observe(s));
  setActive(sections[0].id);
}
