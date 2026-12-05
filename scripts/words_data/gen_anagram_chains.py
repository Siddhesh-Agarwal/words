from pathlib import Path

from words_data.lib.chain import ROUND_LENGTHS, build_chains
from words_data.lib.jsonio import dumps
from words_data.lib.words import load_pool, load_taboo


def build(source_dir: Path, *, minify: bool = False) -> dict[Path, str]:
    pools = {
        length: load_pool(source_dir / f"words-{length}.tsv", length)
        for length in ROUND_LENGTHS
    }
    taboo = load_taboo(source_dir / "taboo.txt")
    chains = build_chains(pools, taboo)
    return {Path("anagram-chains.json"): dumps(chains, compact=minify)}
