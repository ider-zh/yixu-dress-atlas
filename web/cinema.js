"use strict";

window.cinemaExperience = (() => {
  const countrySelect = $("#country");
  const countryDialog = $("#country-chooser");
  const countrySearch = $("#country-search");
  const countryResults = $("#country-results");
  const scene = $("#country-scene");
  const openCountry = $("#country-open");
  const topButton = $("#back-to-top");
  const covers = new Map(featuredPlaces);
  const featuredByCountry = new Map();

  for (const item of historicalItems) {
    const country = timelinePlace(item);
    const chosen = featuredByCountry.get(country);
    if (!chosen || item.id === covers.get(country) || (!chosen.evidence && item.evidence && chosen.id !== covers.get(country))) {
      featuredByCountry.set(country, item);
    }
  }
  const fallbackCover = catalog.find(item => item.id === "egypt-pair");
  let activeCountry;
  let activePeriod;
  let activeView;

  function setArt(container, item, className = "", animate = true) {
    if (!item || container.dataset.record === item.id) return;
    container.dataset.record = item.id;
    const next = make("img", className);
    next.src = wornPath(item);
    next.alt = "";
    next.decoding = "async";
    const show = () => {
      if (container.dataset.record !== item.id) return;
      const previous = container.lastElementChild;
      container.replaceChildren(...(previous ? [previous, next] : [next]));
      if (animate && motionAllowed() && typeof next.animate === "function") {
        const shot = next.animate([
          {opacity: 0, transform: "translateX(3%) scale(1.045)"},
          {opacity: 1, transform: "translateX(0) scale(1)"},
        ], {duration: 485, easing: "cubic-bezier(.22,.65,.32,1)"});
        shot.finished.then(() => {
          if (container.lastElementChild === next) previous?.remove();
        }, () => {});
      } else previous?.remove();
    };
    if (!container.lastElementChild || typeof next.decode !== "function") show();
    else next.decode().then(show, () => {
      if (container.dataset.record === item.id) delete container.dataset.record;
    });
  }

  function showCountryPreview(country) {
    const item = featuredByCountry.get(country) || fallbackCover;
    setArt($("#country-preview-art"), item, "", true);
    $("#country-preview-caption").textContent = item
      ? demonstrationLabel(item) + " · " + item.title : "";
  }

  function listCountries() {
    const terms = countrySearch.value.trim().toLocaleLowerCase();
    const matches = Array.from(countrySelect.options).filter(option => (
      option.textContent.toLocaleLowerCase().includes(terms)
    ));
    $("#country-search-count").textContent = matches.length ? matches.length + " 个匹配选项" : "没有匹配的国家或地区";
    countryResults.replaceChildren(...matches.map(option => {
      const country = option.value;
      const button = make("button", "country-option");
      button.type = "button";
      button.dataset.country = country;
      button.setAttribute("aria-pressed", String(country === countrySelect.value));
      const count = country ? placeCounts.get(country) ?? 0 : historicalItems.length;
      button.append(make("span", "country-option-name", option.textContent), make("span", "country-option-count", count + " 条"));
      return button;
    }));
    if (!matches.length) countryResults.append(make("p", "country-empty", "没有匹配的国家或地区。"));
    showCountryPreview(terms && matches.length ? matches[0].value : countrySelect.value);
  }

  function applyCountry(country) {
    setCountry(country);
    countryDialog.close();
    openCountry.focus({preventScroll: true});
  }

  openCountry.onclick = () => {
    countrySearch.value = "";
    listCountries();
    countryDialog.showModal();
    countrySearch.focus();
    const selected = countryResults.querySelector('[aria-pressed="true"]');
    if (selected) countryResults.scrollTop = selected.offsetTop - countryResults.offsetTop;
  };
  $("#country-close").onclick = () => countryDialog.close();
  countrySearch.addEventListener("input", listCountries);
  countrySearch.addEventListener("keydown", event => {
    if (event.isComposing) return;
    if (event.key === "ArrowDown") {
      countryResults.querySelector("button")?.focus();
      event.preventDefault();
    }
    if (event.key === "Enter") {
      const buttons = countryResults.querySelectorAll("button");
      if (buttons.length === 1) applyCountry(buttons[0].dataset.country);
      event.preventDefault();
    }
  });
  countryResults.addEventListener("focusin", event => {
    if (event.target.matches("button[data-country]")) showCountryPreview(event.target.dataset.country);
  });
  countryResults.addEventListener("pointerover", event => {
    const button = event.target.closest("button[data-country]");
    if (button && event.pointerType === "mouse") showCountryPreview(button.dataset.country);
  });
  countryResults.addEventListener("click", event => {
    const button = event.target.closest("button[data-country]");
    if (button) applyCountry(button.dataset.country);
  });

  let scheduled = false;
  function updateTop() {
    topButton.hidden = window.scrollY < Math.min(window.innerHeight, 540);
    scheduled = false;
  }
  window.addEventListener("scroll", () => {
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(updateTop);
    }
  }, {passive: true});
  window.addEventListener("resize", updateTop, {passive: true});
  topButton.onclick = () => {
    $("#page-top .brand").focus({preventScroll: true});
    window.scrollTo({top: 0, behavior: motionAllowed() ? "smooth" : "instant"});
  };
  updateTop();
  scene.hidden = false;
  $("#country-fallback").hidden = true;

  function update(current) {
    if (current.view === "time" && activeCountry !== current.country) {
      const image = featuredByCountry.get(current.country) || fallbackCover;
      const count = current.country ? placeCounts.get(current.country) || 0 : historicalItems.length;
      $("#country-scene-name").textContent = current.country || "世界服饰";
      $("#country-scene-count").textContent = current.country
        ? count + " 条服饰 · 国家与地区"
        : (countrySelect.options.length - 1) + " 个国家与地区 · " + count + " 条服饰";
      $("#country-scene-credit").textContent = image
        ? demonstrationLabel(image) + " · " + image.title : "";
      setArt($("#country-scene-art"), image, "", activeCountry !== undefined);
    }
    const changed = activeView !== undefined && (current.country !== activeCountry || current.period !== activePeriod || current.view !== activeView);
    if (changed && motionAllowed() && current.view === "time") {
      $("#results").animate?.([
        {opacity: .48, transform: "translateY(7px)"},
        {opacity: 1, transform: "translateY(0)"},
      ], {duration: 315, easing: "ease-out"});
    }
    activeCountry = current.view === "time" ? current.country : undefined;
    activePeriod = current.period;
    activeView = current.view;
  }
  update(state);
  return {update};
})();
