export const byId = (id) => document.getElementById(id);

export const elements = {
  dailyMessage: byId("dailyMessage"),

  dayMessage: byId("dayMessage"),
  currentPeriod: byId("currentPeriod"),
  countdown: byId("countdown"),
  breakCountdown: byId("breakCountdown"),
  progressRing: byId("progressRing"),
  progressPercent: byId("progressPercent"),
  periodTimes: byId("periodTimes"),
  endOfDay: byId("endOfDay"),

  devPanel: byId("devPanel"),
  devDate: byId("devDate"),
  devTime: byId("devTime"),
  devApply: byId("devApply"),
  devReset: byId("devReset"),
  devStatus: byId("devStatus"),

  lunchSection: byId("lunchSection"),
  lunches: {
    A: {
      title: byId("lunchATitle"),
      timer: byId("lunchATimer"),
      status: byId("lunchAStatus"),
    },
    B: {
      title: byId("lunchBTitle"),
      timer: byId("lunchBTimer"),
      status: byId("lunchBStatus"),
    },
    C: {
      title: byId("lunchCTitle"),
      timer: byId("lunchCTimer"),
      status: byId("lunchCStatus"),
    },
  },

  scheduleToggle: byId("scheduleToggle"),
  schedulePanel: byId("schedulePanel"),
  scheduleList: byId("scheduleList"),
  scheduleTitle: byId("scheduleTitle"),
  daySelector: byId("daySelector"),
  lunchSelectors: {
    Blue: byId("lunchSelectorBlue"),
    White: byId("lunchSelectorWhite"),
  },

  settingsToggle: byId("themeCustomizerToggle"),
  settingsPanel: byId("themeCustomizerPanel"),
  settingsClose: byId("themeCustomizerClose"),

  clockFormatToggle: byId("clockFormatToggle"),
  endingEmphasis: byId("endingEmphasis"),
  linearProgress: byId("linearProgress"),
  endOfDayCountdown: byId("endOfDayCountdown"),

  themeSeason: byId("themeSeason"),
  seasonEffects: byId("seasonEffects"),
  seasonOverrideNote: byId("seasonOverrideNote"),
  seasonRestoreNormal: byId("seasonRestoreNormal"),

  notifSection: byId("notifSection"),
  notifHint: byId("notifHint"),
  notifEnableOption: byId("notifEnableOption"),
  notifEnable: byId("notifEnable"),
  notifTypeOptions: byId("notifTypeOptions"),
  notifPeriodEnd: byId("notifPeriodEnd"),
  notifLunchEnd: byId("notifLunchEnd"),
  notifUpcoming: byId("notifUpcoming"),

  fontInput: byId("themeFont"),
  fontApply: byId("themeFontApply"),
  fontReset: byId("themeFontReset"),

  textColorSection: byId("textColorSection"),
  backgroundColorSection: byId("backgroundColorSection"),

  backgroundImageSection: byId("backgroundImageSection"),
  backgroundImageInput: byId("backgroundImageInput"),
  backgroundImageChoose: byId("backgroundImageChoose"),
  backgroundImageRemove: byId("backgroundImageRemove"),
  backgroundImagePreview: byId("backgroundImagePreview"),
  backgroundImageStatus: byId("backgroundImageStatus"),

  resetLight: byId("themeResetLight"),
  resetDark: byId("themeResetDark"),
  resetAll: byId("themeResetAll"),
  resetConfirmOverlay: byId("resetConfirmOverlay"),
  resetConfirmCancel: byId("resetConfirmCancel"),
  resetConfirmAccept: byId("resetConfirmAccept"),

  changelogToggle: byId("changelogToggle"),
  changelogModal: byId("changelogModal"),
  changelogClose: byId("changelogClose"),
};

export const notificationCheckboxes = [
  [elements.notifPeriodEnd, "periodEnd"],
  [elements.notifLunchEnd, "lunchEnd"],
  [elements.notifUpcoming, "upcoming"],
];
