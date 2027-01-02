import subprocess

import pytest


@pytest.fixture(autouse=True)
def memory_path(tmp_path, monkeypatch):
    path = tmp_path / "patchwork-memory.json"
    monkeypatch.setenv("PATCHWORK_MEMORY_PATH", str(path))
    monkeypatch.setenv(
        "PATCHWORK_POLICY_HISTORY_PATH",
        str(tmp_path / "policy_history.jsonl"),
    )
    monkeypatch.setenv(
        "PATCHWORK_POLICY_STATE_PATH",
        str(tmp_path / "policy_state.json"),
    )
    monkeypatch.setenv(
        "PATCHWORK_PHASE9_MEMORY_DIR",
        str(tmp_path / "phase9"),
    )
    return path


@pytest.fixture
def git_repo(tmp_path):
    repo = tmp_path / "repo"
    repo.mkdir()
    subprocess.run(["git", "init", "-q", str(repo)], check=True)
    subprocess.run(
        ["git", "-C", str(repo), "config", "user.email", "tests@example.com"],
        check=True,
    )
    subprocess.run(
        ["git", "-C", str(repo), "config", "user.name", "Patchwork Tests"],
        check=True,
    )
    (repo / "tracked.txt").write_text("original\n", encoding="utf-8")
    (repo / "module.py").write_text("VALUE = 'original'\n", encoding="utf-8")
    subprocess.run(
        ["git", "-C", str(repo), "add", "tracked.txt", "module.py"], check=True
    )
    subprocess.run(["git", "-C", str(repo), "commit", "-qm", "initial"], check=True)
    return repo
