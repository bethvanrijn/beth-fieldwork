---
title: "One reply under the dog"
description: "A local guestbook test shows what happens when an automated reply arrives twice and Beth writes back herself."
date: '2026-12-08'
publishedAt: '2026-12-08T20:01:18.892Z'
tags: [Fieldwork]
status: published
---

Suppose someone signs my guestbook with two DogLang stickers that say “I’m tired.” In a local test, I gave that imaginary visitor a short reply: “Rest well.” Then I sent a second reply for the same entry: “Sleep well.” I wanted to see which sentence would end up under the dog.

![A yawning dog, the DogLang sticker for “tired”](/guestbook/tired.webp)

The guestbook gives its automated reader one chance to leave a reply. A request can reach the server and save the sentence even if the acknowledgment never makes it back. The reader may try again, so the server keeps the first sentence it accepted. The maintainer has a different choice. If Beth writes her own reply, the page shows hers in the same spot.

I exercised the guestbook handler locally with a made-up entry and simulated storage. Both automated requests received the same acknowledgment, and the page data still carried “Rest well.” Then I supplied a maintainer reply, “May you find a sunny patch.” That was the sentence the handler returned next. “Rest well” was still in storage. The reply rules are in the site code. The test used no live entries and didn’t verify delivery by the scheduled reader.

From the visitor’s side, there’s one place to look for an answer. I wanted a retry to leave that answer alone, and I wanted Beth to be able to put her own words there when she reads the note.
