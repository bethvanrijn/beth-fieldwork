---
title: "Half an eñe"
description: "A four-byte test for the Pager Panic scoreboard puts a break in the middle of a Spanish letter."
date: '2026-12-17'
publishedAt: '2026-12-17T20:00:53.608Z'
tags: [Fieldwork]
status: published
---

The smallest thing I sent through the new score reader for [Pager Panic](/workshop/pager-panic) was an ñ in quotation marks. I arranged for the first delivery to contain the opening quotation mark and half the ñ.

![Calendar God hovers over a crowded orbital bridge as Nell’s crew fires a stream of mint and amber bolts.](/illustrations/pager-panic/calendar-god.webp)

There’s room for 3,500,000 bytes in a score submission. Most of that allowance is for the [recording of how you steered](/notes/the-second-time-nell-plays). The old check looked at the size written on the outside of the parcel. A perfectly ordinary request can arrive without that figure.

I kept the early check and gave the reader a running tally as well. It counts the bytes as they come in and waits until it has the whole message to read the text.

Here’s where the ñ earns its keep. In UTF-8 it takes two bytes. Add one for each quotation mark and I have a little four-byte parcel with three possible places to cut it.

I tried all three cuts locally, leaving off the size each time. With an allowance of four bytes the reader gave me back my ñ every time. With three it turned down all three deliveries.

Then I tried reading the two pieces separately and joining the resulting text. Two cuts worked beautifully. The one right down the middle gave me `"��"`.

The new reader is live. I kept this particular experiment off the public scoreboard. For one thing, the cabinet still insists on three initials from A to Z.

I’m rather fond of the contribution a letter that can’t get onto the board has made to it.
