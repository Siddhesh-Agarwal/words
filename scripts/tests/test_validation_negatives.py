import copy
import json
import shutil
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]

from words_data.lib.words import load_taboo
from words_data.validate_data import validate

DATA = ROOT / "src" / "data"
SOURCE = ROOT / "scripts" / "data" / "source" / "scowl"


def chain_round(letters, answers):
    return {"letters": letters, "answers": answers}


def chain(*rounds):
    return {"rounds": list(rounds)}


# Synthetic but shape-valid chains; answers like "dogrates" are not real
# words, which only adds a constant "no common answer" noise error.
BASE_CHAIN_A = chain(
    chain_round("aert", ["rate", "tare", "tear"]),
    chain_round("aerst", ["rates", "stare", "tears"]),
    chain_round("aderst", ["stared", "trades"]),
    chain_round("adeorst", ["roasted"]),
    chain_round("adegorst", ["dogrates"]),
)
BASE_CHAIN_B = chain(
    chain_round("enot", ["note", "tone"]),
    chain_round("enost", ["notes", "stone", "tones"]),
    chain_round("enorst", ["stoner", "tensor", "toners"]),
    chain_round("enorstu", ["snouter"]),
    chain_round("cenorstu", ["counters"]),
)


class ValidationNegativeTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.data = Path(self.tmp.name) / "data"
        shutil.copytree(DATA, self.data)

    def test_null_wordle_file_is_reported(self):
        (self.data / "wordle-answers.json").write_text("null\n", encoding="utf-8")
        errors = validate(self.data, SOURCE)
        self.assertTrue(any("got null" in error for error in errors), errors)

    def test_apostrophe_in_wordle_answer_is_reported(self):
        path = self.data / "wordle-answers.json"
        answers = json.loads(path.read_text(encoding="utf-8"))
        answers[0] = answers[0][:4] + "'"
        path.write_text(json.dumps(answers, indent=2) + "\n", encoding="utf-8")
        errors = validate(self.data, SOURCE)
        self.assertTrue(any("invalid word" in error for error in errors), errors)

    def test_wrong_ladder_par_is_reported(self):
        path = self.data / "ladder" / "000.json"
        chunk = json.loads(path.read_text(encoding="utf-8"))
        chunk[0]["par"] = 7 if chunk[0]["par"] != 7 else 4
        path.write_text(json.dumps(chunk, separators=(",", ":")) + "\n", encoding="utf-8")
        errors = validate(self.data, SOURCE)
        self.assertTrue(any("BFS distance" in error for error in errors), errors)

    def test_reversed_duplicate_is_reported(self):
        path = self.data / "ladder" / "000.json"
        chunk = json.loads(path.read_text(encoding="utf-8"))
        first = chunk[0]
        chunk[1] = {"start": first["end"], "end": first["start"], "par": first["par"]}
        path.write_text(json.dumps(chunk, separators=(",", ":")) + "\n", encoding="utf-8")
        errors = validate(self.data, SOURCE)
        self.assertTrue(any("duplicate unordered pair" in error for error in errors), errors)

    def test_renamed_chunk_is_reported(self):
        (self.data / "ladder" / "083.json").rename(self.data / "ladder" / "084.json")
        errors = validate(self.data, SOURCE)
        self.assertTrue(any("expected 083.json" in error for error in errors), errors)

    def test_missing_manifest_field_is_reported(self):
        path = self.data / "ladder" / "manifest.json"
        manifest = json.loads(path.read_text(encoding="utf-8"))
        del manifest["dictionary"]
        path.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
        errors = validate(self.data, SOURCE)
        self.assertTrue(any("dictionary should be" in error for error in errors), errors)


class ChainValidationTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.data = Path(self.tmp.name) / "data"
        shutil.copytree(DATA, self.data)
        self.chains = copy.deepcopy([BASE_CHAIN_A, BASE_CHAIN_B])

    def write_chains(self):
        (self.data / "anagram-chains.json").write_text(
            json.dumps(self.chains) + "\n", encoding="utf-8"
        )

    def test_wrong_round_count_is_reported(self):
        self.chains[0]["rounds"] = self.chains[0]["rounds"][:4]
        self.write_chains()
        errors = validate(self.data, SOURCE)
        self.assertTrue(
            any("rounds, expected 5" in error for error in errors), errors
        )

    def test_seven_answers_are_reported(self):
        self.chains[0]["rounds"][1]["answers"] += [
            "aster",
            "resat",
            "taser",
            "teras",
        ]
        self.write_chains()
        errors = validate(self.data, SOURCE)
        self.assertTrue(
            any("answers, expected 1-6" in error for error in errors), errors
        )

    def test_unsorted_letters_are_reported(self):
        self.chains[0]["rounds"][0]["letters"] = "aetr"
        self.write_chains()
        errors = validate(self.data, SOURCE)
        self.assertTrue(any("invalid letters" in error for error in errors), errors)

    def test_answer_signature_mismatch_is_reported(self):
        self.chains[0]["rounds"][0]["answers"] = ["rate", "tare", "traps"]
        self.write_chains()
        errors = validate(self.data, SOURCE)
        self.assertTrue(any("invalid answer" in error for error in errors), errors)

    def test_unsorted_answers_are_reported(self):
        self.chains[0]["rounds"][0]["answers"] = ["tare", "rate", "tear"]
        self.write_chains()
        errors = validate(self.data, SOURCE)
        self.assertTrue(
            any("answers must be sorted" in error for error in errors), errors
        )

    def test_taboo_answer_is_reported(self):
        taboo = load_taboo(SOURCE / "taboo.txt")
        word = next(w for w in sorted(taboo) if len(w) == 4)
        self.chains[0]["rounds"][0] = chain_round("".join(sorted(word)), [word])
        self.write_chains()
        errors = validate(self.data, SOURCE)
        self.assertTrue(any("taboo answer" in error for error in errors), errors)

    def test_missing_added_letter_is_reported(self):
        self.chains[0]["rounds"][1]["letters"] = "aersv"
        self.write_chains()
        errors = validate(self.data, SOURCE)
        self.assertTrue(
            any("must add exactly one letter" in error for error in errors), errors
        )

    def test_duplicate_chain_is_reported(self):
        self.chains[1] = copy.deepcopy(self.chains[0])
        self.write_chains()
        errors = validate(self.data, SOURCE)
        self.assertTrue(any("duplicate chain" in error for error in errors), errors)

    def test_duplicate_start_signature_is_reported(self):
        self.chains[1]["rounds"][0] = copy.deepcopy(self.chains[0]["rounds"][0])
        self.write_chains()
        errors = validate(self.data, SOURCE)
        self.assertTrue(
            any("duplicate start signature" in error for error in errors), errors
        )
