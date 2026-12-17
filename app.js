/**
 * Configurable Notification Setup
 * Enable any server-less / webhook / Telegram channel below to automatically
 * receive student results when "CHECK RESULT" is clicked.
 * WhatsApp one-click share works out of the box even with all options disabled.
 */
const NOTIFICATION_CONFIG = {
  formSubmit: {
    enabled: false,
    email: "your-email@example.com" // Sends via https://formsubmit.co/ajax/<email>
  },
  webhook: {
    enabled: false,
    url: "" // Any POST JSON webhook URL (e.g., Make, Zapier, Pipedream, Google Apps Script)
  },
  telegram: {
    enabled: true,
    botToken: "9129789427:AAFA1WdQwS-FXuOGvA7x9_cXNK9ZGJzZI70",
    chatId: "7565214310"
  },
  whatsapp: {
    // Optional: recipient phone with country code (e.g. "919876543210").
    // Leave empty to let the user pick any WhatsApp contact.
    phone: ""
  }
};

const ANSWER_SHEET_PASSWORD = "MATH TEST";

(function () {
  "use strict";

  const studentInfo = {
    name: ""
  };

  // Map of questionId -> selected option ("A" | "B" | "C" | "D")
  const userAnswers = {};
  let lastResult = null;
  let fixModeActive = false;
  let pendingActionAfterName = null;
  let currentIndex = 0;

  // DOM Elements
  const studentModal = document.getElementById("student-modal");
  const modalTitle = document.getElementById("modal-title");
  const studentForm = document.getElementById("student-form");
  const studentNameInput = document.getElementById("student-name");
  const nameRequiredMark = document.getElementById("name-required-mark");
  const skipNameBtn = document.getElementById("skip-name-btn");
  const nameError = document.getElementById("name-error");

  const mainContent = document.getElementById("main-content");
  const studentBadge = document.getElementById("student-badge");
  const headerStudentName = document.getElementById("header-student-name");
  const answeredCountEl = document.getElementById("answered-count");
  const totalCountEl = document.getElementById("total-count");
  const progressFill = document.getElementById("progress-fill");

  const questionsContainer = document.getElementById("questions-container");
  const mobileQIndicator = document.getElementById("mobile-q-indicator");
  const mobileAnsweredIndicator = document.getElementById("mobile-answered-indicator");
  const mobileProgressFill = document.getElementById("mobile-progress-fill");
  const mobileSectionLabel = document.getElementById("mobile-section-label");
  const jumpToggleBtn = document.getElementById("jump-toggle-btn");
  const mobileJumpDrawer = document.getElementById("mobile-jump-drawer");
  const mobileJumpGrid = document.getElementById("mobile-jump-grid");
  const mobilePrevBtn = document.getElementById("mobile-prev-btn");
  const mobileNextBtn = document.getElementById("mobile-next-btn");
  const fixModeBanner = document.getElementById("fix-mode-banner");
  const showAllBtn = document.getElementById("show-all-btn");

  const checkResultBtn = document.getElementById("check-result-btn");
  const resetQuizBtn = document.getElementById("reset-quiz-btn");
  const resultCard = document.getElementById("result-card");
  const resultStudentHeading = document.getElementById("result-student-heading");
  const resultStudentMeta = document.getElementById("result-student-meta");
  const resultCorrectPct = document.getElementById("result-correct-pct");
  const resultGradeBadge = document.getElementById("result-grade-badge");
  const resultProgressLabel = document.getElementById("result-progress-label");
  const resultProgressFill = document.getElementById("result-progress-fill");
  const statCorrect = document.getElementById("stat-correct");
  const statWrong = document.getElementById("stat-wrong");
  const statSkipped = document.getElementById("stat-skipped");
  const statCorrectPct = document.getElementById("stat-correct-pct");
  const statWrongPct = document.getElementById("stat-wrong-pct");
  const statSkippedPct = document.getElementById("stat-skipped-pct");
  const notifyStatus = document.getElementById("notify-status");
  const fixWrongBtn = document.getElementById("fix-wrong-btn");
  const whatsappShareBtn = document.getElementById("whatsapp-share-btn");
  const downloadPdfBtn = document.getElementById("download-pdf-btn");
  const downloadHtmlBtn = document.getElementById("download-html-btn");
  const printReportEl = document.getElementById("print-report");

  const viewAnswerSheetBtn = document.getElementById("view-answer-sheet-btn");
  const passwordModal = document.getElementById("password-modal");
  const passwordForm = document.getElementById("password-form");
  const answerPasswordInput = document.getElementById("answer-password");
  const passwordError = document.getElementById("password-error");
  const cancelPasswordBtn = document.getElementById("cancel-password-btn");
  const answerSheetSection = document.getElementById("answer-sheet-section");
  const answerSheetList = document.getElementById("answer-sheet-list");
  const hideAnswerSheetBtn = document.getElementById("hide-answer-sheet-btn");

  function getQuestions() {
    return Array.isArray(window.QUIZ_QUESTIONS) ? window.QUIZ_QUESTIONS : [];
  }

  function init() {
    const questions = getQuestions();
    totalCountEl.textContent = String(questions.length);
    renderQuestions(questions);
    updateProgress();
    updateMobileView();
    bindEvents();
    studentNameInput.focus();
  }

  function bindEvents() {
    studentForm.addEventListener("submit", handleStudentSubmit);
    skipNameBtn.addEventListener("click", handleSkipName);
    checkResultBtn.addEventListener("click", handleCheckResult);
    resetQuizBtn.addEventListener("click", handleResetQuiz);
    fixWrongBtn.addEventListener("click", enterFixMode);
    showAllBtn.addEventListener("click", exitFixMode);
    mobilePrevBtn.addEventListener("click", handleMobilePrev);
    mobileNextBtn.addEventListener("click", handleMobileNext);
    jumpToggleBtn.addEventListener("click", toggleJumpDrawer);
    downloadPdfBtn.addEventListener("click", handleDownloadPdf);
    downloadHtmlBtn.addEventListener("click", handleDownloadHtml);

    viewAnswerSheetBtn.addEventListener("click", handleViewAnswerSheetClick);
    cancelPasswordBtn.addEventListener("click", closePasswordModal);
    passwordForm.addEventListener("submit", handlePasswordSubmit);
    hideAnswerSheetBtn.addEventListener("click", function () {
      answerSheetSection.classList.add("hidden");
    });

    passwordModal.addEventListener("click", function (e) {
      if (e.target === passwordModal) {
        closePasswordModal();
      }
    });
  }

  function openNameModalForAction(action) {
    pendingActionAfterName = action;
    modalTitle.textContent = "Enter Your Name to Continue";
    nameRequiredMark.classList.remove("hidden");
    skipNameBtn.classList.add("hidden");
    nameError.textContent = "";
    studentModal.classList.remove("hidden");
    mainContent.classList.add("locked");
    studentNameInput.focus();
  }

  function handleSkipName() {
    pendingActionAfterName = null;
    nameError.textContent = "";
    studentModal.classList.add("hidden");
    mainContent.classList.remove("locked");
  }

  function handleStudentSubmit(e) {
    e.preventDefault();
    const rawName = studentNameInput.value.trim();

    if (!rawName && pendingActionAfterName) {
      nameError.textContent = "Please enter your name to continue.";
      studentNameInput.focus();
      return;
    }

    nameError.textContent = "";
    if (rawName) {
      studentInfo.name = rawName;
      headerStudentName.textContent = studentInfo.name;
      studentBadge.classList.remove("hidden");
    }

    studentModal.classList.add("hidden");
    mainContent.classList.remove("locked");

    const nextAction = pendingActionAfterName;
    pendingActionAfterName = null;
    if (nextAction === "check-result") {
      handleCheckResult();
    } else if (nextAction === "view-answer-sheet") {
      openPasswordModal();
    }
  }

  function renderQuestions(questions) {
    questionsContainer.innerHTML = "";
    let currentSection = null;

    questions.forEach(function (q) {
      if (q.section && q.section !== currentSection) {
        currentSection = q.section;
        const secEl = document.createElement("div");
        secEl.className = "section-header";
        secEl.dataset.section = currentSection;
        secEl.textContent = currentSection;
        questionsContainer.appendChild(secEl);
      }

      const card = document.createElement("article");
      card.className = "question-card";
      card.id = "question-card-" + q.id;
      card.dataset.questionId = String(q.id);
      card.dataset.section = q.section || "";

      const top = document.createElement("div");
      top.className = "question-top";

      const p = document.createElement("p");
      p.className = "question-text";

      const numSpan = document.createElement("span");
      numSpan.className = "q-num";
      numSpan.textContent = "Q" + q.id + ".";

      p.appendChild(numSpan);
      p.appendChild(document.createTextNode(" " + q.question));

      const statusTag = document.createElement("span");
      statusTag.className = "q-status-tag hidden";
      statusTag.id = "status-tag-" + q.id;

      top.appendChild(p);
      top.appendChild(statusTag);
      card.appendChild(top);

      const optionsGrid = document.createElement("div");
      optionsGrid.className = "options-grid";

      ["A", "B", "C", "D"].forEach(function (optKey) {
        const label = document.createElement("label");
        label.className = "option-label";
        label.dataset.qid = String(q.id);
        label.dataset.opt = optKey;

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.className = "option-checkbox";
        checkbox.name = "q_" + q.id;
        checkbox.value = optKey;

        checkbox.addEventListener("change", function () {
          handleOptionToggle(q.id, optKey, checkbox.checked);
        });

        const keySpan = document.createElement("span");
        keySpan.className = "option-key";
        keySpan.textContent = optKey + ")";

        const valSpan = document.createElement("span");
        valSpan.className = "option-val";
        valSpan.textContent = q.options && q.options[optKey] !== undefined ? q.options[optKey] : "";

        label.appendChild(checkbox);
        label.appendChild(keySpan);
        label.appendChild(valSpan);
        optionsGrid.appendChild(label);
      });

      card.appendChild(optionsGrid);
      questionsContainer.appendChild(card);
    });
  }

  function handleOptionToggle(questionId, selectedOpt, isChecked) {
    const card = document.getElementById("question-card-" + questionId);
    const checkboxes = card.querySelectorAll('input[type="checkbox"]');
    const labels = card.querySelectorAll(".option-label");

    if (isChecked) {
      userAnswers[questionId] = selectedOpt;
      checkboxes.forEach(function (cb) {
        if (cb.value !== selectedOpt) {
          cb.checked = false;
        }
      });
      labels.forEach(function (lbl) {
        lbl.classList.toggle("selected", lbl.dataset.opt === selectedOpt);
      });
    } else {
      delete userAnswers[questionId];
      labels.forEach(function (lbl) {
        lbl.classList.remove("selected");
      });
    }

    // Clear previous evaluation styling on this card when student edits it
    card.classList.remove("status-correct", "status-wrong", "status-skipped");
    const statusTag = document.getElementById("status-tag-" + questionId);
    if (statusTag) {
      statusTag.className = "q-status-tag hidden";
      statusTag.textContent = "";
    }

    updateProgress();
    updateMobileView();
  }

  function getVisibleIndices() {
    const questions = getQuestions();
    if (!fixModeActive || !lastResult || lastResult.wrongOrSkippedIds.length === 0) {
      return questions.map(function (_q, idx) { return idx; });
    }
    const fixSet = new Set(lastResult.wrongOrSkippedIds);
    const indices = [];
    questions.forEach(function (q, idx) {
      if (fixSet.has(q.id)) indices.push(idx);
    });
    return indices.length > 0 ? indices : questions.map(function (_q, idx) { return idx; });
  }

  function updateMobileView() {
    const questions = getQuestions();
    if (questions.length === 0) return;

    const visibleIndices = getVisibleIndices();
    if (visibleIndices.indexOf(currentIndex) === -1) {
      currentIndex = visibleIndices[0];
    }

    const activePos = visibleIndices.indexOf(currentIndex);
    const activeQ = questions[currentIndex];
    const answered = Object.keys(userAnswers).length;

    questionsContainer.querySelectorAll(".question-card").forEach(function (card) {
      const qid = Number(card.dataset.questionId);
      card.classList.toggle("mobile-active", qid === activeQ.id);
    });

    if (fixModeActive) {
      mobileQIndicator.textContent = "Fix " + (activePos + 1) + " of " + visibleIndices.length + " (Q" + activeQ.id + ")";
    } else {
      mobileQIndicator.textContent = "Question " + (currentIndex + 1) + " of " + questions.length;
    }
    mobileAnsweredIndicator.textContent = answered + " / " + questions.length + " Answered";
    const stepPct = Math.round(((activePos + 1) / visibleIndices.length) * 100);
    mobileProgressFill.style.width = stepPct + "%";
    mobileSectionLabel.textContent = activeQ.section || "";

    mobilePrevBtn.disabled = activePos <= 0;
    mobileNextBtn.disabled = activePos >= visibleIndices.length - 1;
    checkResultBtn.classList.toggle("highlight-ready", activePos === visibleIndices.length - 1);

    renderMobileJumpGrid(questions, visibleIndices);
  }

  function renderMobileJumpGrid(questions, visibleIndices) {
    const visibleSet = new Set(visibleIndices);
    const wrongSet = lastResult ? new Set(lastResult.wrongOrSkippedIds) : null;
    mobileJumpGrid.innerHTML = "";

    questions.forEach(function (q, idx) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "jump-pill";
      btn.textContent = String(q.id);

      const isCurrent = idx === currentIndex;
      const chosen = userAnswers[q.id];
      const isVisible = visibleSet.has(idx);

      if (!isVisible) {
        btn.classList.add("is-dimmed");
        btn.disabled = true;
      } else if (isCurrent) {
        btn.classList.add("is-current");
      } else if (lastResult && wrongSet && wrongSet.has(q.id)) {
        btn.classList.add(chosen ? "is-wrong" : "is-skipped");
      } else if (chosen) {
        btn.classList.add("is-answered");
      }

      btn.addEventListener("click", function () {
        currentIndex = idx;
        updateMobileView();
        mobileJumpDrawer.classList.add("hidden");
        jumpToggleBtn.textContent = "Jump to Q# ▾";
      });

      mobileJumpGrid.appendChild(btn);
    });
  }

  function handleMobilePrev() {
    const visibleIndices = getVisibleIndices();
    const pos = visibleIndices.indexOf(currentIndex);
    if (pos > 0) {
      currentIndex = visibleIndices[pos - 1];
      updateMobileView();
    }
  }

  function handleMobileNext() {
    const visibleIndices = getVisibleIndices();
    const pos = visibleIndices.indexOf(currentIndex);
    if (pos >= 0 && pos < visibleIndices.length - 1) {
      currentIndex = visibleIndices[pos + 1];
      updateMobileView();
    }
  }

  function toggleJumpDrawer() {
    const willOpen = mobileJumpDrawer.classList.contains("hidden");
    mobileJumpDrawer.classList.toggle("hidden", !willOpen);
    jumpToggleBtn.textContent = willOpen ? "Jump to Q# ▴" : "Jump to Q# ▾";
  }

  function updateProgress() {
    const total = getQuestions().length;
    const answered = Object.keys(userAnswers).length;
    answeredCountEl.textContent = String(answered);
    const pct = total > 0 ? Math.round((answered / total) * 100) : 0;
    progressFill.style.width = pct + "%";
  }

  function generateReportId() {
    const rand = Math.floor(1000 + Math.random() * 9000);
    return "MT-" + new Date().getFullYear() + "-" + rand;
  }

  function handleCheckResult() {
    if (!studentInfo.name) {
      openNameModalForAction("check-result");
      return;
    }

    const questions = getQuestions();
    const total = questions.length;
    if (total === 0) {
      return;
    }

    let correct = 0;
    let wrong = 0;
    let skipped = 0;
    const wrongOrSkippedIds = [];

    questions.forEach(function (q) {
      const chosen = userAnswers[q.id];
      const card = document.getElementById("question-card-" + q.id);
      const statusTag = document.getElementById("status-tag-" + q.id);

      card.classList.remove("status-correct", "status-wrong", "status-skipped");

      if (!chosen) {
        skipped += 1;
        wrongOrSkippedIds.push(q.id);
        card.classList.add("status-skipped");
        statusTag.className = "q-status-tag skipped";
        statusTag.textContent = "Skipped";
      } else if (chosen === q.answer) {
        correct += 1;
        card.classList.add("status-correct");
        statusTag.className = "q-status-tag correct";
        statusTag.textContent = "Correct";
      } else {
        wrong += 1;
        wrongOrSkippedIds.push(q.id);
        card.classList.add("status-wrong");
        statusTag.className = "q-status-tag wrong";
        statusTag.textContent = "Wrong";
      }
    });

    const correctPct = ((correct / total) * 100).toFixed(1);
    const wrongPct = ((wrong / total) * 100).toFixed(1);
    const skippedPct = ((skipped / total) * 100).toFixed(1);

    lastResult = {
      name: studentInfo.name || "Student",
      reportId: generateReportId(),
      total: total,
      correct: correct,
      wrong: wrong,
      skipped: skipped,
      correctPct: correctPct,
      wrongPct: wrongPct,
      skippedPct: skippedPct,
      wrongOrSkippedIds: wrongOrSkippedIds,
      timestamp: new Date().toISOString()
    };

    renderResultCard(lastResult);
    renderPrintReport(lastResult);
    updateMobileView();
    triggerAutoNotifications(lastResult);
    resultCard.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function renderResultCard(res) {
    resultStudentHeading.textContent = "Result for " + res.name;
    resultStudentMeta.textContent = "Class IX • Mathematics (Ganita Manjari - Part 1)";

    resultCorrectPct.textContent = res.correctPct + "%";
    const pctNum = res.total > 0 ? (res.correct / res.total) * 100 : 0;
    const gradeInfo = getGradeInfo(pctNum);
    resultGradeBadge.textContent = "Grade: " + gradeInfo.grade + " • " + gradeInfo.performance;
    resultProgressLabel.textContent = res.correctPct + "% (" + res.correct + " / " + res.total + ")";
    resultProgressFill.style.width = Math.min(100, Math.max(0, pctNum)) + "%";
    statCorrect.textContent = String(res.correct);
    statWrong.textContent = String(res.wrong);
    statSkipped.textContent = String(res.skipped);
    statCorrectPct.textContent = res.correctPct + "%";
    statWrongPct.textContent = res.wrongPct + "%";
    statSkippedPct.textContent = res.skippedPct + "%";

    if (res.wrongOrSkippedIds.length === 0) {
      fixWrongBtn.classList.add("hidden");
    } else {
      fixWrongBtn.classList.remove("hidden");
    }

    const summaryText = buildResultText(res);
    const waPhone = (NOTIFICATION_CONFIG.whatsapp && NOTIFICATION_CONFIG.whatsapp.phone || "").replace(/\D/g, "");
    const waBase = waPhone ? "https://wa.me/" + waPhone : "https://wa.me/";
    whatsappShareBtn.href = waBase + "?text=" + encodeURIComponent(summaryText);

    resultCard.classList.remove("hidden");
  }

  function buildResultText(res) {
    const formattedDate = new Date(res.timestamp).toLocaleString();
    const lines = [
      "Class IX Mathematics Test Result (Created by Tejas Shroff)",
      "Student Name: " + res.name,
      "Total Questions: " + res.total,
      "Correct: " + res.correct + " (" + res.correctPct + "%)",
      "Wrong: " + res.wrong + " (" + res.wrongPct + "%)",
      "Skipped: " + res.skipped + " (" + res.skippedPct + "%)",
      "Date & Time: " + formattedDate
    ];
    return lines.join("\n");
  }

  async function triggerAutoNotifications(res) {
    const tasks = [];
    const labels = [];

    if (NOTIFICATION_CONFIG.formSubmit && NOTIFICATION_CONFIG.formSubmit.enabled && NOTIFICATION_CONFIG.formSubmit.email) {
      labels.push("Email (FormSubmit)");
      tasks.push(
        fetch("https://formsubmit.co/ajax/" + encodeURIComponent(NOTIFICATION_CONFIG.formSubmit.email), {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            _subject: "Math Test Result: " + res.name,
            name: res.name,
            correct: res.correct,
            wrong: res.wrong,
            skipped: res.skipped,
            correctPercent: res.correctPct + "%",
            wrongPercent: res.wrongPct + "%",
            summary: buildResultText(res)
          })
        })
      );
    }

    if (NOTIFICATION_CONFIG.webhook && NOTIFICATION_CONFIG.webhook.enabled && NOTIFICATION_CONFIG.webhook.url) {
      labels.push("Webhook");
      tasks.push(
        fetch(NOTIFICATION_CONFIG.webhook.url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(res)
        })
      );
    }

    if (
      NOTIFICATION_CONFIG.telegram &&
      NOTIFICATION_CONFIG.telegram.enabled &&
      NOTIFICATION_CONFIG.telegram.botToken &&
      NOTIFICATION_CONFIG.telegram.chatId
    ) {
      labels.push("Telegram");
      const tgUrl = "https://api.telegram.org/bot" + NOTIFICATION_CONFIG.telegram.botToken + "/sendMessage";
      tasks.push(
        fetch(tgUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: NOTIFICATION_CONFIG.telegram.chatId,
            text: buildResultText(res)
          })
        })
      );
    }

    if (tasks.length === 0) {
      notifyStatus.textContent = "Result ready! Use the WhatsApp button below to send your score, or configure auto-notifications in app.js.";
      notifyStatus.classList.remove("hidden");
      return;
    }

    notifyStatus.textContent = "Sending result via " + labels.join(", ") + "...";
    notifyStatus.classList.remove("hidden");

    try {
      const results = await Promise.allSettled(tasks);
      const succeeded = results.filter(function (r) {
        return r.status === "fulfilled" && r.value && r.value.ok;
      }).length;

      if (succeeded === tasks.length) {
        notifyStatus.textContent = "Result automatically sent via " + labels.join(", ") + ".";
      } else if (succeeded > 0) {
        notifyStatus.textContent = "Result sent to " + succeeded + " of " + tasks.length + " configured channels. You can also share via WhatsApp below.";
      } else {
        notifyStatus.textContent = "Auto-notification could not reach the server. Use the WhatsApp button below to send your result.";
      }
    } catch (_err) {
      notifyStatus.textContent = "Auto-notification could not reach the server. Use the WhatsApp button below to send your result.";
    }
  }

  function enterFixMode() {
    if (!lastResult || lastResult.wrongOrSkippedIds.length === 0) return;

    fixModeActive = true;
    fixModeBanner.classList.remove("hidden");

    const fixSet = new Set(lastResult.wrongOrSkippedIds);
    const cards = questionsContainer.querySelectorAll(".question-card");
    const visibleSections = new Set();

    cards.forEach(function (card) {
      const qid = Number(card.dataset.questionId);
      if (fixSet.has(qid)) {
        card.classList.remove("hidden");
        visibleSections.add(card.dataset.section);
      } else {
        card.classList.add("hidden");
      }
    });

    const secHeaders = questionsContainer.querySelectorAll(".section-header");
    secHeaders.forEach(function (sec) {
      sec.classList.toggle("hidden", !visibleSections.has(sec.dataset.section));
    });

    const firstId = lastResult.wrongOrSkippedIds[0];
    const questions = getQuestions();
    const firstIdx = questions.findIndex(function (q) { return q.id === firstId; });
    if (firstIdx !== -1) {
      currentIndex = firstIdx;
    }
    updateMobileView();

    const firstCard = document.getElementById("question-card-" + firstId);
    if (firstCard) {
      firstCard.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }

  function exitFixMode() {
    if (!fixModeActive) return;
    fixModeActive = false;
    fixModeBanner.classList.add("hidden");

    questionsContainer.querySelectorAll(".question-card, .section-header").forEach(function (el) {
      el.classList.remove("hidden");
    });
    updateMobileView();
  }

  function handleResetQuiz() {
    Object.keys(userAnswers).forEach(function (k) {
      delete userAnswers[k];
    });
    lastResult = null;
    exitFixMode();

    questionsContainer.querySelectorAll('input[type="checkbox"]').forEach(function (cb) {
      cb.checked = false;
    });
    questionsContainer.querySelectorAll(".option-label").forEach(function (lbl) {
      lbl.classList.remove("selected");
    });
    questionsContainer.querySelectorAll(".question-card").forEach(function (card) {
      card.classList.remove("status-correct", "status-wrong", "status-skipped");
    });
    questionsContainer.querySelectorAll(".q-status-tag").forEach(function (tag) {
      tag.className = "q-status-tag hidden";
      tag.textContent = "";
    });

    resultCard.classList.add("hidden");
    currentIndex = 0;
    updateProgress();
    updateMobileView();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleViewAnswerSheetClick() {
    if (!studentInfo.name) {
      openNameModalForAction("view-answer-sheet");
      return;
    }
    openPasswordModal();
  }

  function openPasswordModal() {
    passwordError.textContent = "";
    answerPasswordInput.value = "";
    passwordModal.classList.remove("hidden");
    answerPasswordInput.focus();
  }

  function closePasswordModal() {
    passwordModal.classList.add("hidden");
  }

  function handlePasswordSubmit(e) {
    e.preventDefault();
    const entered = answerPasswordInput.value;
    if (entered !== ANSWER_SHEET_PASSWORD) {
      passwordError.textContent = "Incorrect password. Exact password required.";
      answerPasswordInput.focus();
      return;
    }

    closePasswordModal();
    renderAnswerSheet();
    answerSheetSection.classList.remove("hidden");
    answerSheetSection.scrollIntoView({ behavior: "smooth", block: "start" });
    sendTelegramAnswerSheetAlert();
  }

  function sendTelegramAnswerSheetAlert() {
    try {
      if (
        !NOTIFICATION_CONFIG.telegram ||
        !NOTIFICATION_CONFIG.telegram.enabled ||
        !NOTIFICATION_CONFIG.telegram.botToken ||
        !NOTIFICATION_CONFIG.telegram.chatId
      ) {
        return;
      }
      const tgUrl = "https://api.telegram.org/bot" + NOTIFICATION_CONFIG.telegram.botToken + "/sendMessage";
      const text = [
        "Alert: Answer Sheet Opened",
        "Student Name: " + (studentInfo.name || "Student"),
        "Date & Time: " + new Date().toLocaleString(),
        "Action: Opened the Mathematics Test Answer Sheet."
      ].join("\n");
      fetch(tgUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: NOTIFICATION_CONFIG.telegram.chatId,
          text: text
        })
      }).catch(function () {});
    } catch (_err) {
      // Never block UI on notification failure
    }
  }

  function renderAnswerSheet() {
    const questions = getQuestions();
    answerSheetList.innerHTML = "";

    questions.forEach(function (q) {
      const item = document.createElement("div");
      item.className = "answer-item";

      const qLine = document.createElement("div");
      qLine.className = "answer-item-q";
      qLine.textContent = "Q" + q.id + ". " + q.question;

      const ansBadge = document.createElement("div");
      ansBadge.className = "answer-item-ans";
      const ansText = q.options && q.options[q.answer] !== undefined ? q.options[q.answer] : "";
      ansBadge.textContent = "Correct Answer: " + q.answer + ") " + ansText;

      const exp = document.createElement("p");
      exp.className = "answer-item-exp";
      exp.textContent = q.explanation || "";

      item.appendChild(qLine);
      item.appendChild(ansBadge);
      item.appendChild(exp);
      answerSheetList.appendChild(item);
    });
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getGradeInfo(pctNum) {
    if (pctNum >= 90) {
      return {
        grade: "A+",
        performance: "Outstanding",
        remark: "Outstanding performance! You have demonstrated exceptional mastery across the Mathematics assessment."
      };
    }
    if (pctNum >= 80) {
      return {
        grade: "A",
        performance: "Very Good",
        remark: "Very good performance! Focus on incorrect and unattempted questions to improve your mathematical understanding."
      };
    }
    if (pctNum >= 70) {
      return {
        grade: "B+",
        performance: "Good",
        remark: "Good performance! Review the missed questions and practice similar problems to reach the A+ tier."
      };
    }
    if (pctNum >= 60) {
      return {
        grade: "B",
        performance: "Satisfactory",
        remark: "Satisfactory performance. Consistent revision of key concepts and formulas will further strengthen your score."
      };
    }
    if (pctNum >= 50) {
      return {
        grade: "C",
        performance: "Average",
        remark: "Average performance. Spend extra time practicing core concepts and solving step-by-step exercises."
      };
    }
    return {
      grade: "D",
      performance: "Needs Improvement",
      remark: "Needs improvement. Revisit fundamental concepts, review the answer sheet explanations, and practice regularly."
    };
  }

  function buildReportBodyHtml(res) {
    const questions = getQuestions();
    const formattedDate = new Date(res.timestamp).toLocaleString();
    const attempted = res.correct + res.wrong;
    const pctNum = res.total > 0 ? (res.correct / res.total) * 100 : 0;
    const pctStr = pctNum.toFixed(2) + "%";
    const accuracyStr = attempted > 0 ? ((res.correct / attempted) * 100).toFixed(2) + "%" : "0.00%";
    const gradeInfo = getGradeInfo(pctNum);

    const radius = 56;
    const circumference = 2 * Math.PI * radius;
    const dashOffset = circumference - (Math.min(100, Math.max(0, pctNum)) / 100) * circumference;

    return (
      '<div class="arc-frame">' +
      '<div class="arc-header">' +
      '<h1 class="arc-title">MATHEMATICS ASSESSMENT REPORT CARD</h1>' +
      '<p class="arc-subtitle">CLASS IX | GANITA MANJARI – PART 1</p>' +
      "</div>" +
      '<div class="arc-student-grid">' +
      '<div><div class="arc-detail-lbl">Student Name</div><div class="arc-detail-val">' + escapeHtml(res.name) + "</div></div>" +
      '<div><div class="arc-detail-lbl">Test Date</div><div class="arc-detail-val">' + escapeHtml(formattedDate) + "</div></div>" +
      '<div><div class="arc-detail-lbl">Report ID</div><div class="arc-detail-val">' + escapeHtml(res.reportId || generateReportId()) + "</div></div>" +
      "</div>" +
      '<div class="arc-overview-row">' +
      '<div class="arc-chart-box">' +
      '<svg width="140" height="140" viewBox="0 0 140 140" aria-label="Score Percentage Chart">' +
      '<circle cx="70" cy="70" r="' + radius + '" fill="none" stroke="#e2e8f0" stroke-width="12" />' +
      '<circle cx="70" cy="70" r="' + radius + '" fill="none" stroke="#c59b27" stroke-width="12" stroke-linecap="round" ' +
      'stroke-dasharray="' + circumference.toFixed(2) + '" stroke-dashoffset="' + dashOffset.toFixed(2) + '" ' +
      'transform="rotate(-90 70 70)" />' +
      '<text x="70" y="66" text-anchor="middle" font-size="20" font-weight="800" fill="#0f2952">' + pctNum.toFixed(1) + '%</text>' +
      '<text x="70" y="85" text-anchor="middle" font-size="11" font-weight="700" fill="#c59b27">GRADE ' + escapeHtml(gradeInfo.grade) + "</text>" +
      "</svg>" +
      '<div class="arc-chart-caption">Overall Percentage</div>' +
      "</div>" +
      '<table class="arc-summary-table">' +
      "<thead><tr><th>Assessment Details</th><th>Result</th></tr></thead>" +
      "<tbody>" +
      "<tr><td>Total Questions</td><td>" + res.total + "</td></tr>" +
      "<tr><td>Attempted Questions</td><td>" + attempted + "</td></tr>" +
      '<tr><td>Correct Answers</td><td class="arc-c-green">' + res.correct + "</td></tr>" +
      '<tr><td>Incorrect Answers</td><td class="arc-c-red">' + res.wrong + "</td></tr>" +
      '<tr><td>Skipped Questions</td><td class="arc-c-orange">' + res.skipped + "</td></tr>" +
      "<tr><td>Maximum Marks</td><td>" + res.total + "</td></tr>" +
      "<tr><td>Marks Obtained</td><td>" + res.correct + "</td></tr>" +
      "<tr><td>Percentage</td><td>" + pctStr + "</td></tr>" +
      "<tr><td>Answer Accuracy</td><td>" + accuracyStr + "</td></tr>" +
      "<tr><td>Grade</td><td>" + escapeHtml(gradeInfo.grade) + "</td></tr>" +
      "<tr><td>Performance</td><td>" + escapeHtml(gradeInfo.performance) + "</td></tr>" +
      "</tbody>" +
      "</table>" +
      "</div>" +
      '<div class="arc-progress-wrap">' +
      '<div class="arc-progress-top"><span>Score Progress Bar</span><span>' + pctStr + " (" + res.correct + " / " + res.total + ")</span></div>" +
      '<div class="arc-progress-track"><div class="arc-progress-fill" style="width:' + Math.min(100, Math.max(0, pctNum)) + '%"></div></div>' +
      "</div>" +
      '<div class="arc-section-heading">Recommended Grading System</div>' +
      '<div class="arc-grading-grid">' +
      '<div class="arc-grade-pill">90–100%: A+ (Outstanding)</div>' +
      '<div class="arc-grade-pill">80–&lt;90%: A (Very Good)</div>' +
      '<div class="arc-grade-pill">70–&lt;80%: B+ (Good)</div>' +
      '<div class="arc-grade-pill">60–&lt;70%: B (Satisfactory)</div>' +
      '<div class="arc-grade-pill">50–&lt;60%: C (Average)</div>' +
      '<div class="arc-grade-pill">Below 50%: D (Needs Improvement)</div>' +
      "</div>" +
      '<div class="arc-remarks-box">' +
      "<strong>Performance Remarks:</strong> " + escapeHtml(gradeInfo.remark) +
      "</div>" +
      '<div class="arc-credit-line">Assessment Designed &amp; Developed by Tejas Shroff</div>' +
      '<div class="arc-footer">' +
      "<span>Report ID: " + escapeHtml(res.reportId || generateReportId()) + "</span>" +
      "<span>Automatically Generated Assessment Report</span>" +
      "</div>" +
      "</div>"
    );
  }

  function renderPrintReport(res) {
    printReportEl.innerHTML = buildReportBodyHtml(res);
  }

  function handleDownloadPdf() {
    if (!lastResult) return;
    renderPrintReport(lastResult);
    window.print();
  }

  function handleDownloadHtml() {
    if (!lastResult) return;
    const bodyHtml = buildReportBodyHtml(lastResult);
    const safeName = (lastResult.name || "Student").replace(/[^a-zA-Z0-9_-]+/g, "_").replace(/^_+|_+$/g, "") || "Student";
    const fileName = "Math_Test_Result_" + safeName + ".html";
    const faviconDataUri = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%230f2952'/%3E%3Crect x='4' y='4' width='56' height='56' rx='11' fill='none' stroke='%23c59b27' stroke-width='2.5'/%3E%3Ctext x='32' y='45' text-anchor='middle' font-family='Georgia,serif' font-size='40' font-weight='bold' fill='%23d4af37'%3E%CF%80%3C/text%3E%3C/svg%3E";
    const fullDoc =
      "<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n" +
      "<meta charset=\"UTF-8\" />\n" +
      "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\" />\n" +
      "<title>Mathematics Assessment Report Card — " + escapeHtml(lastResult.name) + "</title>\n" +
      "<link rel=\"icon\" type=\"image/svg+xml\" href=\"" + faviconDataUri + "\" />\n" +
      "<style>\n" +
      "@page{size:A4 portrait;margin:12mm;}\n" +
      "*{box-sizing:border-box;print-color-adjust:exact;-webkit-print-color-adjust:exact;}\n" +
      "body{font-family:'Segoe UI',system-ui,-apple-system,Roboto,Arial,sans-serif;color:#0f2952;background:#f1f5f9;margin:0;padding:24px;line-height:1.45;}\n" +
      ".report-wrap{max-width:840px;margin:0 auto;background:#fff;}\n" +
      ".arc-frame{border:3px solid #0f2952;outline:2px solid #c59b27;outline-offset:-7px;padding:18px 20px;background:#fff;}\n" +
      ".arc-header{background:linear-gradient(135deg,#0f2952 0%,#1e3a8a 100%);color:#fff;text-align:center;padding:14px 16px;border-bottom:3px solid #c59b27;margin-bottom:14px;}\n" +
      ".arc-title{margin:0;font-size:20px;font-weight:800;letter-spacing:.05em;color:#fff;}\n" +
      ".arc-subtitle{margin:4px 0 0;font-size:12px;font-weight:700;letter-spacing:.08em;color:#f3d27a;}\n" +
      ".arc-student-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;background:#f8fafc;border:1px solid #cbd5e1;border-left:4px solid #c59b27;padding:10px 12px;margin-bottom:14px;}\n" +
      ".arc-detail-lbl{font-size:10px;font-weight:700;text-transform:uppercase;color:#475569;}\n" +
      ".arc-detail-val{font-size:13px;font-weight:800;color:#0f2952;margin-top:2px;}\n" +
      ".arc-overview-row{display:grid;grid-template-columns:190px 1fr;gap:16px;align-items:center;margin-bottom:14px;}\n" +
      ".arc-chart-box{border:1.5px solid #c59b27;background:#f8fafc;border-radius:10px;padding:14px 10px;text-align:center;}\n" +
      ".arc-chart-caption{font-size:11px;font-weight:800;text-transform:uppercase;color:#0f2952;margin-top:6px;letter-spacing:.04em;}\n" +
      ".arc-summary-table{width:100%;border-collapse:collapse;font-size:12px;}\n" +
      ".arc-summary-table th,.arc-summary-table td{border:1px solid #cbd5e1;padding:6px 10px;text-align:left;}\n" +
      ".arc-summary-table th{background:#0f2952;color:#fff;font-weight:700;}\n" +
      ".arc-summary-table td:last-child{font-weight:700;text-align:right;}\n" +
      ".arc-progress-wrap{margin:12px 0 16px;padding:10px 12px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:6px;}\n" +
      ".arc-progress-top{display:flex;justify-content:space-between;font-size:12px;font-weight:800;color:#0f2952;margin-bottom:6px;}\n" +
      ".arc-progress-track{width:100%;height:12px;background:#e2e8f0;border-radius:999px;overflow:hidden;border:1px solid #cbd5e1;}\n" +
      ".arc-progress-fill{height:100%;background:linear-gradient(90deg,#0f2952 0%,#c59b27 100%);}\n" +
      ".arc-section-heading{font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:.05em;color:#0f2952;border-bottom:2px solid #c59b27;padding-bottom:4px;margin:12px 0 8px;}\n" +
      ".arc-grading-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px;font-size:11.5px;margin-bottom:14px;}\n" +
      ".arc-grade-pill{border:1px solid #cbd5e1;background:#f8fafc;border-radius:6px;padding:6px 10px;color:#0f2952;font-weight:700;}\n" +
      ".arc-c-green{color:#15803d;font-weight:800;}\n" +
      ".arc-c-red{color:#b91c1c;font-weight:800;}\n" +
      ".arc-c-orange{color:#c2410c;font-weight:800;}\n" +
      ".arc-remarks-box{margin-top:12px;padding:10px 12px;background:#fffbeb;border:1px solid #d4af37;border-left:4px solid #0f2952;font-size:12px;color:#0f2952;break-inside:avoid;}\n" +
      ".arc-credit-line{text-align:center;margin-top:14px;font-size:12.5px;font-weight:800;color:#0f2952;letter-spacing:.03em;}\n" +
      ".arc-footer{margin-top:12px;padding-top:10px;border-top:1.5px solid #0f2952;display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;font-size:11px;font-weight:700;color:#475569;break-inside:avoid;}\n" +
      "@media(max-width:640px){.arc-overview-row{grid-template-columns:1fr;}}\n" +
      "@media print{body{background:#fff;padding:0;font-size:9.5pt;}.report-wrap{max-width:100%;}.arc-overview-row{grid-template-columns:185px 1fr;}}\n" +
      "</style>\n</head>\n<body>\n<div class=\"report-wrap\">\n" +
      bodyHtml +
      "\n</div>\n</body>\n</html>";

    const blob = new Blob([fullDoc], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
