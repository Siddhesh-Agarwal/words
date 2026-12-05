"""Anagram chain search over SCOWL signature groups.

A chain is five rounds of letter multisets, 4..8 letters, where each
round's letters are the previous round's letters plus exactly one new
letter. Every round must have 1..6 dictionary anagrams and none of the
answers may be taboo. The owner dropped the spec's "common word per
round" filter (2026-12-05): only the answer-count and taboo filters
apply. Enumeration is deterministic (sorted starts, letters a..z, one
chain per start signature — the first in extension order), and the
emitted schedule is a seeded shuffle so regeneration is byte-identical.
"""

from collections import Counter
from collections.abc import Mapping
from string import ascii_lowercase

from words_data.lib.seed import shuffled

DICTIONARY_MAX_SIZE = 80
MIN_ANSWERS = 1
MAX_ANSWERS = 6
ROUND_LENGTHS = (4, 5, 6, 7, 8)
CHAIN_COUNT = 1000
CHAIN_SEED = "words:v1:chain:chains"


def signature(word: str) -> str:
    return "".join(sorted(word))


def added_letter(previous: str, current: str) -> str | None:
    """Return the one letter `current` holds beyond `previous`, else None.

    Uses multiset counting, so duplicate letters behave correctly:
    added_letter("opst", "opstt") == "t".
    """
    if len(current) != len(previous) + 1:
        return None
    extra = Counter(current) - Counter(previous)
    if sum(extra.values()) != 1:
        return None
    return next(iter(extra))


def _groups(pool: Mapping[str, int]) -> dict[str, list[tuple[str, int]]]:
    """Group dictionary words by signature, keeping each word's size."""
    groups: dict[str, list[tuple[str, int]]] = {}
    for word, size in pool.items():
        if size <= DICTIONARY_MAX_SIZE:
            groups.setdefault(signature(word), []).append((word, size))
    return groups


def _round(entries: list[tuple[str, int]], taboo: set[str]) -> dict | None:
    """Build one round dict, or None if the signature is not viable."""
    if not MIN_ANSWERS <= len(entries) <= MAX_ANSWERS:
        return None
    answers = sorted(word for word, _ in entries)
    if any(word in taboo for word in answers):
        return None
    return {"letters": signature(answers[0]), "answers": answers}


def build_chains(
    pools: Mapping[int, Mapping[str, int]],
    taboo: set[str],
    *,
    chain_count: int = CHAIN_COUNT,
) -> list[dict]:
    """Find anagram chains and return `chain_count` seeded-shuffled ones.

    Raises ValueError when fewer viable chains exist than requested.
    """
    by_length = {length: _groups(pools.get(length, {})) for length in ROUND_LENGTHS}

    def viable(sig: str, length: int) -> dict | None:
        return _round(by_length[length].get(sig, []), taboo)

    def extend(sig: str, path: tuple[str, ...]) -> list[tuple[str, ...]]:
        if len(path) == len(ROUND_LENGTHS):
            return [path]
        next_length = ROUND_LENGTHS[len(path)]
        paths: list[tuple[str, ...]] = []
        for letter in ascii_lowercase:
            candidate = "".join(sorted(sig + letter))
            if viable(candidate, next_length) is None:
                continue
            paths.extend(extend(candidate, path + (candidate,)))
        return paths

    paths: list[tuple[str, ...]] = []
    for start in sorted(by_length[ROUND_LENGTHS[0]]):
        if viable(start, ROUND_LENGTHS[0]) is None:
            continue
        # One chain per start signature: the first complete path in
        # extension order (letters a..z), per the spec's dedupe rule.
        found = extend(start, (start,))
        if found:
            paths.append(found[0])

    if len(paths) < chain_count:
        raise ValueError(f"found only {len(paths)} chains; need {chain_count}")

    chosen = shuffled(paths, CHAIN_SEED)[:chain_count]
    return [
        {
            "rounds": [
                viable(sig, ROUND_LENGTHS[index])
                for index, sig in enumerate(path)
            ]
        }
        for path in chosen
    ]
