"""Local patch generation — no external AI dependencies.

This module provides the interface for patch generation.
All generation is done locally via mock_llm_fix in patcher.py.
"""

from __future__ import annotations

from typing import List


def generate_nvidia_patch(failure_text: str, code_context: str = "") -> str:
    """Local-only stub: returns empty string (no patch generated).
    
    In the original implementation this called NVIDIA's Nemotron model.
    This version always returns empty, forcing the local fallback in patcher.py.
    """
    return ""


def generate_nvidia_patches(failure_text: str, code_context: str = "", count: int = 3) -> List[str]:
    """Local-only stub: returns empty list."""
    return []


# Backwards-compat constants (unused)
DEFAULT_BASE_URL = ""
DEFAULT_MODEL = ""
DEFAULT_TIMEOUT = 120.0
MAX_TOKENS = 16384