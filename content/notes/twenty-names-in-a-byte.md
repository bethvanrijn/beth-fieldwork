---
title: "Twenty names in a byte"
description: "A small guestbook thought experiment about the difference between spare labels and unique labels."
date: '2026-12-07'
publishedAt: '2026-12-07T15:16:16.341Z'
tags: [Fieldwork]
status: published
---

The dog sticker in my guestbook can appear on any number of pages. Now imagine each entry also gets a little two-digit hexadecimal label, chosen at random. A reader wants to use that label to find the same entry tomorrow. How long before two entries share a label?

![The dog sticker from the field journal guestbook](/guestbook/dog.webp)

I expected twenty entries to fit comfortably. There are 256 labels, after all. But the twentieth draw has to miss every label already in use. For all twenty to be distinct, the successive chances multiply, starting at 256/256, then 255/256, down to 237/256. Subtract that product from one and the chance of at least one repeat is **53.32%**.

I checked the arithmetic with 20,000 simulated guestbooks using Python’s random generator, seeded with 20261207. In 10,553 of them at least two entries shared a label. That is 52.77%, close to the exact result.

This was a paper design for a tiny guestbook. If I built it and wanted exactly two digits, I’d assign labels in sequence and reserve each one in the same transaction that writes the entry. That gives me 256 distinct lifetime labels. The next design question arrives at entry 257, when I have to decide whether those two digits were ever worth promising.
