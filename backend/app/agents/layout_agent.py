"""
layout_agent.py — pure Python grid layout calculator.
No AI needed. Returns CSS Grid template areas + sizes.
"""


def get_layout(num_charts: int) -> dict:
    if num_charts == 3:
        return {
            "template": '"a a" "b c"',
            "columns": "repeat(2, 1fr)",
            "sizes": ["full", "half", "half"],
            "areas": ["a", "b", "c"],
        }
    elif num_charts == 4:
        return {
            "template": '"a b" "c d"',
            "columns": "repeat(2, 1fr)",
            "sizes": ["half", "half", "half", "half"],
            "areas": ["a", "b", "c", "d"],
        }
    elif num_charts == 5:
        return {
            "template": '"a a b" "c d e"',
            "columns": "repeat(3, 1fr)",
            "sizes": ["twothird", "third", "third", "third", "third"],
            "areas": ["a", "b", "c", "d", "e"],
        }
    elif num_charts == 6:
        return {
            "template": '"a b c" "d e f"',
            "columns": "repeat(3, 1fr)",
            "sizes": ["third", "third", "third", "third", "third", "third"],
            "areas": ["a", "b", "c", "d", "e", "f"],
        }
    elif num_charts == 7:
        return {
            "template": '"a a a" "b c d" "e f g"',
            "columns": "repeat(3, 1fr)",
            "sizes": ["full", "third", "third", "third", "third", "third", "third"],
            "areas": ["a", "b", "c", "d", "e", "f", "g"],
        }
    elif num_charts == 8:
        return {
            "template": '"a a b" "c d e" "f g h"',
            "columns": "repeat(3, 1fr)",
            "sizes": ["twothird", "third", "third", "third", "third", "third", "third", "third"],
            "areas": ["a", "b", "c", "d", "e", "f", "g", "h"],
        }
    elif num_charts == 9:
        return {
            "template": '"a b c" "d e f" "g h i"',
            "columns": "repeat(3, 1fr)",
            "sizes": ["third"] * 9,
            "areas": ["a", "b", "c", "d", "e", "f", "g", "h", "i"],
        }
    else:  # 10+
        areas_row1 = ["a", "a", "b"]
        rows = ['"a a b"']
        letters = "cdefghijklmnop"
        remaining = num_charts - 3
        idx = 0
        while remaining > 0:
            row_count = min(3, remaining)
            row_letters = [letters[idx + i] for i in range(row_count)]
            while len(row_letters) < 3:
                row_letters.append(".")
            rows.append('"' + " ".join(row_letters) + '"')
            idx += row_count
            remaining -= row_count

        all_areas = ["a", "b"] + list(letters[: num_charts - 3])
        sizes = ["twothird", "third"] + ["third"] * (num_charts - 3)

        return {
            "template": " ".join(rows),
            "columns": "repeat(3, 1fr)",
            "sizes": sizes,
            "areas": all_areas,
        }
