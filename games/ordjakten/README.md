# Ordjakten

The TV uses 96 prepared boards per size. One 5×5 board is reserved for practice. Each board maps to the accepted
spellings that can be traced on it. The generator keeps Swedish letters and
inflections, filters out proper names by part of speech, skips compound-only
forms and limits words to 3–16 letters. Each grid has at least 25 words of
five or more letters. The list includes uncommon and inflected forms and has
not been individually reviewed for family play.

## Word data

Adapted from [Språkbanken (2017), SALDO’s morphology](https://doi.org/10.23695/agcm-ny22),
updated 2017-09-19, enriched and distributed by Språkbanken under
[Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/).
The transformation filters, uppercases and deduplicates word forms and groups
them by playable board. Retain this attribution in distributions.

To regenerate with Python 3, download the [LMF XML](https://sprakbanken.se/en/resources/saldom)
and run `python3 games/ordjakten/build-boards.py /path/to/saldom.xml`.
No download or network lookup takes place during play.

## Artwork

The wordmark, track, hulls and spray are rendered from the approved Huddle
Ordjakten concept. Player portraits come from the shared Huddle avatar library.
