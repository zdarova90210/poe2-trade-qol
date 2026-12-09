(() => {
  const setting = "fuzzyStatSearch";
  const statPane = "#trade > .top .search-advanced-pane.brown";
  const groupTitle = `${statPane} > .filter-group > .filter-group-header .filter-title`;
  const statInput = `${statPane} .filter-select-mutate input.multiselect__input`;
  const storage = chrome.storage.local;
  let enabled;

  const toggle = document.createElement("button");
  toggle.className = "poe2-trade-fuzzy-toggle";
  toggle.type = "button";
  toggle.disabled = true;
  toggle.textContent = "~";
  toggle.setAttribute("aria-label", "Fuzzy stat search");

  function setEnabled(value) {
    enabled = value;
    toggle.setAttribute("aria-pressed", String(enabled));
    toggle.title = enabled ? "Fuzzy stat search is on" : "Fuzzy stat search is off";
  }

  toggle.addEventListener("click", async (event) => {
    event.stopPropagation();
    toggle.disabled = true;
    try {
      await storage.set({ [setting]: !enabled });
    } catch (error) {
      console.warn("PoE 2 Trade QoL could not save the fuzzy matching preference", error);
    } finally {
      toggle.disabled = false;
    }
  });

  storage.onChanged.addListener((changes) => {
    if (changes[setting]) setEnabled(changes[setting].newValue !== false);
  });

  async function loadPreference() {
    try {
      const preferences = await storage.get(setting);
      if (enabled === undefined) setEnabled(preferences[setting] !== false);
    } catch (error) {
      if (enabled === undefined) setEnabled(true);
      console.warn("PoE 2 Trade QoL could not read the fuzzy matching preference", error);
    } finally {
      toggle.disabled = false;
    }
  }

  function mountToggle() {
    if (!toggle.isConnected) document.querySelector(groupTitle)?.append(toggle);
  }

  function prefixSearch(input) {
    if (!enabled || !(input instanceof HTMLInputElement) || !input.matches(statInput)) {
      return false;
    }

    const firstCharacter = input.value.search(/\S/);
    if (firstCharacter < 0 || input.value.startsWith("~")) return false;

    // Preserve the native caret and an explicitly typed or pasted tilde.
    if (input.value[firstCharacter] === "~") {
      input.setRangeText("", 0, firstCharacter, "preserve");
    } else {
      input.setRangeText("~", 0, 0, "preserve");
    }
    return true;
  }

  // Update the input before the site's handler reads the query.
  document.addEventListener("input", (event) => {
    if (!event.isComposing) prefixSearch(event.target);
  }, true);

  document.addEventListener("compositionend", (event) => {
    const input = event.target;
    if (prefixSearch(input)) input.dispatchEvent(new Event("input", { bubbles: true }));
  }, true);

  new MutationObserver(mountToggle).observe(document.body, { childList: true, subtree: true });
  mountToggle();
  void loadPreference();
})();
