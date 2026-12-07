#!/usr/bin/env python3
"""Build the evidence bundles behind the plates in src/data/evidence/*.json.

Standard library only. Re-run when the raw data changes:

  python3 scripts/build_evidence.py \
      --ian-dir <folder with primock57_all.stage1.xlsx, primock57_all.stage2.xlsx,
                 betrac2026_dev.stage1.xlsx, betrac2026_dev.stage2.xlsx> \
      --scotus-dir <aicr-asr-research>/outputs/site-data/results/scotus_test20_all

The xlsx files come from upstream VinathaViswanathan/aicr-asr-research, branch ian/pipeline-v3,
path outputs/results/<dataset>/stage{1,2}.xlsx (`git show upstream/ian/pipeline-v3:<path>`).
The SCOTUS folder is the reviewed site-data copy in our fork (not tracked in git; hashes are
recorded in each bundle so a reader can check they hold the same bytes).

Nothing is estimated here: every number is a value read from a source row, rounded to 4 places
(WER and error rates are stored as percent points of reference words).
"""
import argparse, csv, hashlib, json, sys
csv.field_size_limit(1 << 30)
from collections import defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import xlsx_reader as xl

OUT = Path(__file__).resolve().parent.parent / "src" / "data" / "evidence"
LLM_ORDER = ["qwen2.5-1.5b", "qwen2.5-3b", "qwen2.5-7b", "qwen2.5-14b", "qwen2.5-32b"]
LLM_PARAMS_B = {"qwen2.5-1.5b": 1.544, "qwen2.5-3b": 3.086, "qwen2.5-7b": 7.616, "qwen2.5-14b": 14.77, "qwen2.5-32b": 32.76}
WHISPER = ["whisper-tiny", "whisper-base", "whisper-small", "whisper-medium", "whisper-large-v3", "whisper-turbo"]
ORACLE = "human_oracle"


def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def sheet_dicts(path, name):
    z, names = xl.sheets(path)
    it = xl.rows(z, names.index(name) + 1)
    head = next(it)
    for row in it:
        yield dict(zip(head, row + [None] * (len(head) - len(row))))


def r(x, n=4):
    return None if x in (None, "") else round(float(x), n)


def build_clinical(key, label, kind, stage1, stage2, note):
    transcripts = {}
    cost = defaultdict(lambda: [0.0, 0])
    recs = []
    for d in sheet_dicts(stage1, "transcripts"):
        rec, model = d["recording_id"], d["model"]
        if rec not in recs:
            recs.append(rec)
        if model == ORACLE:
            continue
        cost[model][0] += float(d["transcribe_time_s"])
        cost[model][1] += 1
        transcripts[(rec, model)] = dict(
            wer=float(d["wer"]) * 100, sub=float(d["substitution_rate"]) * 100,
            dele=float(d["deletion_rate"]) * 100, ins=float(d["insertion_rate"]) * 100,
            nref=int(float(d["n_ref_words"])), dur=float(d["duration_s"]),
        )
    scores = {}
    for d in sheet_dicts(stage2, "summaries"):
        scores[(d["recording_id"], d["transcript_model"], d["llm"])] = [
            r(d["alignscore"]), r(d["rougeL"]), r(d["concept_f1"])]
    models = [m for m in WHISPER if (recs[0], m) in transcripts]
    rec_idx = {x: i for i, x in enumerate(recs)}
    rows = []
    for rec in recs:
        for mi, m in enumerate(models):
            t = transcripts[(rec, m)]
            rows.append([rec_idx[rec], mi, r(t["wer"]), r(t["sub"]), r(t["dele"]), r(t["ins"]), t["nref"],
                         [scores[(rec, m, l)] for l in LLM_ORDER]])
    oracle = [[scores[(rec, ORACLE, l)] for l in LLM_ORDER] for rec in recs]
    # GPU seconds per recording per model, for the cost plate: sum of transcribe_time_s / recordings
    return dict(
        key=key, label=label, kind=kind, note=note,
        metrics=["alignscore", "rougeL", "concept_f1"],
        llms=LLM_ORDER, llmParamsB=[LLM_PARAMS_B[l] for l in LLM_ORDER],
        models=models, recordings=recs,
        gpuSecondsPerRecording={m: round(cost[m][0] / cost[m][1], 4) for m in models},
        gpu="NVIDIA B200",
        rowFormat="[recordingIndex, modelIndex, wer%, substitution%, deletion%, insertion%, referenceWords, [per LLM: [alignscore, rougeL, concept_f1]]]",
        rows=rows, oracle=oracle,
    )


def build_scotus(folder):
    folder = Path(folder)
    raw, orc = {}, {}
    with open(folder / "analysis" / "wstar_points.csv", newline="", encoding="utf-8") as fh:
        for d in csv.DictReader(fh):
            if d["measure"] != "raw":
                continue
            k = (d["recording_id"], d["transcript_model"], d["llm"])
            raw.setdefault(k, {"wer": float(d["wer_percent"])})[d["metric"]] = float(d["raw_score"])
    with open(folder / "analysis" / "wstar_points.csv", newline="", encoding="utf-8") as fh:
        for d in csv.DictReader(fh):
            if d["measure"] == "retention" and d["oracle_score"]:
                orc.setdefault((d["recording_id"], d["llm"]), {})[d["metric"]] = float(d["oracle_score"])
    tr = {}
    cost = defaultdict(lambda: [0.0, 0])
    with open(folder / "stage1_transcripts.csv", newline="", encoding="utf-8") as fh:
        for d in csv.DictReader(fh):
            if d["model"] == ORACLE:
                continue
            tr[(d["recording_id"], d["model"])] = d
            if d.get("transcribe_time_s"):
                cost[d["model"]][0] += float(d["transcribe_time_s"]); cost[d["model"]][1] += 1
    concept = {}
    with open(folder / "summaries" / "stage2_summaries.csv", newline="", encoding="utf-8") as fh:
        for d in csv.DictReader(fh):
            if d["concept_f1"] != "":
                concept[(d["recording_id"], d["transcript_model"], d["llm"])] = float(d["concept_f1"])
    recs = sorted({k[0] for k in raw})
    models = sorted({k[1] for k in raw}, key=lambda m: (m not in WHISPER, WHISPER.index(m) if m in WHISPER else 0, m))
    rec_idx = {x: i for i, x in enumerate(recs)}
    rows = []
    for rec in recs:
        for mi, m in enumerate(models):
            if (rec, m, LLM_ORDER[0]) not in raw:
                continue
            t = tr[(rec, m)]
            wer = raw[(rec, m, LLM_ORDER[0])]["wer"]
            cols = []
            for l in LLM_ORDER:
                v = raw[(rec, m, l)]
                cols.append([r(v["alignscore"]), r(v["rougeL"]), r(concept.get((rec, m, l)))])
            rows.append([rec_idx[rec], mi, r(wer), r(float(t["substitution_rate"]) * 100), r(float(t["deletion_rate"]) * 100),
                         r(float(t["insertion_rate"]) * 100), int(float(t["n_ref_words"])), cols])
    oracle = [[[r(orc[(rec, l)]["alignscore"]), r(orc[(rec, l)]["rougeL"]), r(concept.get((rec, ORACLE, l)))] for l in LLM_ORDER] for rec in recs]
    pooled = {}
    with open(folder / "share" / "stage1_model_quality.csv", newline="", encoding="utf-8") as fh:
        for d in csv.DictReader(fh):
            pooled[d["model"]] = [r(float(d["pooled_wer"]) * 100), r(float(d["substitution_rate"]) * 100),
                                  r(float(d["deletion_rate"]) * 100), r(float(d["insertion_rate"]) * 100)]
    return dict(
        key="scotus", label="Court hearings (SCOTUS, 20 hearings)", kind="pilot",
        note="Our fork's reviewed SCOTUS pilot. The recordings are long hearings, so every point is one hearing.",
        metrics=["alignscore", "rougeL", "concept_f1"],
        llms=LLM_ORDER, llmParamsB=[LLM_PARAMS_B[l] for l in LLM_ORDER],
        models=models, recordings=recs, gpuSecondsPerRecording={m: round(cost[m][0] / cost[m][1], 4) for m in models if cost[m][1]},
        gpu="NVIDIA L40S", pooledByModel=pooled,
        rowFormat="[recordingIndex, modelIndex, wer%, substitution%, deletion%, insertion%, referenceWords, [per LLM: [alignscore, rougeL, concept_f1]]]",
        rows=rows, oracle=oracle,
    )


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--ian-dir", required=True)
    ap.add_argument("--scotus-dir", required=True)
    ap.add_argument("--ian-commit", default="a7a42e8488b5224a9e15f0a50c7b0e8c1785c6b4")
    a = ap.parse_args()
    ian = Path(a.ian_dir)
    OUT.mkdir(parents=True, exist_ok=True)
    jobs = [
        ("primock57", "Real clinical visits (PriMock57, 57 visits)", "real",
         "Real doctor-patient voices. 57 visits, six Whisper sizes, five Qwen2.5 LLMs.", "primock57_all"),
        ("betrac", "Synthetic clinical visits (BeTraC dev, 400)", "synthetic",
         "Synthetic speech. 400 dialogues, six Whisper sizes, five Qwen2.5 LLMs.", "betrac2026_dev"),
    ]
    for key, label, kind, note, stem in jobs:
        s1, s2 = ian / f"{stem}.stage1.xlsx", ian / f"{stem}.stage2.xlsx"
        b = build_clinical(key, label, kind, s1, s2, note)
        b["source"] = dict(repo="VinathaViswanathan/aicr-asr-research", branch="ian/pipeline-v3", commit=a.ian_commit,
                           files={f"outputs/results/{stem}/stage1.xlsx": sha256(s1), f"outputs/results/{stem}/stage2.xlsx": sha256(s2)},
                           sheets="stage1: transcripts; stage2: summaries")
        (OUT / f"{key}.json").write_text(json.dumps(b, separators=(",", ":")), encoding="utf-8")
        print(key, len(b["rows"]), "transcripts", (OUT / f"{key}.json").stat().st_size, "bytes")
    sc = Path(a.scotus_dir)
    b = build_scotus(sc)
    files = {}
    for rel in ["analysis/wstar_points.csv", "stage1_transcripts.csv", "share/stage1_model_quality.csv", "summaries/stage2_summaries.csv"]:
        files[f"outputs/site-data/results/scotus_test20_all/{rel}"] = sha256(sc / rel)
    b["source"] = dict(repo="newbe36524/aicr-asr-research", branch="main", commit="8d89d55693ebb26023430625b2356fe13b980bc6",
                       files=files, sheets="untracked reviewed site-data copy; hashes identify the bytes read")
    (OUT / "scotus.json").write_text(json.dumps(b, separators=(",", ":")), encoding="utf-8")
    print("scotus", len(b["rows"]), "transcripts", (OUT / "scotus.json").stat().st_size, "bytes")


if __name__ == "__main__":
    main()
