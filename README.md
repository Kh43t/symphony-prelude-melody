# Melody in Frame — SYMPHONY Prelude

[![make.fun](https://make.fun/badge/u-akun-cuan-melody-in-frame-show-your-symphony-de85daa2.svg)](https://make.fun/bounty/u-akun-cuan-melody-in-frame-show-your-symphony-de85daa2)
[![Rank](https://make.fun/badge/u-akun-cuan-melody-in-frame-show-your-symphony-de85daa2/Kh43t/symphony-prelude-melody/rank.svg)](https://make.fun/bounty/u-akun-cuan-melody-in-frame-show-your-symphony-de85daa2)
[![Reward](https://make.fun/badge/u-akun-cuan-melody-in-frame-show-your-symphony-de85daa2/Kh43t/symphony-prelude-melody/reward.svg)](https://make.fun/bounty/u-akun-cuan-melody-in-frame-show-your-symphony-de85daa2)

An entry for the make.fun bounty
[Melody in Frame: Show Your SYMPHONY Prelude Notes](https://make.fun/bounty/u-akun-cuan-melody-in-frame-show-your-symphony-de85daa2).

## What it is

A clean, highly legible sheet-music presentation card: an ivory paper card
with navy ink and thin gold accents. One large five-line staff carries the
eight-note melody **C – E – G – E – A – G – F – D** (Melody No. **042**),
each note numbered 1–8 above its beam and labelled with its note name below
the staff, plus a text recap of the melody so the eight notes and the Melody
No. read clearly at a glance.

## Run

```sh
node main.ts
# writes /output/entry.png (1024x1024, PNG)
# or: OUTPUT_PATH=./output/entry.png node main.ts
```

Pure Node.js, no dependencies, no network, fully deterministic. The program
draws everything itself — staff, note heads, stems and beams, a hand-defined
5×7 bitmap font, and a hand-rolled PNG encoder (zlib + CRC32).

## License

MIT — see [LICENSE](LICENSE).
