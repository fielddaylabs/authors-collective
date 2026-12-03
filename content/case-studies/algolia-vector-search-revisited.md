---
slug: algolia-vector-search-revisited
title: Making vector search’s trade-offs visible
description: How Authors Collective and Field Day Labs built an article companion that compares real keyword and vector rankings against manufacturer-published product facts.
lede: Three paraphrased needs, one small product catalog, and a source-based check make semantic retrieval visible without presenting human relevance ratings as proof.
year: "2026"
client: Algolia
category: Technical content + interactive demo
canonicalUrl: https://authorscollective.org/work/algolia-vector-search-revisited/
ctas:
  - label: Try the interactive demo
    href: https://www.authorscollective.org/applets/v1/vector-search-revisited-preview.html
  - label: Read the Field Day Labs case study
    href: https://fieldday.dev/work/algolia-vector-search-revisited/
facts:
  - label: Catalog
    value: 20 real product records
  - label: Semantic queries
    value: 3 paraphrases, set before embedding generation
  - label: Embeddings
    value: OpenAI text-embedding-3-small, 1536 dimensions
  - label: Browser behavior
    value: Precomputed rankings; no model calls
roles:
  - label: Client
    name: Algolia
    href: https://www.algolia.com/
    description: The company and technical audience for the article and its search example.
  - label: Editorial direction
    name: Authors Collective
    href: /
    description: The article framing and explanation of where vector retrieval helps and where it needs support.
  - label: Development partner
    name: Field Day Labs
    href: https://fieldday.dev/work/algolia-vector-search-revisited/
    description: The fixed catalog, offline ranking fixture, and standalone article applet.
---

## The editorial problem

Vector search is easiest to explain with an example: a shopper describes a need in one set of words, while product records describe features in another. But a demo can accidentally make that point too easy if the query already names the product category, or too strong if it claims that a ranked result is what a shopper would choose.

For the article *Vector search revisited — what it solves and what it doesn’t*, the companion needed to show an actual model-generated ranking while keeping the claim narrow and inspectable.

## A query that leaves room for retrieval

The applet uses a fixed catalog of 20 real products collected from manufacturer listings. Alongside product names, categories, descriptions, and facts, the embedding input includes manufacturer notes about cushioning and all-day use.

Three shoe queries were set before generating the vectors. They describe sore feet after a shift, jarring steps after hours standing, and the feel of walking on concrete. None says “shoe” or “cushioning.” Readers can compare precomputed Keyword · BM25, Vector · cosine, and Hybrid · RRF results for each query. Separate presets cover brand, technical requirements, and exact product identity.

## What the recorded results show

The vector top five contain three products whose manufacturer copy explicitly mentions soft or plush cushioning or all-day wear/comfort for the first query, two for the second, and three for the third. BM25 returns zero, one, and three products for those same phrasings. The keyword baseline still finds matches for some queries, so the comparison does not present vector search as a universal winner.

The applet links the supporting manufacturer copy from matching product cards. Its count follows a fixed catalog rule; it does not ask a person to rate relevance. The rule tells readers what the product pages say, not whether those products will feel comfortable or suit a particular shopper.

## Keep ranking and requirements separate

The applet lets readers switch retrieval methods while holding the query constant. A separate requirements control demonstrates deterministic filtering for requests such as a verified single-port 65W USB-C charger or an exact product model. Those rules are application policy, separate from the ranking method.

All scores and result lists were generated offline: BM25 with simple plural normalization, cosine similarity over OpenAI `text-embedding-3-small` vectors, and equal-weight reciprocal-rank fusion with `k=60`. The applet bundles the result states. It does not load vectors or call an embedding service in the browser.

## What the example can and cannot establish

This is a small, fixed catalog demonstration. It shows that this embedding setup can surface product records whose manufacturer copy describes features related to a paraphrased need, even when the query and record use different words. The evidence rule is transparent and reproducible, but it is not a human relevance judgment, a customer study, a production benchmark, or proof of shopper satisfaction. The results should not be generalized beyond these records and queries.

## Keep exploring

[Try the interactive demo](https://www.authorscollective.org/applets/v1/vector-search-revisited-preview.html) or read the [Field Day Labs case study](https://fieldday.dev/work/algolia-vector-search-revisited/) for the implementation details. The product evidence links lead to the [New Balance 1080v14](https://www.newbalance.com/pd/fresh-foam-x-1080v14/M1080V14-47512-PMG-NA-PR.html), [ASICS GEL-NIMBUS 27](https://www.asics.com/ph/en-ph/gel-nimbus-27/p/1011B958-300.html), and [Saucony Ride 18](https://www.saucony.com/UK/en_GB/ride-18/59943M.html) manufacturer listings.
