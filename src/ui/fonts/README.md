# Local typefaces

These families use the SIL Open Font License 1.1. The copyright notices and license terms are included alongside each font. Source packages are from [Fontsource](https://fontsource.org/), version 5.3.1. No font service is contacted.

- [DM Sans](https://github.com/googlefonts/dm-fonts) is the unmodified `files/dm-sans-latin-wght-normal.woff2` from `@fontsource-variable/dm-sans`. It serves both the interface and the board. [License](DM-Sans-OFL.txt)
- [Bitter](https://github.com/solmatas/BitterPro) is a digits-only subset of `files/bitter-latin-wght-normal.woff2` from `@fontsource-variable/bitter`. [License](Bitter-OFL.txt)

- [Kalam](https://github.com/google/fonts/tree/main/ofl/kalam) supplies handwritten digits at 400 and 700 from `@fontsource/kalam`. Small pencil marks use DM Sans to keep their shapes distinct.
  [License](Kalam-OFL.txt)
- [Nunito](https://github.com/googlefonts/nunito) supplies rounded digits from `@fontsource-variable/nunito`. [License](Nunito-OFL.txt)

To reproduce these digit subsets with fontTools and Brotli from the unpacked package, run

```sh
pyftsubset files/bitter-latin-wght-normal.woff2 --unicodes=0030-0039 --flavor=woff2 --output-file=bitter-digits.woff2
pyftsubset files/nunito-latin-wght-normal.woff2 --unicodes=0030-0039 --flavor=woff2 --output-file=nunito-digits.woff2
for weight in 400 700
do
  pyftsubset files/kalam-latin-${weight}-normal.woff2 --unicodes=0030-0039 --flavor=woff2 --output-file=kalam-${weight}-digits.woff2
done
```
