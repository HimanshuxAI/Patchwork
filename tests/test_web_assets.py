from pathlib import Path


WEB_ROOT = Path(__file__).resolve().parents[1] / "web"


def _read(name):
    return (WEB_ROOT / name).read_text(encoding="utf-8")


def test_index_has_semantic_repository_form_and_safety_warning():
    html = _read("index.html")

    assert '<form id="run-form"' in html
    assert '<label for="repo-path"' in html
    assert 'id="repo-path"' in html
    assert 'type="submit"' in html
    assert 'id="run-status"' in html
    assert 'aria-live="polite"' in html
    assert 'id="run-output"' in html
    assert "git reset --hard HEAD" in html
    assert "git clean -fd" in html
    assert "Local path or HTTPS Git URL" in html
    assert "https://github.com/owner/repository" in html


def test_index_references_local_assets_and_capability_notes():
    html = _read("index.html")

    assert 'href="/styles.css"' in html
    assert 'src="/app.js"' in html
    assert "Validated patches" in html
    assert "Five attempts" in html
    assert "Local memory" in html


def test_styles_define_whitish_responsive_accessible_visual_system():
    css = _read("styles.css")

    assert "--canvas: #f6f4ef" in css
    assert "--accent: #a8481f" in css
    assert "--ink:" in css
    assert ":focus-visible" in css
    assert "@media (max-width: 700px)" in css
    assert "@media (prefers-reduced-motion: reduce)" in css
    assert "overflow-wrap: anywhere" in css


def test_client_posts_json_and_renders_server_output_as_text():
    script = _read("app.js")

    assert 'fetch("/api/run"' in script
    assert '"Content-Type": "application/json"' in script
    assert "JSON.stringify({ repo })" in script
    assert "runButton.disabled = true" in script
    assert "runButton.disabled = false" in script
    assert "output.textContent" in script
    assert "innerHTML" not in script
    assert "status.focus()" in script
    assert "Enter a local path or HTTPS Git URL" in script


def test_index_includes_run_progress_copy_and_recent_controls():
    html = _read("index.html")

    assert 'id="recent-row"' in html
    assert 'id="recent-list"' in html
    assert 'id="copy-output"' in html
    assert 'id="run-timer"' in html
    assert 'id="run-target"' in html
    assert 'id="output-panel"' in html
    assert 'id="reset-note"' in html
    assert 'href="/favicon.svg"' in html
    assert 'class="skip-link"' in html
    assert "Recent" in html
    assert "How a run works" in html
    assert "<script src=\"http" not in html
    assert "<link rel=\"stylesheet\" href=\"http" not in html


def test_client_supports_progress_timer_colored_log_and_recent_repos():
    script = _read("app.js")

    assert "startTimer" in script
    assert "stopTimer" in script
    assert "localStorage" in script
    assert "navigator.clipboard.writeText" in script
    assert "requestSubmit" in script
    assert 'setAttribute("aria-busy"' in script
    assert "paintOutput" in script
    assert "createElement(\"span\")" in script
    assert "innerHTML" not in script


def test_styles_cover_terminal_log_states_and_recent_chips():
    css = _read("styles.css")

    assert ".terminal {" in css
    assert '[data-state="running"]' in css
    assert ".log-success" in css
    assert ".log-error" in css
    assert ".log-add" in css
    assert ".log-del" in css
    assert ".recent-chip" in css
    assert ".skip-link" in css
    assert "@keyframes spin" in css
