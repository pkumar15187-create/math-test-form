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
    enabled: false,
    botToken: "",
    chatId: ""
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
    name: "",
    phone: "",
    studentClass: ""
  };

  // Map of questionId -> selected option ("A" | "B" | "C" | "D")
  const userAnswers = {};
  let lastResult = null;
  let fixModeActive = false;

  // DOM Elements
  const studentModal = document.getElementById("student-modal");
  const studentForm = document.getElementById("student-form");
  const studentNameInput = document.getElementById("student-name");
  const studentPhoneInput = document.getElementById("student-phone");
  const studentClassInput = document.getElementById("student-class");
  const nameError = document.getElementById("name-error");

  const mainContent = document.getElementById("main-content");
  const studentBadge = document.getElementById("student-badge");
  const headerStudentName = document.getElementById("header-student-name");
  const headerStudentClass = document.getElementById("header-student-class");
  const answeredCountEl = document.getElementById("answered-count");
  const totalCountEl = document.getElementById("total-count");
  const progressFill = document.getElementById("progress-fill");

  const questionsContainer = document.getElementById("questions-container");
  const fixModeBanner = document.getElementById("fix-mode-banner");
  const showAllBtn = document.getElementById("show-all-btn");

  const checkResultBtn = document.getElementById("check-result-btn");
  const resetQuizBtn = document.getElementById("reset-quiz-btn");
  const resultCard = document.getElementById("result-card");
  const resultStudentHeading = document.getElementById("result-student-heading");
  const resultStudentMeta = document.getElementById("result-student-meta");
  const resultCorrectPct = document.getElementById("result-correct-pct");
  const statCorrect = document.getElementById("stat-correct");
  const statWrong = document.getElementById("stat-wrong");
  const statSkipped = document.getElementById("stat-skipped");
  const statCorrectPct = document.getElementById("stat-correct-pct");
  const statWrongPct = document.getElementById("stat-wrong-pct");
  const statSkippedPct = document.getElementById("stat-skipped-pct");
  const notifyStatus = document.getElementById("notify-status");
  const fixWrongBtn = document.getElementById("fix-wrong-btn");
  const whatsappShareBtn = document.getElementById("whatsapp-share-btn");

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
    bindEvents();
    studentNameInput.focus();
  }

  function bindEvents() {
    studentForm.addEventListener("submit", handleStudentSubmit);
    checkResultBtn.addEventListener("click", handleCheckResult);
    resetQuizBtn.addEventListener("click", handleResetQuiz);
    fixWrongBtn.addEventListener("click", enterFixMode);
    showAllBtn.addEventListener("click", exitFixMode);

    viewAnswerSheetBtn.addEventListener("click", openPasswordModal);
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

  function handleStudentSubmit(e) {
    e.preventDefault();
    const rawName = studentNameInput.value.trim();
    if (!rawName) {
      nameError.textContent = "Please enter your name to continue.";
      studentNameInput.focus();
      return;
    }

    nameError.textContent = "";
    studentInfo.name = rawName;
    studentInfo.phone = studentPhoneInput.value.trim();
    studentInfo.studentClass = studentClassInput.value.trim();

    headerStudentName.textContent = studentInfo.name;
    if (studentInfo.studentClass) {
      headerStudentClass.textContent = studentInfo.studentClass;
      headerStudentClass.classList.remove("hidden");
    } else {
      headerStudentClass.classList.add("hidden");
    }

    studentBadge.classList.remove("hidden");
    studentModal.classList.add("hidden");
    mainContent.classList.remove("locked");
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
  }

  function updateProgress() {
    const total = getQuestions().length;
    const answered = Object.keys(userAnswers).length;
    answeredCountEl.textContent = String(answered);
    const pct = total > 0 ? Math.round((answered / total) * 100) : 0;
    progressFill.style.width = pct + "%";
  }

  function handleCheckResult() {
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
      phone: studentInfo.phone || "",
      studentClass: studentInfo.studentClass || "",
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
    triggerAutoNotifications(lastResult);
    resultCard.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function renderResultCard(res) {
    resultStudentHeading.textContent = "Result for " + res.name;
    const metaParts = ["Class IX • Mathematics (Ganita Manjari - Part 1)"];
    if (res.studentClass) metaParts.push("Class: " + res.studentClass);
    if (res.phone) metaParts.push("Phone: " + res.phone);
    resultStudentMeta.textContent = metaParts.join("  |  ");

    resultCorrectPct.textContent = res.correctPct + "%";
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
    const lines = [
      "Class IX Mathematics Test Result (Created by Tejas Shroff)",
      "Student Name: " + res.name
    ];
    if (res.studentClass) lines.push("Class: " + res.studentClass);
    if (res.phone) lines.push("Phone: " + res.phone);
    lines.push(
      "Total Questions: " + res.total,
      "Correct: " + res.correct + " (" + res.correctPct + "%)",
      "Wrong: " + res.wrong + " (" + res.wrongPct + "%)",
      "Skipped: " + res.skipped + " (" + res.skippedPct + "%)"
    );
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
            phone: res.phone || "N/A",
            class: res.studentClass || "N/A",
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
    updateProgress();
    window.scrollTo({ top: 0, behavior: "smooth" });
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

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
