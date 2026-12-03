import { clockFormat, currentDateTime, formatClock, secondsIntoDay } from "./clock.js";
import { elements } from "./elements.js";
import { updateMainTracker } from "./render.js";
import {
  displayName,
  getCustomName,
  getDayType,
  getDisplayDayInfo,
  getLunchChoice,
  getLunches,
  getPersonalizedCurrentPeriod,
  getPersonalizedDisplaySchedule,
  setCustomName,
} from "./schedule.js";

const PENCIL_ICON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">' +
  '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';

let renderedScheduleType;
let highlightedPeriodId;
let scheduleRows = new Map();
let activeRename = null;

const scheduleRowKey = (item) => `${item.id}@${item.startSeconds}`;

function setText(element, text) {
  if (element && element.textContent !== text) element.textContent = text;
}

function commitActiveRename() {
  if (!activeRename) return;

  const { input, item, cancelled } = activeRename;
  activeRename = null;

  if (!cancelled) setCustomName(item.id, input.value);
  updateMainTracker(currentDateTime());
}

function beginRename(item, nameSpan) {
  if (activeRename) return;

  const input = document.createElement("input");
  input.type = "text";
  input.className = "name-input";
  input.maxLength = 1000;
  input.value = getCustomName(item.id) || "";
  input.placeholder = item.name;
  input.setAttribute("aria-label", `Rename ${displayName(item)}`);

  activeRename = { input, item, cancelled: false };

  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      input.blur();
    } else if (event.key === "Escape") {
      activeRename.cancelled = true;
      input.blur();
    }
  });

  input.addEventListener("blur", () => {
    if (activeRename?.input !== input) return;
    commitActiveRename();
    renderSchedule(currentDateTime(), true);
  });

  nameSpan.replaceWith(input);
  input.focus();
  input.select();
}

function selectedScheduleType(now) {
  return !elements.daySelector || elements.daySelector.value === "auto"
    ? getDisplayDayInfo(now).type
    : elements.daySelector.value;
}

function updateScheduleHighlight(type, now) {
  const current =
    getDayType(now) === type ? getPersonalizedCurrentPeriod(type, secondsIntoDay(now)) : null;
  const key = current ? scheduleRowKey(current) : undefined;

  if (key === highlightedPeriodId) return;
  if (highlightedPeriodId) scheduleRows.get(highlightedPeriodId)?.classList.remove("current");
  if (key) scheduleRows.get(key)?.classList.add("current");
  highlightedPeriodId = key;
}

function updateLunchPickers(type) {
  for (const dayType of ["Blue", "White"]) {
    const selector = elements.lunchSelectors[dayType];
    if (!selector) continue;

    const hasLunches = type ? (dayType === type ? getLunches(type).length > 0 : true) : false;
    selector.closest(".lunch-picker")?.classList.toggle("hidden", !hasLunches);

    const choice = getLunchChoice(dayType);
    if (selector.value !== (choice || "")) selector.value = choice || "";
  }
}

export function renderSchedule(now, force = false) {
  if (!elements.scheduleList || !elements.scheduleTitle) return;

  const type = selectedScheduleType(now);
  if (!force && type === renderedScheduleType) return updateScheduleHighlight(type, now);

  renderedScheduleType = type;
  highlightedPeriodId = undefined;
  scheduleRows = new Map();

  commitActiveRename();
  updateLunchPickers(type);

  if (!type) {
    setText(elements.scheduleTitle, "No Schedule");
    elements.scheduleList.replaceChildren();
    return;
  }

  setText(elements.scheduleTitle, `${type} Day Schedule`);
  const fragment = document.createDocumentFragment();

  for (const item of getPersonalizedDisplaySchedule(type)) {
    // Passing periods are redundant/unncessary imo in the schedule list, but the clock still shows them
    if (item.kind === "passing") continue;

    const row = document.createElement("div");
    row.className = `schedule-row${item.isLunch ? " lunch-row" : ""}`;
    if (!item.isLunch) scheduleRows.set(scheduleRowKey(item), row);

    const nameCell = document.createElement("span");
    nameCell.className = "schedule-name";

    const name = document.createElement("span");
    name.className = "schedule-text";
    name.textContent = displayName(item);
    nameCell.append(name);

    if (item.kind !== "passing") {
      const editButton = document.createElement("button");
      editButton.type = "button";
      editButton.className = "edit-btn";
      editButton.innerHTML = PENCIL_ICON;
      editButton.setAttribute("aria-label", `Rename ${displayName(item)}`);
      editButton.addEventListener("click", () => beginRename(item, name));
      nameCell.append(editButton);
    }

    const time = document.createElement("span");
    time.className = "schedule-time";
    time.textContent = `${formatClock(item.start, clockFormat)} – ${formatClock(item.end, clockFormat)}`;

    row.append(nameCell, time);
    fragment.append(row);
  }

  elements.scheduleList.replaceChildren(fragment);
  updateScheduleHighlight(type, now);
}
