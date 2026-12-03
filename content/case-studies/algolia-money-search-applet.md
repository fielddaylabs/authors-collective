---
slug: algolia-money-search-applet
title: From one sentence to an editable transaction view
description: How Authors Collective and Field Day Labs shaped a short natural-language request into a useful, editable view over a fictional transaction index.
lede: Ask for the Cancún trip expenses in August. The applet turns the request into two filters, a verified summary, and eight chronological rows you can change.
year: "2026"
client: Algolia
category: Technical content + interactive applet
canonicalUrl: https://authorscollective.org/work/algolia-money-search-applet/
ctas:
  - label: Read the Field Day Labs case study
    href: https://fieldday.dev/work/algolia-money-search-applet/
  - label: Visit Authors Collective
    href: https://authorscollective.org/
facts:
  - label: Example
    value: Cancún trip expenses in August
  - label: Dataset
    value: 194 fictional transactions
  - label: Result
    value: Eight rows, sorted by date
  - label: Interaction
    value: Editable filters, search only
roles:
  - label: Client
    name: Algolia
    href: https://www.algolia.com/
    description: The search and agent platform used by the article example.
  - label: Editorial direction
    name: Authors Collective
    href: /
    description: The article framing and reader experience for the transaction-search example.
  - label: Development partner
    name: Field Day Labs
    href: https://fieldday.dev/work/algolia-money-search-applet/
    description: The standalone applet, bounded search adapter, and editable result view.
---

## Start with the question

A useful search experience can start with the way someone remembers a transaction: “Show me the expenses for the Cancún trip in August.” The reader gets a report they can use, rather than a chat transcript to read through.

## Keep the example inspectable

The view shows two separate ideas as chips: August is the date range; Cancún is the trip-membership filter. Together they return eight fictional transactions in date order. Tally, Ho! appears first as a one-time synthetic Trip Pass row. The app computes the complete-set total from integer-cent values; the model does not supply the amount or table rows.

The distinction is easy to test. Removing Cancún leaves August in place and brings in unrelated groceries, rent, and the Northeast Regional Rail fare. Restoring the trip chip narrows the result again. Both edits use regular Algolia search without another agent run.

## Keep the dataset boundary clear

The applet reads an existing, pre-seeded Algolia index containing fictional transactions. It is separate from the proposed Neon/Postgres connector rehearsal and the proactive Command Center agent; neither of those systems is shown as part of this embed. Product names make the fictional rows familiar, while all charges, amounts, billing dates, and arrangements are invented.

## A working prototype, with publication checks ahead

The local prototype completed the sample flow against the configured Agent Studio agent and the fixed `transactions` index. Its adapter validates the agent’s structured search request, returns fixture-verified fields, and renders only supported components. Filter edits stay on the ordinary search path. The case study documents that tested prototype; the article CMS embed and its production configuration still require their own verification.

## Keep exploring

Read the [Field Day Labs implementation case study](https://fieldday.dev/work/algolia-money-search-applet/) for the embed and search boundary.
