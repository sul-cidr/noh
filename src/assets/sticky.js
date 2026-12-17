// Ensure the current section in the sticky jump menu is highlighted.

const sections = Array.from(
  document.querySelectorAll(".anchor-menu__element a[href^='#'")
).map(({ hash }) => document.querySelector(hash));

const isInViewport = (elem, { top, height } = elem.getBoundingClientRect()) =>
  top <= window.innerHeight && top + height >= 0;

const isAboveViewport = (elem, { top } = elem.getBoundingClientRect()) =>
  top <= window.innerHeight;

const highlightLinkById = (id) => {
  document
    .querySelectorAll(`.anchor-menu__element a.current`)
    .forEach((link) => link.classList.remove("current"));
  document
    .querySelector(`.anchor-menu__element a[href="#${id}"]`)
    .classList.add("current");
  openGroupOf(id);
};

// In collapsible menus, keep the group holding the current section open
// and collapse the others, so the menu stays short.
let currentGroup = null;
const openGroupOf = (id) => {
  const link = document.querySelector(`.anchor-menu__element a[href="#${id}"]`);
  const group = link && link.closest(".anchor-menu__group");
  if (group === currentGroup) return;
  document.querySelectorAll(".anchor-menu__group[open]").forEach((details) => {
    if (details !== group) details.open = false;
  });
  if (group) group.open = true;
  currentGroup = group;
};

let skipnext = false;

const observer = new IntersectionObserver((entries) => {
  if (skipnext) {
    skipnext = false;
    return;
  }
  entries.forEach((/* entry */) => {
    const found = sections.some((section) => {
      if (isInViewport(section)) {
        highlightLinkById(section.getAttribute("id"));
        return true;
      }
      return false;
    });
    if (!found) {
      // highlight the closest one off the top of the screen
      sections.every((section) => {
        if (isAboveViewport(section)) {
          highlightLinkById(section.getAttribute("id"));
          return true;
        }
        return false;
      });
    }
  });
});

window.addEventListener(
  "hashchange",
  (/* event */) => {
    skipnext = true;
    highlightLinkById(document.location.hash.slice(1));
  },
  false
);
sections.forEach((section) => observer.observe(section));
