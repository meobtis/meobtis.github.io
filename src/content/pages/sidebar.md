---
# The sidebar: its groups and their entries, in the order shown. Move a line to move an entry; move a group to move it.
# An entry has a `label` and either `slug` (a page of src/content/docs) or `link` (any other address of the site); it may
# have a `badge`, where {works} is the number of texts. Two entries stand for generated lists:
#   translations  every translation, in the order of pages/translations.md
#   categories    one collapsed group for each group of src/content/categories, with its categories
sidebar:
  - label: About
    items:
      - { label: About MEOBTIS, slug: about }
      - { label: Sources, slug: about/sources }
      - { label: Other collections, slug: about/collections }
  - label: Translations
    items:
      - { label: Overview, link: /translations/ }
      - translations
  - label: Texts
    items:
      - { label: Overview, link: /texts/ }
      - { label: Reading path, link: /path/ }
      - { label: All texts A–Z, link: /texts/all/, badge: '{works}' }
      - categories
---
