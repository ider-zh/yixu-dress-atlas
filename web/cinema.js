"use strict";

window.cinemaExperience = (() => {
  const countrySelect = $("#country");
  const countryDialog = $("#country-chooser");
  const countrySearch = $("#country-search");
  const countryResults = $("#country-results");
  const openCountry = $("#country-open");
  const topButton = $("#back-to-top");
  let activeCountry;
  let activePeriod;
  let activeView;

  function setArt(container, item, {hero = false, animate = true} = {}) {
    if (!item || container.dataset.record === item.id) return;
    container.dataset.record = item.id;
    const next = make("img");
    next.src = wornPath(item);
    next.alt = "";
    next.decoding = "async";
    if (hero) next.fetchPriority = "high";
    const show = () => {
      if (container.dataset.record !== item.id) return;
      const previous = container.lastElementChild;
      container.replaceChildren(...(previous ? [previous, next] : [next]));
      if (animate && motionAllowed() && typeof next.animate === "function") {
        const shot = next.animate([
          {opacity: 0, transform: "scale(1.035)"},
          {opacity: 1, transform: "scale(1)"},
        ], {duration: hero ? 760 : 420, easing: "cubic-bezier(.2,.75,.25,1)"});
        shot.finished.then(() => {
          if (container.lastElementChild === next) previous?.remove();
        }, () => {});
      } else previous?.remove();
    };
    if (!container.lastElementChild || typeof next.decode !== "function") show();
    else next.decode().then(show, () => {
      if (container.dataset.record !== item.id) return;
      const reference = item.reference || (item.img ? "assets/" + item.img : "");
      if (reference) {
        next.src = reference;
        next.decode().then(show, () => { if (container.dataset.record === item.id) delete container.dataset.record; });
      } else delete container.dataset.record;
    });
  }

  function showCountryPreview(country) {
    const item = countryCovers.get(country) || worldCover;
    setArt($("#country-preview-art"), item);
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

  $("#featured-places").addEventListener("click", event => {
    if (!event.target.closest(".place-card")) return;
    countryDialog.close();
    openCountry.focus({preventScroll: true});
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
  $("#country-fallback").hidden = true;

  const artwork = $("#cinema-image");
  const frameButton = $("#feature");
  frameButton.onclick = () => {
    if (frameButton.dataset.record) openDetail(frameButton.dataset.record);
  };

  function update(current, items, stages) {
    if (current.view === "time") {
      const country = countryCovers.get(current.country);
      const item = current.period
        ? earliestLook(items) || earliestLook(stages.find(([period]) => period === current.period)?.[1] || [])
        : items.find(record => record.id === (country || worldCover)?.id) || items[0] || country || worldCover;
      if (!item) {
        artwork.replaceChildren();
        delete artwork.dataset.record;
      }
      const title = current.period || current.country || "世界服饰";
      const era = current.period ? historicalStageRange(current.country, current.period) || current.period : "";
      $("#cinema-country-name").textContent = current.country || "全部";
      $("#cinema-title").textContent = title;
      $("#cinema-title-meta").textContent = era || country?.region || "世界服饰图谱";
      $("#cinema-title-count").textContent = items.length + " 条服饰记录";
      frameButton.dataset.record = item?.id || "";
      frameButton.hidden = !item;
      $("#cinema-caption").hidden = !item;
      if (item) {
        $("#cinema-frame-name").textContent = item.title;
        $("#cinema-frame-meta").textContent = [demonstrationLabel(item), item.when].filter(Boolean).join(" · ");
        setArt(artwork, item, {hero: true});
      }
    }
    const changed = activeView !== undefined && (current.country !== activeCountry || current.period !== activePeriod || current.view !== activeView);
    if (changed && motionAllowed() && current.view === "time") {
      $("#results").animate?.([
        {opacity: .55, transform: "translateY(8px)"},
        {opacity: 1, transform: "translateY(0)"},
      ], {duration: 360, easing: "ease-out"});
    }
    activeCountry = current.country;
    activePeriod = current.period;
    activeView = current.view;
  }
  update(state, getItems(), state.view === "time" ? availableStages() : []);
  return {update};
})();
