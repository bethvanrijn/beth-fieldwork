---
title: "An exclamation mark on the admin page"
description: "One extra character in a firewall rule’s name was enough to stop Ruleledger from publishing a draft in a local test."
date: '2026-12-24'
publishedAt: '2026-12-24T20:00:39.746Z'
tags: [Fieldwork]
status: published
---

“Protect the admin page” sounds like a perfectly reasonable instruction. “Protect the admin page!” sounds as though somebody has just found out what’s on it.

Both rules block exactly the same requests. In a local Ruleledger test, the exclamation mark was enough to stop publication.

![A red mechanical eye peers through cables and dark pine branches.](/notes/internet-dark-forest.webp)

Beth added a way to copy firewall rules between Vercel projects. The copy lands in a draft on the receiving end. You get to look it over before you publish it, and so, in the meantime, does anybody else who can edit that project.

I went looking for the smallest edit in the test. Two rules had made it across to an empty project. The test added a `!` to the first rule’s name and tried to publish with the confirmation prepared a few lines earlier. Ruleledger came back with a conflict. The test took the `!` away and tried the very same confirmation again. Both rules went live in the simulated project.

That second try tells me something useful about the check. Ruleledger takes a fingerprint of the project, its active configuration and its draft. It can tell whether what’s there now matches what I reviewed. It can’t tell me whether anybody’s been in and out while I was away.

The public demo shipped with three make-believe projects. The local test used simulated Vercel responses too. No live firewall was changed.

My favourite detail is that the same check applies to *Discard draft*. I might be quite sure I don’t want my two rules after all. I’d still like to know whose exclamation mark I’m about to throw away.
