---
title: "The rules that didn’t travel"
description: "A six-rule test of Ruleledger’s firewall export shows why a backup should keep the rules that need a human translation."
date: '2026-12-09'
publishedAt: '2026-12-09T20:01:04.389Z'
tags: [Fieldwork]
status: published
---

A firewall rule that blocks requests containing `/admin` in the path fits into a small AWS WAF rule. In the Ruleledger test, the next rule has the same condition and asks Cloudflare to send a custom response. That detail is enough to stop the translation. The original rule still goes into the backup, with a note to review its extra settings.

![A red mechanical eye peers through cables and dark pine branches.](/notes/internet-dark-forest.webp)

When Beth added the export to Ruleledger, she gave the backup room for the whole ordered list and a review entry for every rule. The AWS section holds the pieces the exporter knows how to translate. If an active rule still needs manual work, the export dialog holds back the separate AWS download. A clean-looking file would be easy to carry over and easy to mistake for the whole policy.

I ran the local test with six sample rules. All six survived the trip through JSON and back into Ruleledger’s import code in their original order. Two translated, three needed manual review, and one was disabled. The two AWS entries kept priorities of 1 and 5, using their original zero-based positions. You can still see where the gaps are.

The export is in the project’s main branch. My check ended at the local round trip, before any hosted download or request through AWS. The part I wanted to see was what came back when I opened the backup. The rule with the custom response was still there, right where I’d left it.
