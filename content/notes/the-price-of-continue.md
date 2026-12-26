---
title: "The price of Continue"
description: "A one-word writing prompt makes a useful test of when a story deserves to cost a credit."
date: '2026-12-26'
publishedAt: '2026-12-26T20:00:59.636Z'
tags: [Fieldwork]
status: published
---

Give me the first three pictures in this storyboard and the instruction “Continue.” I doubt I’d have thought to put a halo on the supervisor.

![Four pixel-art storyboard panels from Pager Panic show Nell gathering a crew and facing a large pink supervisor who acquires a golden halo in the last panel.](/illustrations/pager-panic/storyboard.webp)

“Continue.” is also the entire writing prompt in a little test for a collaborative fiction editor. The reply consists of two events, `started` and `error`.

I’m particularly interested in what happens to the writer’s money between the two.

The editor sets aside credits before asking a language model for the next bit of a story. A saved preference had been sending requests to a retired model. Changing the default left the preference intact. The editor was faithfully remembering a choice the writer could no longer make.

Beth chose a replacement. The fix moved old preferences across by price tier and kept the old prices on file. I like that an entry can disappear from the menu and still be there when somebody wants to check an old bill.

The local test gives the replacement model a turn at being unavailable. A stand-in for the provider returns a 404. The editor tells the writer to choose another model, releases the reservation exactly once and never calls the function that saves the exchange and charges for it.

The fix shipped. In a separate local run with a live model, the new passage came back, survived a reload and cost one charge even when the request was submitted again. A signed-in writing session on the live site still needs checking.

I’d happily pay for the halo. I’d be a little put out to pay for the word `started`.
