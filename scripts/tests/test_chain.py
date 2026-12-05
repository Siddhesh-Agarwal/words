import unittest

from words_data.lib.chain import added_letter, build_chains, signature

# One viable chain: aert -> aerst -> aderst -> adeorst -> adegorst.
# Noise words (tone/stone/tonsil) are obscure and unreachable from a common start.
CHAIN_POOLS = {
    4: {"rate": 10, "tare": 10, "tear": 10, "tone": 60},
    5: {"stare": 10, "tears": 10, "rates": 10, "stone": 60},
    6: {"stared": 10, "trades": 10, "tonsil": 60},
    7: {"roasted": 10},
    8: {"dogrates": 10},
}

# Two viable chains sharing nothing: aert -> ... and enot -> enost -> enorst
# -> enorstu -> cenorstu.
TWO_CHAIN_POOLS = {
    4: {"rate": 10, "tare": 10, "tear": 10, "note": 10, "tone": 10},
    5: {
        "stare": 10,
        "tears": 10,
        "rates": 10,
        "notes": 10,
        "tones": 10,
        "stone": 60,
    },
    6: {
        "stared": 10,
        "trades": 10,
        "stoner": 10,
        "tensor": 10,
        "toners": 10,
        "tonsil": 60,
    },
    7: {"roasted": 10, "snouter": 10},
    8: {"dogrates": 10, "counters": 10},
}

# One start signature with two complete chains: adding "s" (stare...) or
# "w" (water...) to aert. Only one chain may be emitted per start.
TWO_BRANCH_POOLS = {
    4: {"rate": 10, "tare": 10, "tear": 10},
    5: {"stare": 10, "tears": 10, "rates": 10, "water": 10},
    6: {"stared": 10, "trades": 10, "tweard": 10},
    7: {"roasted": 10, "towared": 10},
    8: {"dogrates": 10, "godwater": 10},
}


class SignatureTests(unittest.TestCase):
    def test_signature_sorts_letters(self):
        self.assertEqual(signature("tear"), "aert")


class AddedLetterTests(unittest.TestCase):
    def test_reports_the_single_added_letter(self):
        self.assertEqual(added_letter("aert", "aerst"), "s")
        self.assertEqual(added_letter("opst", "opstz"), "z")

    def test_counts_duplicate_letters(self):
        self.assertEqual(added_letter("opst", "opstt"), "t")

    def test_rejects_other_shapes(self):
        self.assertIsNone(added_letter("opst", "opst"))  # same length
        self.assertIsNone(added_letter("opst", "opsz"))  # swap, not addition
        self.assertIsNone(added_letter("opst", "opstuw"))  # two added


class BuildChainsTests(unittest.TestCase):
    def test_finds_a_viable_chain(self):
        chains = build_chains(CHAIN_POOLS, set(), chain_count=1)

        self.assertEqual(len(chains), 1)
        rounds = chains[0]["rounds"]
        self.assertEqual(
            [round["letters"] for round in rounds],
            ["aert", "aerst", "aderst", "adeorst", "adegorst"],
        )
        self.assertEqual(rounds[0]["answers"], ["rate", "tare", "tear"])
        self.assertEqual(rounds[3]["answers"], ["roasted"])
        self.assertEqual(rounds[4]["answers"], ["dogrates"])
        self.assertEqual(set(rounds[0]), {"letters", "answers"})

    def test_drops_a_round_with_more_than_six_answers(self):
        pools = {
            4: dict(CHAIN_POOLS[4]),
            5: {
                **CHAIN_POOLS[5],
                "aster": 10,
                "resat": 10,
                "taser": 10,
                "teras": 10,
            },
            6: dict(CHAIN_POOLS[6]),
            7: dict(CHAIN_POOLS[7]),
            8: dict(CHAIN_POOLS[8]),
        }
        with self.assertRaises(ValueError):
            build_chains(pools, set(), chain_count=1)

    def test_drops_a_chain_with_any_taboo_answer(self):
        with self.assertRaises(ValueError):
            build_chains(CHAIN_POOLS, {"stare"}, chain_count=1)

    def test_keeps_one_chain_per_start_signature(self):
        # Two complete chains exist, but both start at aert.
        with self.assertRaises(ValueError):
            build_chains(TWO_BRANCH_POOLS, set(), chain_count=2)

    def test_keeps_the_first_extension_order_per_start(self):
        chains = build_chains(TWO_BRANCH_POOLS, set(), chain_count=1)
        self.assertEqual(len(chains), 1)
        self.assertEqual(
            [round["letters"] for round in chains[0]["rounds"]],
            ["aert", "aerst", "aderst", "adeorst", "adegorst"],
        )

    def test_keeps_chains_from_distinct_start_signatures(self):
        chains = build_chains(TWO_CHAIN_POOLS, set(), chain_count=2)

        self.assertEqual(len(chains), 2)
        starts = sorted(chain["rounds"][0]["letters"] for chain in chains)
        self.assertEqual(starts, ["aert", "enot"])

    def test_caps_output_at_chain_count(self):
        chains = build_chains(TWO_CHAIN_POOLS, set(), chain_count=1)
        self.assertEqual(len(chains), 1)

    def test_raises_when_fewer_chains_exist_than_requested(self):
        with self.assertRaises(ValueError):
            build_chains(CHAIN_POOLS, set(), chain_count=2)

    def test_is_deterministic(self):
        first = build_chains(TWO_CHAIN_POOLS, set(), chain_count=2)
        second = build_chains(TWO_CHAIN_POOLS, set(), chain_count=2)
        self.assertEqual(first, second)


if __name__ == "__main__":
    unittest.main()
