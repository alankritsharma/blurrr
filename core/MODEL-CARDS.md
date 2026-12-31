# Model cards

These tiers package existing checkpoints. The alpha did not retrain them. All three are local text-inference models with research focused on English and German. Accuracy can vary by language, layout, and wording. Tier sizes describe the models and do not imply an accuracy ranking.

## Small · Round 8 Fixed

The Round 7 refit tree and byte proposal model with anchor rules and wrapped recovery phrase extraction. The learned weights total roughly 0.30 MB before packaging.

The refit incorporates Vinayak Joshi's Round 1–4 fictional browser data and historical blurrr synthetic interface data. The research evaluated it on synthetic browser fixtures, a targeted contributed test set and a wrapped recovery phrase stress set. Some cases in the Round 7 fixtures informed the Round 8 changes. Recovery detection depends on the surrounding words and line breaks supplied to the model.

## Medium · Round 10 Adaptive Language

The default uses the frozen Round 10.5 implementation of Adaptive plus language rules. Adaptive builds on the Round 9 Hybrid 1M Additive pipeline, adding password and OTP specialists, structured extraction, and review scoring. The SDK covers all ranges from the packaged detector, including those marked for review upstream. The learned weights total roughly 1.1 MB before packaging.

The model inherits earlier blurrr and Vinayak synthetic interface training. Its specialist fits used paired fictional secret and lookalike examples. The research used synthetic screen-text and browser-video evaluations. The additive language rules can overmask nearby prose, especially when labels and private values are ambiguous.

## Large · Vinayak MiniLM + specialists

Vinayak Joshi's v3 quantized fine-tune of all-MiniLM-L6-v2 plus the Round 10 password and code specialists. It labels word pieces using the text, original capitalization and whitespace. The encoder has 22.6 million parameters. Its bundled INT8 model binary is 23.1 MB before packaging.

The v3 training card lists 26,500 v3 synthetic rows, 1,800 NVIDIA Nemotron-PII documents, blurrr v2 interface samples, Round 10 specialist pairs and 7,606 additional synthetic rows in the second training run. Evaluation included Round 10 confirmation and main tests, earlier synthetic cohorts, and the Newmean public English/German test. Scores from the first v3 training run were seen before the last training run. The model can miss ordinary words used as passwords and flag public values that resemble credentials. The model's original v3 evaluation was on text. [Base encoder](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2) · [Data attribution](NOTICE.md)
