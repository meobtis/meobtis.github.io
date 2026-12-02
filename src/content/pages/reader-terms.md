---
# The note on source and terms above every text. The names in braces come from src/content/sources and the catalogue;
# {original} is the sentence for the edition's source in `links` below, or nothing.
title: Source and terms of use
# The link to a text's original, by source (the file name in src/content/sources; "default" for the others). `sentence`
# goes into this note; `short` is the link in the page header and behind the ↗ in the text lists. `false` leaves the link
# out, for a source that has no page of its own for the individual text.
links:
  default:
    sentence: '[View this text on the {label} website](<{originalUrl}>).'
    short: Original on {label}
  bdrc:
    sentence: '[View the original e-text in OpenPecha-Data](<{originalUrl}>).'
    short: Original in OpenPecha-Data
  sarit:
    sentence: '[View SARIT’s TEI file on GitHub](<{originalUrl}>).'
    short: SARIT TEI file
  wikisource:
    sentence: '[Search Archive Nepal for this manuscript](<{originalUrl}>).'
    short: Search Archive Nepal
  schoyen:
    sentence: '[View the printed volume that this edition is in (PDF)](<{originalUrl}>).'
    short: Printed volume (PDF)
  # The publisher's page for the series (see `originals` in sources/iriab.md), not for the single text.
  iriab:
    sentence: '[About the series on the publisher’s website](<{originalUrl}>).'
    short: Publisher’s series page
  nagarjuna: false
  mahavastu: false
---

{credit} {original}

{terms} [Terms](<{termsUrl}>). When you quote or reuse this text, please cite the source edition given in the edition details and {label}.
