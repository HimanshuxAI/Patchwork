const form = document.querySelector("#run-form");
const repoInput = document.querySelector("#repo-path");
const runButton = document.querySelector("#run-button");
const buttonLabel = document.querySelector(".button-label");
const buttonHint = document.querySelector(".button-hint");
const status = document.querySelector("#run-status");
const output = document.querySelector("#run-output");
const outputPanel = document.querySelector("#output-panel");
const copyButton = document.querySelector("#copy-output");
const timerEl = document.querySelector("#run-timer");
const targetEl = document.querySelector("#run-target");
const recentRow = document.querySelector("#recent-row");
const recentList = document.querySelector("#recent-list");

const RECENT_KEY = "patchwork.recentRepos";
const MAX_RECENT = 4;
let elapsedTimer = null;
let startedAt = 0;
let copyTimer = null;

function isMac() {
  return /Mac|iPhone|iPad|iPod/i.test(navigator.platform || "");
}

if (buttonHint) {
  buttonHint.textContent = isMac() ? "⌘ ↵" : "Ctrl ↵";
}

function classifyLine(line) {
  const text = line.trim();
  if (!text) return "";
  if (text.startsWith("$ ") || text.startsWith("patchwork ")) return "log-prompt";
  if (/SUCCESS\b/.test(text) || /^\d+ passed\b/.test(text)) return "log-success";
  if (/^FAILED\b|^ERROR\b|Traceback/.test(text)) return "log-error";
  if (/^STOPPED\b/.test(text)) return "log-warn";
  if (text.startsWith("+++") || text.startsWith("---")) return "log-dim";
  if (text.startsWith("diff --git") || text.startsWith("index ") || text.startsWith("@@")) {
    return "log-hunk";
  }
  if (text.startsWith("+")) return "log-add";
  if (text.startsWith("-")) return "log-del";
  if (/^\[patchwork\] (PHASE|LEARNING|GENERALIZATION|METRICS)/.test(text)) return "log-phase";
  if (/^\[patchwork\] (Resetting|Fix attempt)/.test(text)) return "log-dim";
  return "";
}

function paintOutput(message) {
  output.replaceChildren();
  const lines = message.split("\n");
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const span = document.createElement("span");
    span.className = `log-line ${classifyLine(line)}`.trim();
    span.textContent = line;
    output.append(span);
    if (index < lines.length - 1) {
      output.append(document.createTextNode("\n"));
    }
  }
}

function showResult(state, label, message, colorize = false) {
  status.dataset.state = state;
  status.textContent = label;
  output.textContent = message;
  output.classList.toggle("is-placeholder", state === "idle" || state === "running");
  copyButton.disabled = state === "idle" || state === "running" || !message;
  if (colorize) {
    paintOutput(message);
  } else {
    output.scrollTop = 0;
  }
}

function startTimer() {
  startedAt = performance.now();
  timerEl.hidden = false;
  timerEl.textContent = "0.0s";
  window.clearInterval(elapsedTimer);
  elapsedTimer = window.setInterval(() => {
    timerEl.textContent = `${((performance.now() - startedAt) / 1000).toFixed(1)}s`;
  }, 100);
}

function stopTimer() {
  window.clearInterval(elapsedTimer);
  elapsedTimer = null;
  if (startedAt) {
    timerEl.textContent = `${((performance.now() - startedAt) / 1000).toFixed(1)}s`;
  }
}

function readRecent() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(RECENT_KEY) || "[]");
    return Array.isArray(parsed)
      ? parsed.filter((item) => typeof item === "string" && item.trim()).slice(0, MAX_RECENT)
      : [];
  } catch (error) {
    return [];
  }
}

function rememberRepo(repo) {
  const recent = [repo, ...readRecent().filter((item) => item !== repo)].slice(0, MAX_RECENT);
  try {
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(recent));
  } catch (error) {
    // Storage can be unavailable; recent chips are optional.
  }
  renderRecent(recent);
}

function renderRecent(recent = readRecent()) {
  recentList.replaceChildren();
  if (!recent.length) {
    recentRow.hidden = true;
    return;
  }
  for (const repo of recent) {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "recent-chip";
    chip.textContent = repo;
    chip.title = repo;
    chip.addEventListener("click", () => {
      repoInput.value = repo;
      repoInput.focus();
    });
    recentList.append(chip);
  }
  recentRow.hidden = false;
}

function resetRunMeta() {
  targetEl.hidden = true;
  targetEl.textContent = "";
  timerEl.hidden = true;
  timerEl.textContent = "0.0s";
}

renderRecent();
const initialRecent = readRecent();
if (initialRecent.length && !repoInput.value) {
  repoInput.value = initialRecent[0];
}

repoInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
    event.preventDefault();
    form.requestSubmit();
  }
});

copyButton.addEventListener("click", async () => {
  const text = output.textContent || "";
  try {
    await navigator.clipboard.writeText(text);
    copyButton.textContent = "Copied";
    window.clearTimeout(copyTimer);
    copyTimer = window.setTimeout(() => {
      copyButton.textContent = "Copy";
    }, 1600);
  } catch (error) {
    copyButton.textContent = "Press ⌘C";
    window.setTimeout(() => {
      copyButton.textContent = "Copy";
    }, 1600);
  }
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const repo = repoInput.value.trim();

  if (!repo) {
    showResult("error", "Repository required", "Enter a local path or HTTPS Git URL.");
    repoInput.focus();
    return;
  }

  runButton.disabled = true;
  repoInput.disabled = true;
  outputPanel.setAttribute("aria-busy", "true");
  if (buttonLabel) {
    buttonLabel.textContent = "Running…";
  }
  resetRunMeta();
  showResult("running", "Running", "Resetting repository and starting pytest…");
  startTimer();

  try {
    const response = await fetch("/api/run", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ repo }),
    });
    let payload = null;
    try {
      payload = await response.json();
    } catch (error) {
      payload = null;
    }

    if (!response.ok) {
      throw new Error((payload && payload.error) || `Request failed with status ${response.status}`);
    }

    stopTimer();
    if (payload.repo) {
      targetEl.textContent = payload.repo;
      targetEl.title = payload.repo;
      targetEl.hidden = false;
    }
    showResult(
      payload.success ? "success" : "stopped",
      payload.success ? "Tests pass" : "Stopped safely",
      payload.output || "Patchwork finished without console output.",
      true,
    );
    rememberRepo(repo);
    output.scrollTop = 0;
  } catch (error) {
    stopTimer();
    showResult("error", "Could not run", error.message || "Unexpected request error.");
  } finally {
    runButton.disabled = false;
    repoInput.disabled = false;
    outputPanel.setAttribute("aria-busy", "false");
    if (buttonLabel) {
      buttonLabel.textContent = "Run Patchwork";
    }
    status.focus();
  }
});
