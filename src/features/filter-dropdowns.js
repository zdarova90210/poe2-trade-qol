(() => {
  const panelSelector = "#trade > .top";
  const placementAttribute = "data-poe2-trade-placement";
  const hiddenAttribute = "data-poe2-trade-menu-hidden";
  const heightProperty = "--poe2-trade-menu-height";
  let panel;
  let field;
  let menu;
  let nativeMaxHeight;
  let frame;
  let keyboardNavigation = false;

  function clearPlacement() {
    menu?.removeAttribute(placementAttribute);
    menu?.removeAttribute(hiddenAttribute);
    menu?.style.removeProperty(heightProperty);
    menu = undefined;
  }

  function positionMenu() {
    frame = undefined;
    const revealOption = keyboardNavigation;
    keyboardNavigation = false;
    const openedMenu = field.matches(".multiselect--active")
      ? field.querySelector(":scope > .multiselect__content-wrapper")
      : null;

    if (!openedMenu || !field.isConnected || getComputedStyle(panel).overflowY !== "auto") {
      clearPlacement();
      return;
    }

    if (openedMenu !== menu) {
      clearPlacement();
      menu = openedMenu;
      nativeMaxHeight = Number.parseFloat(getComputedStyle(menu).maxHeight) || Infinity;
    }

    const anchor = field.getBoundingClientRect();
    const panelTop = panel.getBoundingClientRect().top + panel.clientTop;
    const visibleTop = Math.max(0, panelTop);
    const visibleBottom = Math.min(document.documentElement.clientHeight, panelTop + panel.clientHeight);
    const anchorOutside = anchor.bottom <= visibleTop || anchor.top >= visibleBottom;
    menu.toggleAttribute(hiddenAttribute, anchorOutside);
    if (anchorOutside) return;

    const above = Math.max(0, Math.floor(anchor.top - visibleTop - 1));
    const below = Math.max(0, Math.floor(visibleBottom - anchor.bottom - 1));
    const maxHeight = Number.parseFloat(menu.style.maxHeight) || nativeMaxHeight;
    const contentHeight = menu.scrollHeight + menu.offsetHeight - menu.clientHeight;
    const preferredHeight = Math.min(contentHeight, maxHeight);
    const opensAbove = below < preferredHeight && above > below;

    menu.style.setProperty(heightProperty, `${Math.min(maxHeight, opensAbove ? above : below)}px`);
    menu.setAttribute(placementAttribute, opensAbove ? "above" : "below");

    if (revealOption) revealHighlightedOption();
  }

  // Vue's keyboard scrolling uses the original height, which can exceed our cap.
  function revealHighlightedOption() {
    const highlighted = menu.querySelector(".multiselect__option--highlight");
    if (!highlighted) return;

    const option = highlighted.getBoundingClientRect();
    const top = menu.getBoundingClientRect().top + menu.clientTop;
    const bottom = top + menu.clientHeight;
    if (option.top < top) menu.scrollTop += option.top - top;
    else if (option.bottom > bottom) menu.scrollTop += option.bottom - bottom;
  }

  function schedulePosition() {
    if (field && frame === undefined) frame = requestAnimationFrame(positionMenu);
  }

  const menuObserver = new MutationObserver(schedulePosition);
  const sizeObserver = new ResizeObserver(schedulePosition);

  function watchField(event) {
    const nextField = event.target instanceof Element
      ? event.target.closest(`${panelSelector} .multiselect`)
      : null;
    if (!nextField || nextField === field) return;

    clearPlacement();
    menuObserver.disconnect();
    sizeObserver.disconnect();
    field = nextField;
    panel = field.closest(panelSelector);

    menuObserver.observe(field, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["class"],
    });
    sizeObserver.observe(panel);
    sizeObserver.observe(field);
    schedulePosition();
  }

  document.addEventListener("pointerdown", watchField, true);
  document.addEventListener("focusin", watchField, true);
  document.addEventListener("keydown", (event) => {
    if (!field?.contains(event.target) || !["ArrowUp", "ArrowDown"].includes(event.key)) return;
    keyboardNavigation = true;
    schedulePosition();
  }, true);
  window.addEventListener("resize", schedulePosition);
  window.addEventListener("scroll", (event) => {
    if (event.target === panel || event.target === document) schedulePosition();
  }, { capture: true, passive: true });
})();
