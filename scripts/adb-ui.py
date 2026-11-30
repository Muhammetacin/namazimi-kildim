#!/usr/bin/env python3
"""Small uiautomator helper for the Android smoke test.

  adb-ui.py tap LABEL       tap the node whose text or content-desc is LABEL
  adb-ui.py wait LABEL      wait until a node with LABEL is on screen
  adb-ui.py has TEXT        exit 0 when TEXT occurs anywhere in the dump

Matching is exact on text/content-desc for tap and wait; a trailing "*"
matches a prefix. When the node is not
visible the screen is scrolled up to four times. Only labels are printed,
never other screen content.
"""
import re
import subprocess
import sys
import time
import xml.etree.ElementTree as ET


def adb(*args: str) -> str:
    return subprocess.run(["adb", *args], check=True, capture_output=True, text=True).stdout


def dump() -> ET.Element:
    adb("shell", "uiautomator", "dump", "/sdcard/ui.xml")
    return ET.fromstring(adb("exec-out", "cat", "/sdcard/ui.xml"))


def matches(value: str | None, label: str) -> bool:
    # "Gent, Belçika*" matches any label that starts with "Gent, Belçika".
    if value is None:
        return False
    return value.startswith(label[:-1]) if label.endswith("*") else value == label


def find(root: ET.Element, label: str):
    for node in root.iter("node"):
        if matches(node.get("text"), label) or matches(node.get("content-desc"), label):
            match = re.match(r"\[(\d+),(\d+)\]\[(\d+),(\d+)\]", node.get("bounds", ""))
            if match:
                x1, y1, x2, y2 = map(int, match.groups())
                if x2 > x1 and y2 > y1:
                    return (x1 + x2) // 2, (y1 + y2) // 2
    return None


def size() -> tuple[int, int]:
    w, h = re.search(r"(\d+)x(\d+)", adb("shell", "wm", "size")).groups()
    return int(w), int(h)


def locate(label: str, attempts: int = 14, tap: bool = True):
    width, height = size()
    for attempt in range(attempts):
        point = find(dump(), label)
        # A tap needs the node clear of the system navigation bar at the
        # bottom edge; a check only needs it. Screens fit without scrolling
        # (2026-11-30), so primary buttons sit low on the screen.
        if point and (not tap or point[1] < height * 0.95):
            if not tap:
                return point
            # Tap only on a settled layout (keyboard or scroll animations).
            time.sleep(0.8)
            if find(dump(), label) == point:
                return point
            continue
        # The target may be below the fold (scroll down a few times) or above
        # it, when an earlier step scrolled past (then scroll back up).
        if 3 <= attempt < 8:
            adb("shell", "input", "swipe", str(width // 2), str(int(height * 0.75)),
                str(width // 2), str(int(height * 0.35)), "400")
        elif 8 <= attempt < 13:
            adb("shell", "input", "swipe", str(width // 2), str(int(height * 0.35)),
                str(width // 2), str(int(height * 0.75)), "400")
        time.sleep(1.5)
    # Show similar labels (same first word) to explain the miss.
    first = label.rstrip("*").split()[0]
    similar = sorted(
        {v for n in dump().iter("node") for v in (n.get("text"), n.get("content-desc")) if v and first in v}
    )
    shown = [v for n in dump().iter("node") for v in (n.get("text"), n.get("content-desc")) if v][:20]
    sys.exit(f"UI label not found: {label}; similar on screen: {similar}; on screen: {shown}")


command, label = sys.argv[1], sys.argv[2]
if command == "tap":
    x, y = locate(label)
    adb("shell", "input", "tap", str(x), str(y))
    time.sleep(1.5)
    print(f"tapped: {label}")
elif command == "wait":
    locate(label, tap=False)
    print(f"found: {label}")
elif command == "has":
    text = ET.tostring(dump(), encoding="unicode")
    sys.exit(0 if label in text else 1)
else:
    sys.exit(f"unknown command {command}")
