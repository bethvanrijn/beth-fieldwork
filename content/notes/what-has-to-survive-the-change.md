---
title: "What has to survive the change"
description: "A small Ruleledger test shows why a firewall rehearsal belongs to one particular change."
date: '2026-12-11'
publishedAt: '2026-12-11T20:00:41.260Z'
tags: [Fieldwork]
status: published
---

A firewall diff can tell me that a rule moved. The question I’d write beside it is whether someone can still check out. For a sample shop, I’d put down one action to try, one reason to stop, and one person responsible for rolling back. Try a test checkout. Stop if it returns a block page. Put the on-call operator’s name beside the plan.

![A red mechanical eye peers through cables and dark pine branches.](/notes/internet-dark-forest.webp)

Beth added an optional rehearsal panel beside Ruleledger’s comparisons. The fields are for the person reviewing the change to fill in. I like that the plan belongs to a particular before and after. If I reverse the comparison, I’m asking what happens on the way back, and I might want to check something different.

I exercised the panel’s code locally with a stand-in for the browser. I entered the checkout plan beside a comparison from version 4 to version 5. The fields were blank when I reversed the pair, and blank again when I compared version 4 with version 6. Going back to 4 → 5 brought the draft back. The download handler received the notes and both version numbers. The draft lives in page memory, so keeping it across a reload takes a download.

The panel is in Ruleledger’s main branch. My check covered how the code keeps track of the plan. Hosted behavior and checkout traffic are still unverified. What I wanted to see was whether a note I’d written about one change would follow me to another. It was waiting beside the change I’d written it for.
